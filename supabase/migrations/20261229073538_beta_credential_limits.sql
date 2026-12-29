-- 調整註冊觸發器的帳號長度下限。沿用邀請碼與管理員判定，不重寫現有帳號或存檔。
create or replace function sw_internal.on_register() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t sw_internal.tickets%rowtype; username text;
begin
  if new.email is null or new.email !~ '^[a-z][a-z0-9_]{2,19}@sw-beta[.]invalid$' then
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
