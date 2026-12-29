-- 遊戲只接受一個登入工作階段。另表記錄交接，檢查連線時不讀取角色存檔。
create table sw_internal.logins(
  uid uuid primary key references sw_internal.players(uid) on delete cascade,
  current_id uuid not null,
  signed_at timestamptz not null,
  generation uuid not null default gen_random_uuid(),
  waiting_id uuid,
  requested_at timestamptz
);
alter table sw_internal.logins enable row level security;
revoke all on sw_internal.logins from public,anon,authenticated,service_role;

-- 私人通知只要求重新查詢，沒有存檔、權杖或工作階段資料。
create policy sw_login_notice on realtime.messages for select to authenticated
  using (extension='broadcast' and (select realtime.topic())='sw-login:'||(select auth.uid())::text);

create function sw_internal.login_gate(action text,args jsonb) returns jsonb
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
  notify boolean:=false;
  result jsonb;
begin
  if u is null then raise exception 'login_required' using errcode='42501'; end if;
  if not exists(select from sw_internal.players where uid=u and enabled) then
    return '{"result":"denied"}'::jsonb;
  end if;
  select created_at into signed from auth.sessions where id=sid and user_id=u;
  if signed is null then return '{"result":"replaced"}'::jsonb; end if;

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
    if not exists(select from auth.sessions where id=l.current_id and user_id=u)
       or (action='takeover' and l.waiting_id=sid and candidate is not null
           and l.requested_at<=t-interval '20 seconds' and args->>'revision'=rev::text) then
      update sw_internal.logins set current_id=sid,signed_at=signed,generation=gen_random_uuid(),
        waiting_id=null,requested_at=null where uid=u returning * into l;
      notify:=true;
    elsif l.waiting_id is distinct from sid or candidate is null then
      update sw_internal.logins set waiting_id=sid,requested_at=t where uid=u returning * into l;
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
        'canTakeover',l.requested_at<=t-interval '20 seconds');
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

-- 所有一般玩家及管理員操作皆須通過同一入口，不能直接繞過工作階段檢查。
revoke all on function sw_internal.account(text,jsonb),sw_internal.manage(text,jsonb),
  sw_internal.login_gate(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function sw_internal.login_gate(text,jsonb) to authenticated;
create or replace function public.sw_beta(action text,args jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$
  select sw_internal.login_gate(action,args)
$$;
