-- 聯絡資訊只給管理員。邀請碼兌換後沿用同一個票號，避免複製到存檔或公開帳號資料。
alter table sw_internal.tickets add column discord_id text, add column player_note text;
create table sw_internal.reset_history(
  id uuid primary key default gen_random_uuid(),
  uid uuid not null references sw_internal.players(uid) on delete cascade,
  issuer uuid not null,
  issued_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null,
  fingerprint bytea,
  closed_at timestamptz,
  outcome text check (outcome in ('used','revoked','expired','superseded','changed','disabled')),
  check ((outcome is null)=(fingerprint is not null))
);
create unique index sw_one_reset on sw_internal.reset_history(uid) where outcome is null;
create index sw_reset_timeline on sw_internal.reset_history(uid,issued_at desc);

-- 每次只允許一個改密請求。憑證限時且只能由伺服器簽發，不保存密碼。
create table sw_internal.password_jobs(
  uid uuid primary key references sw_internal.players(uid) on delete cascade,
  job uuid not null default gen_random_uuid(),
  deadline timestamptz not null default clock_timestamp()+interval '30 seconds',
  reset_id uuid,
  sid uuid, generation uuid, revision bigint
);
alter table sw_internal.reset_history enable row level security;
alter table sw_internal.password_jobs enable row level security;
revoke all on sw_internal.reset_history,sw_internal.password_jobs from public,anon,authenticated,service_role;

create function sw_internal.close_reset(target uuid,reason text) returns void
language sql security invoker set search_path='' as $$
  update sw_internal.reset_history set fingerprint=null,closed_at=clock_timestamp(),
    outcome=case when expires_at<=clock_timestamp() then 'expired' else reason end
    where uid=target and outcome is null;
$$;
create function sw_internal.stop_resets() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if not new.enabled then
    perform sw_internal.close_reset(new.uid,'disabled');
    delete from sw_internal.password_jobs where uid=new.uid;
  end if;
  return new;
end $$;
create trigger sw_stop_resets after update of enabled on sw_internal.players
  for each row execute function sw_internal.stop_resets();

-- 已發出的一般邀請碼可補記，兌換後鎖定原聯絡人。帳號刪除或邀請撤銷時一併清除。
create function sw_internal.forget_contact() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
  if new.revoked or (old.redeemed_by is not null and new.redeemed_by is null) then
    new.discord_id:=null;
    new.player_note:=null;
  end if;
  return new;
end $$;
create trigger sw_forget_contact before update of redeemed_by,revoked on sw_internal.tickets
  for each row execute function sw_internal.forget_contact();

create function sw_internal.rescue_manage(actor uuid,action text,args jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
  t sw_internal.tickets%rowtype;
  p sw_internal.players%rowtype;
  dc text:=btrim(args->>'discord');
  note text:=btrim(coalesce(args->>'note',''));
  secret text;
  deadline timestamptz;
begin
  if not exists(select from sw_internal.managers where uid=actor) then
    raise exception 'manager_only' using errcode='42501';
  end if;
  if action='bind_discord' then
    if dc is null or dc !~ '^[1-9][0-9]{16,19}$' or length(note)>60 or note~'[[:cntrl:]]' then
      return '{"result":"invalid"}'::jsonb;
    end if;
    update sw_internal.tickets set discord_id=dc,player_note=nullif(note,'')
      where id=(args->>'id')::uuid and not manager and not revoked and redeemed_at is null
      and discord_id is not distinct from (args->>'before')
      and player_note is not distinct from (args->>'beforeNote');
    return jsonb_build_object('result',case when found then 'ok' else 'unchanged' end);
  end if;

  select * into p from sw_internal.players
    where uid=(args->>'uid')::uuid and uid<>actor and account=args->>'account'
      and ticket=(args->>'id')::uuid and not exists(
        select from sw_internal.managers where uid=(args->>'uid')::uuid) for update;
  if not found then return '{"result":"unchanged"}'::jsonb; end if;
  select * into t from sw_internal.tickets where id=p.ticket and redeemed_by=p.uid
    and not manager and not revoked for share;
  if not found then return '{"result":"unchanged"}'::jsonb; end if;
  if action='reset_history' then
    return jsonb_build_object('result','ok','events',coalesce((
      select jsonb_agg(jsonb_build_object('id',e.id,'issuedAt',e.issued_at,
        'expiresAt',e.expires_at,'closedAt',e.closed_at,'issuer',m.account,
        'outcome',coalesce(e.outcome,case when e.expires_at<=clock_timestamp() then 'expired' else 'active' end))
        order by e.issued_at desc)
      from (select * from sw_internal.reset_history where uid=p.uid order by issued_at desc limit 30) e
        left join sw_internal.players m on m.uid=e.issuer
    ),'[]'::jsonb));
  end if;
  if action='revoke_reset' then
    update sw_internal.reset_history set fingerprint=null,closed_at=clock_timestamp(),outcome='revoked'
      where uid=p.uid and id=(args->>'resetId')::uuid and outcome is null and expires_at>clock_timestamp();
    return jsonb_build_object('result',case when found then 'ok' else 'unchanged' end);
  end if;
  if action<>'issue_reset' or not p.enabled or t.discord_id is null or dc is distinct from t.discord_id then
    return '{"result":"invalid"}'::jsonb;
  end if;
  perform sw_internal.close_reset(p.uid,'superseded');
  secret:='RP'||upper(replace(gen_random_uuid()::text,'-',''));
  deadline:=clock_timestamp()+interval '10 minutes';
  insert into sw_internal.reset_history(uid,issuer,expires_at,fingerprint)
    values(p.uid,actor,deadline,sha256(convert_to(secret,'UTF8')));
  return jsonb_build_object('result','ok','code',secret,'expiresAt',deadline);
end $$;

-- 所有帳號管理沿用正式登入檢查。一般遊戲操作不必讀取聯絡資料。
create function sw_internal.security_request(action text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  actor uuid:=auth.uid();
  r jsonb;
  n int;
begin
  if action in ('bind_discord','issue_reset','revoke_reset','reset_history','password_context') then
    r:=sw_internal.monitored_request('status','{}'::jsonb);
    if r->>'result'<>'ok' then return r; end if;
    if action='password_context' then
      -- 驗證現有密碼前限速。與邀請碼、救援碼使用不同的計數範圍。
      n:=sw_internal.password_attempt(hashtext(actor::text) & 65535);
      if n>10 then return '{"result":"limited"}'::jsonb; end if;
      return r||jsonb_build_object('sid',auth.jwt()->>'session_id',
        'generation',(select generation from sw_internal.logins where uid=actor));
    end if;
    return sw_internal.rescue_manage(actor,action,args);
  end if;
  r:=sw_internal.monitored_request(action,args);
  if action='list' and r->>'result'='ok' and exists(select from sw_internal.managers where uid=actor) then
    return r||jsonb_build_object('tickets',coalesce((
      select jsonb_agg(e.item||jsonb_build_object('discord',t.discord_id,'note',t.player_note) order by e.seq)
        from jsonb_array_elements(r->'tickets') with ordinality e(item,seq)
        join sw_internal.tickets t on t.id=(e.item->>'id')::uuid
    ),'[]'::jsonb));
  end if;
  return r;
end $$;

create function sw_internal.password_attempt(slot integer) returns int
language sql security invoker set search_path='' as $$
  insert into sw_internal.attempts as a(bucket,tries) values(-1-slot,1)
    on conflict(bucket) do update set
      tries=case when a.since_at<=now()-interval '10 minutes' then 1 else a.tries+1 end,
      since_at=case when a.since_at<=now()-interval '10 minutes' then now() else a.since_at end
    returning tries;
$$;

-- 僅由 Edge Function 呼叫。一般玩家及管理員都不能從瀏覽器要求改密許可。
create function sw_internal.authorize_password(mode text,params jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  u uuid;
  sid uuid;
  gen uuid;
  rev bigint;
  rid uuid;
  job_id uuid;
  account_name text:=params->>'account';
begin
  if mode='reset' then
    if sw_internal.password_attempt(65536+(hashtext(coalesce(params->>'source','')) & 65535))>20
       or sw_internal.password_attempt(131072+(hashtext(account_name) & 65535))>12 then
      return '{"result":"invalid"}'::jsonb;
    end if;
    select uid into u from sw_internal.players where account=account_name and enabled for update;
    if not found or exists(select from sw_internal.managers where uid=u) then
      return '{"result":"invalid"}'::jsonb;
    end if;
    select id into rid from sw_internal.reset_history where uid=u and outcome is null
      and expires_at>clock_timestamp() and fingerprint=sha256(convert_to(params->>'code','UTF8')) for update;
    if not found then return '{"result":"invalid"}'::jsonb; end if;
  elsif mode='change' then
    u:=(params->>'uid')::uuid;
    sid:=(params->>'sid')::uuid;
    gen:=(params->>'generation')::uuid;
    rev:=(params->>'revision')::bigint;
    perform 1 from sw_internal.players p join sw_internal.logins l on p.uid=l.uid
      join auth.sessions s on s.id=l.current_id and s.user_id=p.uid
      where p.uid=u and p.enabled and p.account=account_name and p.revision=rev
        and l.current_id=sid and l.generation=gen for update of p;
    if not found then return '{"result":"invalid"}'::jsonb; end if;
  elsif mode='cancel' then
    delete from sw_internal.password_jobs where uid=(params->>'uid')::uuid and job=(params->>'job')::uuid;
    return '{"result":"ok"}'::jsonb;
  else return '{"result":"invalid"}'::jsonb;
  end if;
  delete from sw_internal.password_jobs where uid=u and deadline<=clock_timestamp();
  insert into sw_internal.password_jobs(uid,reset_id,sid,generation,revision) values(u,rid,sid,gen,rev)
    on conflict do nothing returning job into job_id;
  if not found then return '{"result":"invalid"}'::jsonb; end if;
  return jsonb_build_object('result','ok','uid',u,'job',job_id);
end $$;

-- Auth 管理介面在同一交易更新密碼、撤銷工作階段及寫入伺服器專用的操作編號。
-- 延至交易結束再核對，讓新密碼、生效紀錄及舊碼失效一起成功或回滾。
create function sw_internal.finish_password() returns trigger
language plpgsql security definer set search_path='' as $$
declare
  j sw_internal.password_jobs%rowtype;
  marker text;
  rev bigint;
begin
  select revision into rev from sw_internal.players where uid=new.id and enabled for update;
  if not found then raise exception 'password_not_authorized' using errcode='42501'; end if;
  select raw_app_meta_data->>'sw_password_event' into marker from auth.users where id=new.id;
  delete from sw_internal.password_jobs where uid=new.id and job::text=marker
    and deadline>clock_timestamp() returning * into j;
  if not found or marker is not distinct from old.raw_app_meta_data->>'sw_password_event' then
    raise exception 'password_not_authorized' using errcode='42501';
  end if;
  if j.reset_id is not null then
    update sw_internal.reset_history set fingerprint=null,closed_at=clock_timestamp(),outcome='used'
      where uid=new.id and id=j.reset_id and outcome is null and expires_at>clock_timestamp()
        and not exists(select from sw_internal.managers where uid=new.id);
    if not found then raise exception 'reset_expired' using errcode='42501'; end if;
  else
    if j.revision is distinct from rev or not exists(select from sw_internal.logins where uid=new.id
        and current_id=j.sid and generation=j.generation) then
      raise exception 'password_stale' using errcode='42501';
    end if;
    perform sw_internal.close_reset(new.id,'changed');
  end if;
  -- 先讓舊遊戲權限及所有等待交接作廢。新登入時會建立新的分頁狀態。
  update sw_internal.logins set generation=gen_random_uuid(),current_id=gen_random_uuid(),
    signed_at=clock_timestamp(),waiting_id=null,requested_at=null where uid=new.id;
  delete from sw_internal.presence where uid=new.id;
  begin
    perform realtime.send('{}'::jsonb,'check','sw-login:'||new.id::text,true);
  exception when others then null;
  end;
  return new;
end $$;
create constraint trigger sw_finish_password after update of encrypted_password on auth.users
  deferrable initially deferred for each row
  when (old.encrypted_password is distinct from new.encrypted_password)
  execute function sw_internal.finish_password();

create function public.sw_password_authorize(mode text,params jsonb) returns jsonb
language sql security invoker set search_path='' as $$
  select sw_internal.authorize_password(mode,params)
$$;
create or replace function public.sw_beta(action text,args jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$
  select sw_internal.security_request(action,args)
$$;
revoke all on function sw_internal.close_reset(uuid,text),sw_internal.stop_resets(),
  sw_internal.forget_contact(),sw_internal.rescue_manage(uuid,text,jsonb),
  sw_internal.password_attempt(integer),sw_internal.finish_password(),
  sw_internal.authorize_password(text,jsonb),public.sw_password_authorize(text,jsonb),
  sw_internal.monitored_request(text,jsonb),sw_internal.security_request(text,jsonb)
  from public,anon,authenticated,service_role;
grant execute on function sw_internal.security_request(text,jsonb) to authenticated;
grant execute on function sw_internal.authorize_password(text,jsonb),public.sw_password_authorize(text,jsonb) to service_role;
