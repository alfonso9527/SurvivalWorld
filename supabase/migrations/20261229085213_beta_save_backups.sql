-- 只在私人結構保留完整進度。管理頁取得摘要和備份識別，不接收玩家的原始存檔。
create table sw_internal.save_backups(
  id uuid primary key default gen_random_uuid(),
  uid uuid not null references sw_internal.players(uid) on delete cascade,
  revision bigint not null,
  saved_at timestamptz not null,
  kind text not null check(kind in ('first','floor','death','hero','before_restore')),
  payload text not null,
  created_at timestamptz not null default clock_timestamp(),
  restored_by uuid,
  restored_from bigint
);
create unique index sw_recent_saves on sw_internal.save_backups(uid,revision desc) where kind<>'before_restore';
create unique index sw_restore_guard on sw_internal.save_backups(uid) where kind='before_restore';
create index sw_backup_owner on sw_internal.save_backups(uid);
alter table sw_internal.save_backups enable row level security;
revoke all on sw_internal.save_backups from public,anon,authenticated,service_role;

-- 利用既有成功同步的交易建立備份，換樓不需要再次上傳。一般同樓同步及重送不擠掉換樓紀錄。
create function sw_internal.archive_progress() returns trigger
language plpgsql security invoker set search_path='' as $$
declare
  previous jsonb;
  incoming jsonb;
  reason text;
begin
  -- 還原本身已有獨立的保護副本，不把還原誤算為新一次換樓。
  if exists(select from sw_internal.save_backups where uid=new.uid
      and kind='before_restore' and revision=old.revision) then return new; end if;
  previous:=old.payload::jsonb->'state';
  incoming:=new.payload::jsonb->'state';
  -- 死亡時只保留上次已同步的版本，不改變永久死亡規則。
  if old.payload is not null and coalesce(previous->>'dead','false')='false'
      and coalesce(incoming->>'dead','false')<>'false' then
    insert into sw_internal.save_backups(uid,revision,saved_at,kind,payload)
      values(old.uid,old.revision,old.saved_at,'death',old.payload)
      on conflict(uid,revision) where kind<>'before_restore' do nothing;
  elsif old.payload is null then reason:='first';
  elsif previous#>>'{hero,id}' is distinct from incoming#>>'{hero,id}' then reason:='hero';
  elsif previous#>>'{floor,n}' is distinct from incoming#>>'{floor,n}' then reason:='floor';
  else return new;
  end if;
  if reason is not null then
    insert into sw_internal.save_backups(uid,revision,saved_at,kind,payload)
      values(new.uid,new.revision,new.saved_at,reason,new.payload);
  end if;
  delete from sw_internal.save_backups where id in (
    select id from sw_internal.save_backups where uid=new.uid and kind<>'before_restore'
      order by revision desc offset 5);
  return new;
end $$;
create trigger sw_archive_progress after update of revision on sw_internal.players
  for each row when (new.revision>old.revision and new.payload is not null)
  execute function sw_internal.archive_progress();

-- 摘要只取固定欄位。異常數值不影響其他版本，亦不把任意文字或物件送到後台。
create function sw_internal.progress_summary(data text) returns jsonb
language plpgsql immutable security invoker set search_path='' as $$
declare
  doc jsonb:=data::jsonb;
  s jsonb:=doc->'state';
  floor_no text:=s#>>'{floor,n}';
  hero_rank text:=s#>>'{hero,rank}';
  job_no text:=s#>>'{hero,career,job}';
begin
  return jsonb_build_object(
    'floor',case when floor_no~'^[1-9][0-9]{0,14}$' then floor_no::bigint end,
    'rank',case when hero_rank~'^[1-9][0-9]{0,6}$' then hero_rank::int end,
    'job',case when job_no~'^[0-9]{1,3}$' then job_no::int end,
    'dead',coalesce(s->>'dead','false')<>'false',
    'valid',coalesce(doc->>'version'='25' and floor_no~'^[1-9][0-9]{0,14}$'
      and hero_rank~'^[1-9][0-9]{0,6}$',false));
end $$;

create function sw_internal.backup_request(action text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  actor uuid:=auth.uid();
  access_result jsonb;
  player sw_internal.players%rowtype;
  chosen sw_internal.save_backups%rowtype;
  recent jsonb;
  stamp timestamptz;
begin
  -- 先驗證身分、帳號啟用狀態及當前登入。帳號名稱、UID、原票號一併核對，禁止操作其他管理員。
  if actor is null then raise exception 'login_required' using errcode='42501'; end if;
  if action is null or action not in ('backup_list','backup_restore') then
    access_result:=sw_internal.security_request(action,args);
    -- 只在登入已被替換時補查，避免一般探測讀取備份內容。
    if access_result->>'result'='replaced' and exists(
      select from sw_internal.save_backups b join auth.sessions s on s.user_id=b.uid
      where b.uid=actor and b.kind='before_restore' and s.created_at<=b.created_at
        and s.id=nullif(auth.jwt()->>'session_id','')::uuid
    ) then return access_result||'{"reason":"restore"}'::jsonb; end if;
    return access_result;
  end if;
  access_result:=sw_internal.monitored_request('status','{}'::jsonb);
  if access_result->>'result'<>'ok' then return access_result; end if;
  if access_result->'manager' is distinct from 'true'::jsonb then
    raise exception 'manager_only' using errcode='42501';
  end if;
  select p.* into player from sw_internal.players p join sw_internal.tickets t on t.id=p.ticket
    where p.uid=(args->>'uid')::uuid and p.account=args->>'account' and t.redeemed_by=p.uid
      and (p.uid=actor or (p.ticket=(args->>'id')::uuid and not t.manager
        and not exists(select from sw_internal.managers m where m.uid=p.uid)))
    for update of p;
  if not found then return '{"result":"unchanged"}'::jsonb; end if;
  if action='backup_list' then
    select coalesce(jsonb_agg(sw_internal.progress_summary(b.payload)||jsonb_build_object(
      'id',b.id,'kind',b.kind,'revision',b.revision,'savedAt',b.saved_at,'createdAt',b.created_at,
      'restoredFrom',b.restored_from,'same',b.payload=player.payload)
      order by (b.kind='before_restore') desc,b.revision desc),'[]'::jsonb) into recent
      from sw_internal.save_backups b where b.uid=player.uid;
    return jsonb_build_object('result','ok','current',sw_internal.progress_summary(player.payload)||
      jsonb_build_object('revision',player.revision,'savedAt',player.saved_at),
      'backups',recent,'online',exists(
        select from sw_internal.presence a join sw_internal.logins l on l.uid=a.uid and l.current_id=a.session_id
          join auth.sessions s on s.id=l.current_id and s.user_id=l.uid
        where l.uid=player.uid and a.seen_at>=clock_timestamp()-interval '150 seconds'));
  end if;
  if jsonb_typeof(args->'confirm') is distinct from 'string' or args->>'confirm' is distinct from player.account
     or args->>'revision' is distinct from player.revision::text then
    return '{"result":"conflict"}'::jsonb;
  end if;
  select * into chosen from sw_internal.save_backups where uid=player.uid and id=(args->>'backupId')::uuid
    and revision<player.revision and payload<>player.payload for update;
  if not found or sw_internal.progress_summary(chosen.payload)->'valid' is distinct from 'true'::jsonb then
    return '{"result":"unchanged"}'::jsonb;
  end if;

  -- 同一帳號已加鎖。先取出選定版本，再替換保護副本，故也能安全撤回上一次還原。
  stamp:=clock_timestamp();
  delete from sw_internal.save_backups where uid=player.uid and kind='before_restore';
  insert into sw_internal.save_backups(uid,revision,saved_at,kind,payload,created_at,restored_by,restored_from)
    values(player.uid,player.revision,player.saved_at,'before_restore',player.payload,stamp,actor,chosen.revision);
  update sw_internal.players set payload=chosen.payload,revision=revision+1,saved_at=stamp,operation=gen_random_uuid()
    where uid=player.uid;
  -- 不倒退版本、不沿用現有交接或暫存。新登入才有權下載還原結果。
  update sw_internal.logins set current_id=gen_random_uuid(),signed_at=clock_timestamp(),
    generation=gen_random_uuid(),waiting_id=null,requested_at=null where uid=player.uid;
  delete from sw_internal.presence where uid=player.uid;
  begin
    perform realtime.send('{}'::jsonb,'check','sw-login:'||player.uid::text,true);
  exception when others then null;
  end;
  return jsonb_build_object('result','ok','revision',player.revision+1,'savedAt',stamp);
end $$;

revoke all on function sw_internal.archive_progress(),sw_internal.progress_summary(text),
  sw_internal.backup_request(text,jsonb),sw_internal.security_request(text,jsonb)
  from public,anon,authenticated,service_role;
grant execute on function sw_internal.backup_request(text,jsonb) to authenticated;
create or replace function public.sw_beta(action text,args jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$
  select sw_internal.backup_request(action,args)
$$;
