-- 電梯求生內測。私人資料表不向瀏覽器開放，所有權限在資料庫重新確認。
create schema sw_internal;
revoke all on schema sw_internal from public, anon, authenticated;
create table sw_internal.managers(
  uid uuid primary key references auth.users(id) on delete cascade
);
create table sw_internal.tickets(
  id uuid primary key default gen_random_uuid(),
  fingerprint bytea unique not null,
  suffix text not null,
  issued_at timestamptz not null default now(),
  manager boolean not null default false,
  issued_by uuid,
  allocation uuid not null unique default gen_random_uuid(),
  revoked boolean not null default false,
  redeemed_at timestamptz,
  redeemed_by uuid unique references auth.users(id) on delete set null
);
create table sw_internal.attempts(
  bucket integer primary key,
  since_at timestamptz not null default now(),
  tries integer not null default 1
);
create table sw_internal.players(
  uid uuid primary key references auth.users(id) on delete cascade,
  account text not null unique,
  ticket uuid not null unique references sw_internal.tickets(id),
  joined_at timestamptz not null default now(),
  enabled boolean not null default true,
  revision bigint not null default 0,
  saved_at timestamptz,
  operation uuid,
  payload text
);
alter table sw_internal.managers enable row level security;
alter table sw_internal.tickets enable row level security;
alter table sw_internal.players enable row level security;
alter table sw_internal.attempts enable row level security;
revoke all on all tables in schema sw_internal from public, anon, authenticated;

-- 僅供資料庫擁有者初始化管理員，或後台核發一般邀請碼。只留摘要及末四碼。
create function sw_internal.issue(issuer uuid, is_manager boolean default false) returns text
language plpgsql security invoker set search_path = '' as $$
declare code text;
begin
  code := 'SW'||upper(left(replace(gen_random_uuid()::text,'-',''),10)
                    ||left(replace(gen_random_uuid()::text,'-',''),10));
  insert into sw_internal.tickets(fingerprint,suffix,issued_by,manager)
    values(sha256(convert_to(code,'UTF8')),right(code,4),issuer,is_manager);
  return code;
end $$;

-- 這個查詢只接受後端服務角色。有效碼對應一個事先保留的使用者 ID，非由瀏覽器指定。
create function sw_internal.reserve(code text, source text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare candidate uuid; n integer;
begin
  if code is null or code !~ '^SW[0-9A-F]{20}$' then return null; end if;
  select allocation into candidate from sw_internal.tickets where not revoked and redeemed_at is null
    and fingerprint=sha256(convert_to(code,'UTF8'));
  -- 單向分桶限制無效嘗試，不保存 IP。設定上限避免累積大量紀錄。
  insert into sw_internal.attempts as a(bucket,tries)
    values (hashtext(coalesce(source,'')) & 65535,case when candidate is null then 1 else 0 end)
    on conflict(bucket) do update set
      tries=case when a.since_at<=now()-interval '10 minutes' then excluded.tries else a.tries+excluded.tries end,
      since_at=case when a.since_at<=now()-interval '10 minutes' then now() else a.since_at end
    returning tries into n;
  if n>20 then return null; end if;
  return candidate;
end $$;

create function public.sw_reserve(code text, source text) returns uuid
language sql security invoker set search_path = ''
as $$ select sw_internal.reserve(code,source) $$;

-- 專用內測專案。Auth 寫入、消耗邀請碼及建立玩家同一交易，任何一步失敗全部回滾。
-- 公開註冊 API 無法指定後端保留的 ID。拒絕一般註冊、匿名及第三方直接建立帳號。
create function sw_internal.on_register() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t sw_internal.tickets%rowtype; username text;
begin
  if new.email is null or new.email !~ '^[a-z][a-z0-9_]{3,19}@sw-beta[.]invalid$' then
    raise exception 'invitation_required' using errcode='42501';
  end if;
  username:=split_part(new.email,'@',1);
  update sw_internal.tickets set redeemed_by=new.id,redeemed_at=now()
    where allocation=new.id and not revoked and redeemed_at is null returning * into t;
  if not found then raise exception 'invitation_required' using errcode='42501'; end if;
  insert into sw_internal.players(uid,ticket,account) values(new.id,t.id,username);
  if t.manager then insert into sw_internal.managers(uid) values(new.id); end if;
  return new;
end $$;
create trigger sw_invitation_required after insert on auth.users
for each row execute function sw_internal.on_register();

create function sw_internal.account(action text, args jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  u uuid := auth.uid();
  manager boolean := exists(select from sw_internal.managers where uid=u);
  p sw_internal.players%rowtype;
  codes jsonb := '[]'::jsonb;
  amount integer;
  content text;
  op uuid;
  expected bigint;
begin
  if u is null then raise exception 'login_required' using errcode='42501'; end if;
  select * into p from sw_internal.players where uid=u for update;
  if not found or not p.enabled then return '{"result":"denied"}'::jsonb; end if;
  if action = 'status' then
    return jsonb_build_object('result','ok','uid',u,'account',p.account,'manager',manager,
      'revision',p.revision,'savedAt',p.saved_at);
  end if;

  if action in ('load','save') then
    if (args->>'uid') is distinct from u::text then return '{"result":"denied"}'::jsonb; end if;
    if action = 'load' then
      return jsonb_build_object('result','ok','revision',p.revision,'data',p.payload,'savedAt',p.saved_at,'operation',p.operation);
    end if;
    op := (args->>'operation')::uuid;
    expected := (args->>'revision')::bigint;
    content := args->>'data';
    if op is null or expected is null or content is null or octet_length(content)>2097152 then
      return '{"result":"invalid"}'::jsonb;
    end if;
    -- 回應中斷時，同一批次可以原樣重送。過期分頁永遠不能直接覆蓋新版。
    if p.operation=op and p.payload=content and expected=p.revision-1 then
      return jsonb_build_object('result','ok','revision',p.revision,'savedAt',p.saved_at);
    end if;
    if p.revision<>expected or p.operation=op then return '{"result":"conflict"}'::jsonb; end if;
    if jsonb_typeof(content::jsonb->'state') is distinct from 'object'
       or jsonb_typeof(content::jsonb->'state'->'hero') is distinct from 'object'
       or content::jsonb->>'version' is distinct from '25' then
      return '{"result":"invalid"}'::jsonb;
    end if;
    update sw_internal.players set payload=content,revision=revision+1,operation=op,saved_at=now()
      where uid=u returning * into p;
    return jsonb_build_object('result','ok','revision',p.revision,'savedAt',p.saved_at);
  end if;

  if not manager then raise exception 'manager_only' using errcode='42501'; end if;
  if action = 'mint' then
    amount:=(args->>'count')::integer;
    if amount is null or amount not between 1 and 50 then return '{"result":"invalid"}'::jsonb; end if;
    for i in 1..amount loop
      codes:=codes||to_jsonb(sw_internal.issue(u));
    end loop;
    return jsonb_build_object('result','ok','codes',codes);
  elsif action = 'list' then
    return jsonb_build_object('result','ok','tickets',coalesce((
      select jsonb_agg(jsonb_build_object('id',t.id,'suffix',t.suffix,'revoked',t.revoked,
        'account',p2.account,'used',t.redeemed_at is not null,'uid',p2.uid,'enabled',p2.enabled,'revision',p2.revision,
        'savedAt',p2.saved_at,'joinedAt',p2.joined_at) order by t.issued_at desc,t.id)
      from sw_internal.tickets t left join sw_internal.players p2 on p2.ticket=t.id where not t.manager
    ),'[]'::jsonb));
  elsif action = 'revoke' then
    update sw_internal.tickets set revoked=true where id=(args->>'id')::uuid and redeemed_at is null and not revoked;
  elsif action in ('enable','disable') then
    update sw_internal.players set enabled=(action='enable') where ticket=(args->>'id')::uuid and uid<>u and uid not in (select m.uid from sw_internal.managers m);
  else return '{"result":"invalid"}'::jsonb;
  end if;
  return jsonb_build_object('result',case when found then 'ok' else 'unchanged' end);
end $$;

create function public.sw_beta(action text, args jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path = ''
as $$ select sw_internal.account(action,args) $$;
revoke all on all functions in schema sw_internal from public, anon, authenticated, service_role;
revoke all on function public.sw_beta(text,jsonb), public.sw_reserve(text,text) from public, anon, authenticated, service_role;
grant usage on schema sw_internal to authenticated, service_role;
grant execute on function sw_internal.reserve(text,text), public.sw_reserve(text,text) to service_role;
grant execute on function sw_internal.account(text,jsonb), public.sw_beta(text,jsonb) to authenticated;
