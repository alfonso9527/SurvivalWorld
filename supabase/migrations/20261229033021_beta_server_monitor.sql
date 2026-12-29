-- 日統計只保留加總數字，以台灣時間換日。保留啟用日期，避免把尚未統計的天數當成零。
create table sw_internal.activity_days(
  day date primary key,
  writes bigint not null default 0,
  response_bytes bigint not null default 0
);
insert into sw_internal.activity_days(day) values ((now() at time zone 'Asia/Taipei')::date);

-- 沿用現有工作階段檢查，短期狀態不寫入預寫日誌。資料庫重啟後由在線裝置補回。
create unlogged table sw_internal.presence(
  uid uuid primary key references sw_internal.players(uid) on delete cascade,
  session_id uuid not null,
  seen_at timestamptz not null
);
alter table sw_internal.activity_days enable row level security;
alter table sw_internal.presence enable row level security;
revoke all on sw_internal.activity_days,sw_internal.presence from public,anon,authenticated,service_role;

-- 只有真正更新版本的存檔才計次。同一操作逾時重送仍只計一次。
create function sw_internal.count_save() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  insert into sw_internal.activity_days as d(day,writes)
    values ((new.saved_at at time zone 'Asia/Taipei')::date,1)
    on conflict (day) do update set writes=d.writes+1;
  return new;
end $$;
create trigger sw_count_save after update of revision on sw_internal.players
  for each row when (new.revision>old.revision) execute function sw_internal.count_save();

-- 私有函式只回傳彙總，不傳玩家識別、帳號、邀請碼或存檔內容。
create function sw_internal.monitor_snapshot() returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
  stamp timestamptz:=clock_timestamp();
  today date:=(stamp at time zone 'Asia/Taipei')::date;
  started date;
  totals jsonb;
  week jsonb;
  traffic bigint;
begin
  select jsonb_build_object(
    'players',count(*) filter(where m.uid is null),
    'managers',count(m.uid),
    'online',count(s.id),
    'onlineManagers',count(s.id) filter(where m.uid is not null),
    'saved',count(p.payload),
    'averageBytes',round(avg(octet_length(p.payload)))
  ) into totals from sw_internal.players p
    left join sw_internal.managers m on m.uid=p.uid
    left join sw_internal.logins l on l.uid=p.uid
    left join sw_internal.presence a on a.uid=p.uid and a.session_id=l.current_id
      and p.enabled and a.seen_at>=stamp-interval '150 seconds'
    left join auth.sessions s on s.id=a.session_id and s.user_id=p.uid;

  select min(day) into started from sw_internal.activity_days;
  select coalesce(sum(response_bytes),0) into traffic from sw_internal.activity_days
    where day between date_trunc('month',today::timestamp)::date and today;
  select jsonb_agg(jsonb_build_object('day',today-i,
    'writes',case when today-i>=started then coalesce(d.writes,0) end) order by i desc)
    into week from generate_series(0,6) i left join sw_internal.activity_days d on d.day=today-i;
  return totals||jsonb_build_object('checkedAt',stamp,'started',started,'week',week,
    'databaseBytes',pg_database_size(current_database()),'monthBytes',traffic);
end $$;

create function sw_internal.monitored_request(action text,args jsonb) returns jsonb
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
    if not exists(select from sw_internal.presence where uid=u and session_id=sid
       and seen_at>stamp-interval '45 seconds') then
      insert into sw_internal.presence as a(uid,session_id,seen_at) values(u,sid,stamp)
        on conflict (uid) do update set session_id=sid,seen_at=stamp where a.seen_at<stamp;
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
revoke all on function sw_internal.count_save(),sw_internal.monitor_snapshot(),
  sw_internal.login_gate(text,jsonb),sw_internal.monitored_request(text,jsonb)
  from public,anon,authenticated,service_role;
grant execute on function sw_internal.monitored_request(text,jsonb) to authenticated;

create or replace function public.sw_beta(action text,args jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$
  select sw_internal.monitored_request(action,args)
$$;
