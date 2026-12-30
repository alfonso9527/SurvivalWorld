-- 公開暱稱跟著帳號，旅人編號仍由星港分配。舊帳號保留原有編號。
alter table sw_internal.players add column nickname text
  check (nickname collate "C" ~ '^[一-鿿㐀-䶿A-Za-z0-9_]{1,8}$');
alter table sw_internal.port_lines add column nickname text;

-- 只在建立帳號時讀取暱稱，這個欄位不參與權限或登入判定。玩家資料、邀請碼核銷與初始暱稱同時成立。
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
  insert into sw_internal.players(uid,ticket,account,nickname)
    values(new.id,t.id,username,new.raw_user_meta_data->>'sw_nickname');
  if t.manager then insert into sw_internal.managers(uid) values(new.id); end if;
  return new;
end $$;

-- 聊天保留送出當下的名稱。名單末欄加入目前暱稱，改名會使名單快取失效。
create or replace function sw_internal.port_request(action text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  u uuid:=auth.uid();
  sid uuid:=nullif(auth.jwt()->>'session_id','')::uuid;
  page_id_arg uuid;
  token uuid;
  now_at timestamptz:=clock_timestamp();
  member sw_internal.port_members%rowtype;
  doc jsonb;
  h jsonb;
  pos jsonb:=nullif(args->'pose','null'::jsonb);
  msg text;
  nick text;
  request_id uuid;
  wake boolean:=false;
  peer uuid;
  lines jsonb:='[]';
  people jsonb;
  latest bigint;
  since bigint;
  response jsonb;
  frame_key text;
begin
  if action is null or action not in ('port_join','port_sync','port_leave','rename') then
    response:=sw_internal.backup_request(action,args);
    if action in ('claim','takeover','load') and response->>'result'='ok' then
      select nickname into nick from sw_internal.players where uid=u;
      return response||jsonb_build_object('nickname',nick);
    end if;
    return response;
  end if;
  if u is null then raise exception 'login_required' using errcode='42501'; end if;
  if octet_length(args::text)>1024 then return '{"result":"invalid"}'; end if;
  -- 改名只允許目前登入的分頁，與角色存檔分開寫入。
  if action='rename' then
    if jsonb_typeof(args->'nickname') is distinct from 'string' or octet_length(args::text)>256 then
      return '{"result":"invalid"}';
    end if;
    nick:=args->>'nickname';
    perform 1 from sw_internal.players p join sw_internal.logins l on l.uid=p.uid
      join auth.sessions s on s.user_id=p.uid and s.id=l.current_id
      join sw_internal.presence a on a.uid=p.uid and a.session_id=l.current_id
      where p.uid=u and p.enabled and l.current_id=sid and a.page_id::text=args->>'pageId' and a.seen_at>'-infinity'
      for update of p for share of l,a;
    if not found then return '{"result":"denied"}'; end if;
    begin
      update sw_internal.players set nickname=nick where uid=u and nickname is distinct from nick;
    exception when check_violation then return '{"result":"invalid"}';
    end;
    return jsonb_build_object('result','ok','nickname',nick);
  end if;
  page_id_arg:=(args->>'pageId')::uuid;
  token:=(args->>'visit')::uuid;
  if page_id_arg is null or token is null then return '{"result":"invalid"}'; end if;
  -- 逐次核對目前登入與分頁，不透過社交請求重新認領登入。
  perform 1 from sw_internal.players p join sw_internal.logins l on l.uid=p.uid
    join auth.sessions s on s.user_id=p.uid and s.id=l.current_id
    join sw_internal.presence a on a.uid=p.uid and a.session_id=l.current_id
    where p.uid=u and p.enabled and l.current_id=sid and a.page_id=page_id_arg and a.seen_at>'-infinity'
    for share of p,l;
  if not found then return '{"result":"denied"}'; end if;
  select * into member from sw_internal.port_members where uid=u for update;
  if action='port_leave' then
    if member.visit=token and member.page=page_id_arg and member.seen>'-infinity' then
      update sw_internal.port_members set seen='-infinity',pose=null where uid=u;
      wake:=true;
    end if;
    response:='{"result":"ok"}';
  else
    -- 座標、面向、著地與走路旗標只供繪製。
    if pos is not null then
      if not (pos::text~'^\[[0-9]{4}, [0-9]{2,3}, -?1, [01], [01]\]$') then return '{"result":"invalid"}'; end if;
      if (pos->>0)::int not between 1080 and 6232 or (pos->>1)::int not between 60 and 264 then
        return '{"result":"invalid"}';
      end if;
    end if;
    if action='port_join' then
      if member.joined>now_at-interval '0.65 seconds' then return '{"result":"slow"}'; end if;
      select p.payload::jsonb->'state' into doc from sw_internal.players p where p.uid=u;
      h:=doc->'hero';
      if (doc#>>'{elevator,guildChat}'='true' and doc->>'dead'='false' and h#>>'{career,stage}'='play'
          and h#>>'{career,job}'~'^([0-9]|1[01])$' and h->>'rank'~'^[1-9][0-9]{0,5}$'
          and (pos is null or (h#>>'{guild,level}'='4' and h#>>'{guild,to}' is null
            and doc#>>'{floor,n}'~'^[1-9][0-9]*1$' and doc#>>'{floor,started}'='true'
            and doc#>>'{floor,room}'='-1'))) is not true then return '{"result":"locked"}'; end if;
      select coalesce(max(seq),0) into latest from sw_internal.port_lines;
      insert into sw_internal.port_members(uid,page,visit,seen,joined,job,rank,style,pose,first_line)
        values(u,page_id_arg,token,now_at,now_at,(h#>>'{career,job}')::int,(h->>'rank')::int,
          sw_internal.port_style(h),pos,latest)
        on conflict(uid) do update set page=excluded.page,visit=excluded.visit,seen=excluded.seen,joined=excluded.joined,
          job=excluded.job,rank=excluded.rank,style=excluded.style,pose=excluded.pose,first_line=excluded.first_line
        returning * into member;
      wake:=true;
    else
      if member.page is distinct from page_id_arg or member.visit is distinct from token
          or member.seen<=now_at-interval '24 seconds' or (pos is null)<>(member.pose is null) then
        return '{"result":"expired"}';
      end if;
      if args?'text' then
        msg:=btrim(args->>'text');
        request_id:=(args->>'messageId')::uuid;
        if request_id is null or jsonb_typeof(args->'text')<>'string' or char_length(msg) not between 1 and 80
          or msg~'[[:cntrl:]]' or msg~U&'[\202A-\202E\2066-\2069]' or msg!~'[^[:space:]]' then return '{"result":"invalid"}'; end if;
        if request_id is distinct from member.last_message then
          if member.spoken>now_at-interval '1 second' then return '{"result":"slow"}'; end if;
          -- 依寫入先後發出序號，避免同時發言時漏收。
          lock table sw_internal.port_lines in share row exclusive mode;
          insert into sw_internal.port_lines(author,body,sent,nickname)
            select member.num,msg,now_at,p.nickname from sw_internal.players p where p.uid=u returning seq into latest;
          delete from sw_internal.port_lines where seq<=latest-60 or sent<=now_at-interval '10 minutes';
          update sw_internal.port_members set spoken=now_at,last_message=request_id where uid=u;
          wake:=true;
        end if;
      end if;
      if member.pose is distinct from pos or member.seen<now_at-interval '7 seconds' then
        update sw_internal.port_members set pose=pos,seen=now_at where uid=u;
      end if;
      since:=greatest(member.first_line,case when args->>'since'~'^[0-9]{1,16}$' then (args->>'since')::bigint end);
      select coalesce(jsonb_agg(jsonb_build_array(seq,author,body,nickname) order by seq),'[]'::jsonb),
        coalesce(max(seq),since) into lines,latest from sw_internal.port_lines
        where seq>since and sent>now_at-interval '10 minutes';
    end if;
    select coalesce(jsonb_agg(jsonb_build_array(m.num,m.job,m.rank,
      case when pos is not null and m.pose is not null then m.style end,
      case when pos is not null then m.pose else null end,m.pose is not null,p.nickname) order by m.num),'[]'::jsonb)
      into people from sw_internal.port_active() m join sw_internal.players p on p.uid=m.uid;
    frame_key:=hashtextextended(people::text,0)::text;
    response:=jsonb_build_object('result','ok','me',member.num,'frame',frame_key,'lines',lines,'since',latest);
    if action='port_join' or frame_key is distinct from args->>'frame' then
      response:=response||jsonb_build_object('people',people);
    end if;
  end if;
  -- 私人通知僅喚醒收件人。取回內容仍須驗證有效登入。
  if wake then
    for peer in select m.uid from sw_internal.port_active() m where m.uid<>u limit 32 loop
      begin
        perform realtime.send('{}'::jsonb,'port','sw-login:'||peer::text,true);
      exception when others then null;
      end;
    end loop;
  end if;
  insert into sw_internal.activity_days as d(day,response_bytes)
    values ((now_at at time zone 'Asia/Taipei')::date,octet_length(response::text))
    on conflict (day) do update set response_bytes=d.response_bytes+excluded.response_bytes;
  return response;
end $$;


-- 共鬥的暱稱和其他戰況一併計入伺服器流量。
-- 驗證現有登入與存檔，星港及既有功能仍由原本的處理器接手。
create or replace function sw_internal.adam_request(action text,args jsonb) returns jsonb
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
  names jsonb;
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
  -- 只查伺服器回傳的同場與戰報編號。保留原本的貢獻與尾刀判定。
  with visible(num) as (
    select (entry->>0)::bigint from jsonb_array_elements(people) entry
    union all select (entry->>0)::bigint from jsonb_array_elements(board) entry
    union all select w.killer
    union all select w.first_num
    union all select m.num
  )
  select jsonb_object_agg(member.num,p.nickname) into names
    from sw_internal.port_members member join sw_internal.players p on p.uid=member.uid
    where member.num in (select num from visible) and p.nickname is not null;
  if names is not null then
    response:=response||jsonb_build_object('names',names);
  end if;
  insert into sw_internal.activity_days as daily(day,response_bytes)
    values ((clock_timestamp() at time zone 'Asia/Taipei')::date,octet_length(response::text))
    on conflict(day) do update set response_bytes=daily.response_bytes+excluded.response_bytes;
  return response;
end $$;
