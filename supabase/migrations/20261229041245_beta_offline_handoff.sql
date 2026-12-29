-- 分頁識別只用於連線狀態，登入、版本與接管權限仍由伺服器判斷。
alter table sw_internal.presence add column page_id uuid;

create or replace function sw_internal.login_gate(action text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  u uuid:=auth.uid();
  sid uuid:=nullif(auth.jwt()->>'session_id','')::uuid;
  signed timestamptz;
  candidate timestamptz;
  l sw_internal.logins%rowtype;
  t timestamptz:=clock_timestamp();
  stamp timestamptz;
  rev bigint;
  last_seen timestamptz;
  reason text;
  remaining integer;
  notify boolean:=false;
  result jsonb;
begin
  if u is null then raise exception 'login_required' using errcode='42501'; end if;
  if not exists(select from sw_internal.players where uid=u and enabled) then
    return '{"result":"denied"}'::jsonb;
  end if;
  select created_at into signed from auth.sessions where id=sid and user_id=u;
  if signed is null then return '{"result":"replaced"}'::jsonb; end if;

  -- 關閉分頁只標記此頁已離開。新分頁已報到時，延遲送達的舊通知一律忽略。
  if action='leave_page' then
    update sw_internal.presence a set seen_at='-infinity'::timestamptz
      where a.uid=u and a.session_id=sid and a.page_id=(args->>'pageId')::uuid
        and exists(select from sw_internal.logins x where x.uid=u and x.current_id=sid);
    return '{"result":"noted"}'::jsonb;
  end if;
  if action='probe' then
    select * into l from sw_internal.logins where uid=u;
    if l.current_id is distinct from sid then return '{"result":"replaced"}'::jsonb; end if;
    if l.waiting_id is not null and l.requested_at>t-interval '90 seconds'
       and exists(select from auth.sessions where id=l.waiting_id and user_id=u) then
      return '{"result":"handoff"}'::jsonb;
    end if;
    return '{"result":"ok"}'::jsonb;
  end if;

  -- 登入、交接與遊戲操作依同一帳號序列化。沒有紀錄時亦相容首次更新前的分頁。
  select revision,saved_at into rev,stamp from sw_internal.players where uid=u and enabled for update;
  if not found then return '{"result":"denied"}'::jsonb; end if;
  select * into l from sw_internal.logins where uid=u for update;
  if not found then
    insert into sw_internal.logins(uid,current_id,signed_at) values(u,sid,signed) returning * into l;
  end if;
  if l.waiting_id is not null then
    select created_at into candidate from auth.sessions
      where id=l.waiting_id and user_id=u and l.requested_at>t-interval '90 seconds';
  end if;
  if action in ('claim','takeover') and l.current_id<>sid then
    -- 舊權杖、舊頁面重新整理、落後的第三台裝置都無法反向接管。
    if (signed,sid)<=(l.signed_at,l.current_id) or
       (candidate is not null and (signed,sid)<(candidate,l.waiting_id)) then
      return '{"result":"replaced"}'::jsonb;
    end if;
    -- 舊裝置是否仍在線，只採用目前持有者的紀錄。等待者的輪詢不能延長舊裝置的在線時間。
    select seen_at into last_seen from sw_internal.presence
      where uid=u and session_id=l.current_id for update;
    t:=clock_timestamp();
    if l.waiting_id is distinct from sid or candidate is null then
      update sw_internal.logins set waiting_id=sid,requested_at=t where uid=u returning * into l;
      notify:=true;
    end if;
    -- 已離開或逾時可直接選擇接管。剛斷線時留一次 8 秒備援檢查及傳輸時間。
    -- 一旦收到舊裝置的交接回應，仍保留完整 20 秒同步時間。
    if last_seen is null or last_seen<t-interval '150 seconds' then
      reason:='offline';
    elsif t>=l.requested_at+interval '20 seconds' then
      reason:='timeout';
    elsif last_seen<l.requested_at and t>=l.requested_at+interval '9 seconds' then
      reason:='unreachable';
    end if;
    remaining:=case when reason is null then
      greatest(0,ceil(extract(epoch from l.requested_at+interval '20 seconds'-t))::integer)
      else 0 end;

    -- 只允許原等待者確認已看到的版本。送出前再查一次，舊裝置可能已恢復或完成存檔。
    if not exists(select from auth.sessions where id=l.current_id and user_id=u)
       or (action='takeover' and not notify and reason is not null
           and args->>'revision'=rev::text) then
      update sw_internal.logins set current_id=sid,signed_at=signed,generation=gen_random_uuid(),
        waiting_id=null,requested_at=null where uid=u returning * into l;
      notify:=true;
    end if;
  end if;
  if action='release' and l.current_id=sid then
    if candidate is null then return '{"result":"stay"}'::jsonb; end if;
    if args ? 'revision' and (args->>'revision') is distinct from rev::text then
      return '{"result":"conflict"}'::jsonb;
    end if;
    update sw_internal.logins set current_id=l.waiting_id,signed_at=candidate,
      generation=gen_random_uuid(),waiting_id=null,requested_at=null where uid=u;
    return '{"result":"ok"}'::jsonb;
  end if;
  if notify then
    -- 通知失敗仍可由連線檢查完成交接。
    begin
      perform realtime.send('{}'::jsonb,'check','sw-login:'||u::text,true);
    exception when others then null;
    end;
  end if;
  if l.current_id<>sid then
    if action in ('claim','takeover') and l.waiting_id=sid then
      return jsonb_build_object('result','waiting','revision',rev,'savedAt',stamp,
        'canTakeover',reason is not null,'waitSeconds',remaining,'reason',reason);
    end if;
    return '{"result":"replaced"}'::jsonb;
  end if;
  if action in ('claim','takeover') then
    return sw_internal.account('status','{}'::jsonb);
  end if;
  if action in ('copy_invites','delete_player') then
    return sw_internal.manage(action,args);
  end if;
  result:=sw_internal.account(action,args);
  if action='load' and result->>'result'='ok' then
    result:=result||jsonb_build_object('generation',l.generation);
  end if;
  return result;
end $$;

create or replace function sw_internal.monitored_request(action text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  u uuid:=auth.uid();
  sid uuid:=nullif(auth.jwt()->>'session_id','')::uuid;
  r jsonb;
  stamp timestamptz;
begin
  if u is null then raise exception 'login_required' using errcode='42501'; end if;
  -- 沿用單一登入與停權檢查。管理頁單獨刷新時不讀取邀請碼或玩家清單。
  r:=sw_internal.login_gate(case when action='monitor' then 'status' else action end,args);
  if r->>'result' not in ('ok','handoff','waiting') then return r; end if;
  if action='monitor' and r->'manager' is distinct from 'true'::jsonb then
    raise exception 'manager_only' using errcode='42501';
  end if;
  stamp:=clock_timestamp();
  if r->>'result' in ('ok','handoff') and action<>'release' then
    if action in ('claim','takeover') then
      -- 每個成功進入的頁面有獨立識別，僅用於忽略過期的離開通知。
      insert into sw_internal.presence as a(uid,session_id,seen_at,page_id)
        values(u,sid,stamp,(args->>'pageId')::uuid)
        on conflict (uid) do update set session_id=sid,seen_at=stamp,page_id=excluded.page_id;
    elsif r->>'result'='handoff' or not exists(
      select from sw_internal.presence where uid=u and session_id=sid and seen_at>stamp-interval '45 seconds'
    ) then
      -- 交接回應不受一般 45 秒節流限制。舊頁延遲的請求不能復活已離開的頁面。
      insert into sw_internal.presence as a(uid,session_id,seen_at) values(u,sid,stamp)
        on conflict (uid) do update set session_id=sid,seen_at=stamp,
          page_id=case when a.session_id=sid then a.page_id end
        where a.seen_at<stamp and (a.session_id<>sid or a.seen_at<>'-infinity'::timestamptz)
          and exists(select from sw_internal.logins x where x.uid=u and x.current_id=sid);
    end if;
  end if;
  if action='monitor' then
    return jsonb_build_object('result','ok','monitor',sw_internal.monitor_snapshot());
  end if;
  -- 只量遊戲介面回傳的 JSON 位元組。不上傳或留存第二份存檔，不計探測及監控。
  if action<>'probe' then
    insert into sw_internal.activity_days as d(day,response_bytes)
      values ((stamp at time zone 'Asia/Taipei')::date,octet_length(r::text))
      on conflict (day) do update set response_bytes=d.response_bytes+excluded.response_bytes;
  end if;
  if action='list' and r->>'result'='ok' then
    r:=r||jsonb_build_object('monitor',sw_internal.monitor_snapshot());
  end if;
  return r;
end $$;

-- 保持原有權限，瀏覽器只能透過統一入口。
revoke all on function sw_internal.login_gate(text,jsonb) from public,anon,authenticated,service_role;
revoke all on function sw_internal.monitored_request(text,jsonb) from public,anon,service_role;
grant execute on function sw_internal.monitored_request(text,jsonb) to authenticated;
