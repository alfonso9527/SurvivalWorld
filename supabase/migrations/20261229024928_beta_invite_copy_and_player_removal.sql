-- 只為新的一般邀請碼保留加密副本。管理員資格碼及舊碼不回填。
alter table sw_internal.tickets add column vault_id uuid unique;

create or replace function sw_internal.issue(issuer uuid, is_manager boolean default false) returns text
language plpgsql security invoker set search_path = '' as $$
declare code text; secret_id uuid;
begin
  code := 'SW'||upper(left(replace(gen_random_uuid()::text,'-',''),10)
                    ||left(replace(gen_random_uuid()::text,'-',''),10));
  if not is_manager then
    secret_id := vault.create_secret(code);
  end if;
  insert into sw_internal.tickets(fingerprint,suffix,issued_by,manager,vault_id)
    values(sha256(convert_to(code,'UTF8')),right(code,4),issuer,is_manager,secret_id);
  return code;
end $$;

-- 兌換或撤銷與移除副本在同一筆交易內完成。若註冊回滾，邀請碼仍可使用。
create function sw_internal.forget_invite() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if old.vault_id is not null and not old.manager and (new.revoked or new.redeemed_at is not null) then
    delete from vault.secrets where id=old.vault_id;
    new.vault_id:=null;
  end if;
  return new;
end $$;
revoke all on function sw_internal.forget_invite() from public, anon, authenticated, service_role;
create trigger sw_retire_invite before update of redeemed_at, revoked on sw_internal.tickets
  for each row execute function sw_internal.forget_invite();

create function sw_internal.manage(action text,args jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid:=auth.uid();
  victim uuid;
  codes jsonb;
  wanted uuid;
begin
  -- 敏感操作還須確認登入工作階段，避免已登出的舊權杖繼續操作。
  if actor is null or not exists(
    select 1 from sw_internal.managers m join sw_internal.players a on a.uid=m.uid
      join auth.sessions s on s.user_id=m.uid
      where m.uid=actor and a.enabled and s.id=nullif(auth.jwt()->>'session_id','')::uuid
      for share of a,m
  ) then raise exception 'manager_only' using errcode='42501'; end if;

  if action='copy_invites' then
    if args ? 'id' then
      wanted:=(args->>'id')::uuid;
      if wanted is null then return '{"result":"invalid"}'::jsonb; end if;
    elsif (args->'all') is distinct from 'true'::jsonb then
      return '{"result":"invalid"}'::jsonb;
    end if;
    -- 名冊只回傳末四碼。每次複製重新查核，排除失效、已用及管理員專用碼。
    select coalesce(jsonb_agg(v.decrypted_secret order by t.issued_at desc,t.id),'[]'::jsonb)
      into codes from (
        select id,issued_at,vault_id,fingerprint from sw_internal.tickets
          where not manager and not revoked and redeemed_at is null and vault_id is not null
            and (wanted is null or id=wanted) for share
      ) t join vault.decrypted_secrets v on v.id=t.vault_id
      where sha256(convert_to(v.decrypted_secret,'UTF8'))=t.fingerprint;
    return jsonb_build_object('result','ok','codes',codes);
  end if;

  if action='delete_player' then
    -- 帳號、UID 和原邀請碼的紀錄 ID 必須同時吻合，舊畫面不能刪掉日後同名的新帳號。
    select p.uid into victim from sw_internal.players p join sw_internal.tickets t on t.id=p.ticket
    where p.uid=(args->>'uid')::uuid and p.uid<>actor and p.ticket=(args->>'id')::uuid
      and p.account=args->>'account' and jsonb_typeof(args->'account')='string'
      and t.redeemed_by=p.uid and not t.manager
      and not exists(select 1 from sw_internal.managers m where m.uid=p.uid)
    for update of p;
    if not found then return '{"result":"unchanged"}'::jsonb; end if;
    -- 外鍵一併清除身分、工作階段與雲端角色。保留兌換時間，刪除後舊碼不會恢復。
    delete from auth.users where id=victim;
    if not found then return '{"result":"unchanged"}'::jsonb; end if;
    return '{"result":"ok"}'::jsonb;
  end if;
  return '{"result":"invalid"}'::jsonb;
end $$;
revoke all on function sw_internal.manage(text,jsonb) from public, anon, authenticated, service_role;
grant execute on function sw_internal.manage(text,jsonb) to authenticated;

create or replace function public.sw_beta(action text, args jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path = ''
as $$
  select case when action in ('copy_invites','delete_player')
    then sw_internal.manage(action,args)
    else sw_internal.account(action,args)
  end
$$;
