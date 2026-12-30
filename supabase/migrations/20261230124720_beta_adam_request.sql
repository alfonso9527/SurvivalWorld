-- 驗證現有登入與存檔，星港及既有功能仍由原本的處理器接手。
create function sw_internal.adam_request(action text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  u uuid:=auth.uid();
  sid uuid:=nullif(auth.jwt()->>'session_id','')::uuid;
  pg uuid;
  token uuid;
  w sw_internal.adam_world%rowtype;
  m sw_internal.adam_players%rowtype;
  d jsonb;
  h jsonb;
  pos jsonb:=args->'pose';
  clock_ms bigint;
  serial_no bigint;
  dmg bigint:=0;
  rev bigint;
  rate int:=100;
  core boolean:=action in ('adam_join','adam_sync');
  people jsonb;
  board jsonb;
  prize jsonb;
  response jsonb;
begin
  if action is null or action not in ('adam_join','adam_sync','adam_watch','adam_leave') then
    return sw_internal.port_request(action,args);
  end if;
  if u is null then raise exception 'login_required' using errcode='42501';end if;
  if octet_length(args::text)>650 then return '{"result":"invalid"}';end if;
  pg:=(args->>'pageId')::uuid;token:=(args->>'visit')::uuid;
  if pg is null or (action<>'adam_watch' and token is null) then return '{"result":"invalid"}';end if;
  select p.revision into rev from sw_internal.players p join sw_internal.logins l on l.uid=p.uid
    join auth.sessions s on s.user_id=p.uid and s.id=l.current_id
    join sw_internal.presence a on a.uid=p.uid and a.session_id=l.current_id
    where p.uid=u and p.enabled and l.current_id=sid and a.page_id=pg and a.seen_at>'-infinity'
    for share of p,l,a;
  if not found then return '{"result":"denied"}';end if;
  if action='adam_leave' then
    update sw_internal.adam_players set seen=0 where uid=u and page=pg and visit=token;
    return '{"result":"ok"}';
  end if;
  if core and (pos::text~'^\[[0-9]{3,4}, [0-9]{2,3}, -?1, [01], [01]\]$'
      and (pos->>0)::int between 372 and 1510 and (pos->>1)::int between 60 and 264) is not true then
    return '{"result":"invalid"}';
  end if;
  if action='adam_join' then
    select p.payload::jsonb->'state' into d from sw_internal.players p where p.uid=u;
    h:=d->'hero';
    if (d->>'dead'='false' and d#>>'{elevator,guildChat}'='true' and d#>>'{floor,room}'='0'
        and d#>>'{floor,rooms,0,sector}'='10' and d#>>'{floor,started}'='true' and d#>>'{floor,n}'~'^[1-9][0-9]*1$'
        and h->>'metroChart'='10' and h#>>'{career,stage}'='play' and h->>'id'~'^[1-9][0-9]{0,15}$'
        and h#>>'{career,job}'~'^([0-9]|1[01])$' and h->>'rank'~'^[1-9][0-9]{0,5}$') is not true then
      return '{"result":"locked"}';
    end if;
    select num into m.num from sw_internal.port_members where uid=u;
    if not found then return '{"result":"locked"}';end if;
  elsif action='adam_sync' then
    if (args->>'seq'~'^[1-9][0-9]{0,12}$' and args->>'cycle'~'^[1-9][0-9]{0,12}$'
        and args->>'damage'~'^[0-9]{1,9}$') is not true then return '{"result":"invalid"}';end if;
    serial_no:=(args->>'seq')::bigint;dmg:=(args->>'damage')::bigint;
    if dmg>300000000 then return '{"result":"invalid"}';end if;
  end if;
  -- 在同一列鎖內確認輪次、扣血、定尾刀、發寶箱。所有時間均在取得鎖後讀取。
  select * into strict w from sw_internal.adam_world where singleton for update;
  clock_ms:=floor(extract(epoch from clock_timestamp())*1000);
  if action='adam_join' then
    insert into sw_internal.adam_players as a(uid,num,hero,page,visit,seq,seen,job,rank,style,pose,revision)
      values(u,m.num,(h->>'id')::bigint,pg,token,0,clock_ms,(h#>>'{career,job}')::int,(h->>'rank')::int,
        sw_internal.port_style(h),pos,rev)
      on conflict(uid) do update set hero=excluded.hero,page=pg,visit=token,seen=clock_ms,
        seq=case when a.page=pg and a.visit=token then a.seq else 0 end,
        pose=pos,revision=rev,job=excluded.job,rank=excluded.rank,style=excluded.style,attacking=false,speed=100
      returning * into m;
  elsif action='adam_sync' then
    select * into m from sw_internal.adam_players where uid=u for update;
    if m.page is distinct from pg or m.visit is distinct from token or m.seen<clock_ms-30000
        or serial_no not in (m.seq,m.seq+1) then return '{"result":"expired"}';end if;
    -- 進度有更新才重讀存檔，離場、死亡或換人後舊場次失效。
    if m.revision<>rev then
      select p.payload::jsonb->'state' into d from sw_internal.players p where p.uid=u;
      if (d#>>'{floor,room}'='0' and d#>>'{floor,rooms,0,sector}'='10'
          and d->>'dead'='false' and d#>>'{hero,id}'=m.hero::text) is not true then
        update sw_internal.adam_players set seen=0 where uid=u;
        return '{"result":"expired"}';
      end if;
    end if;
    if serial_no=m.seq or w.cycle<>(args->>'cycle')::bigint then dmg:=0;end if;
    if serial_no<>m.seq then
      if clock_ms-m.seen<95 then return '{"result":"slow"}';end if;
      update sw_internal.adam_players set seq=serial_no,revision=rev,seen=clock_ms,pose=pos,attacking=dmg>0 and w.hp>0,
        speed=case when job=11 and args->>'control'='pin' then 0
          when job=6 and args->>'control'='slow' then 25 else 100 end where uid=u returning * into m;
    end if;
  end if;
  w:=sw_internal.adam_battle(w,m,clock_ms,dmg,core);
  if core then
    select jsonb_agg(jsonb_build_array(a.num,a.job,a.rank,a.style,a.pose,a.attacking) order by a.num),
      coalesce(min(case when a.seen>clock_ms-850 then a.speed else 100 end),100)
      into people,rate from sw_internal.adam_players a join sw_internal.presence p on p.uid=a.uid and p.page_id=a.page
      where a.seen>clock_ms-3500 and p.seen_at>'-infinity';
  end if;
  select jsonb_agg(jsonb_build_array(num,damage) order by damage desc,num) into board from sw_internal.adam_scores where cycle=w.cycle;
  prize:=sw_internal.adam_prize(u);
  response:=jsonb_build_object('result','ok','now',clock_ms,'cycle',w.cycle,'hp',w.hp,'last',w.last_ms,'until',w.revive,
    'first',w.first_num,'killer',w.killer,'board',board,'prize',prize);
  if not core then select num into m.num from sw_internal.port_members where uid=u;end if;
  response:=response||jsonb_build_object('me',m.num);
  if core then
    response:=response||jsonb_build_object('seq',m.seq,'people',people,'x',w.x,'active',w.active,
      'combat',w.combat,'move',w.move,'rate',rate);
  end if;
  insert into sw_internal.activity_days as daily(day,response_bytes)
    values ((clock_timestamp() at time zone 'Asia/Taipei')::date,octet_length(response::text))
    on conflict(day) do update set response_bytes=daily.response_bytes+excluded.response_bytes;
  return response;
end $$;
revoke all on function sw_internal.adam_request(text,jsonb) from public,anon,authenticated,service_role;
