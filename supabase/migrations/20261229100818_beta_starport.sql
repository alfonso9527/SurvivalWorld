-- 公開編號由資料庫指派。伺服器只保留每人最後一個位置，不公開 UID、分頁或登入帳號。
create table sw_internal.port_members(
  uid uuid primary key references sw_internal.players(uid) on delete cascade,
  num bigint generated always as identity(start with 1001) unique,
  page uuid not null, visit uuid not null, seen timestamptz not null,
  joined timestamptz not null, spoken timestamptz, last_message uuid,
  job int not null, rank int not null, style jsonb not null, pose jsonb,
  first_line bigint not null
);
create index port_recent on sw_internal.port_members(seen);
-- 僅供即時補收，資料庫重啟時允許清空。
create unlogged table sw_internal.port_lines(
  seq bigint generated always as identity primary key,
  author bigint not null, body text not null, sent timestamptz not null
);
alter table sw_internal.port_members enable row level security;
alter table sw_internal.port_lines enable row level security;
revoke all on sw_internal.port_members,sw_internal.port_lines from public,anon,authenticated,service_role;

create function sw_internal.port_active() returns setof sw_internal.port_members
language sql stable security invoker set search_path='' as $$
  select m.* from sw_internal.port_members m
    join sw_internal.players p on p.uid=m.uid and p.enabled
    join sw_internal.presence a on a.uid=m.uid and a.page_id=m.page and a.seen_at>'-infinity'
    join sw_internal.logins l on l.uid=m.uid and l.current_id=a.session_id
    join auth.sessions s on s.id=l.current_id and s.user_id=m.uid
    where m.seen>statement_timestamp()-interval '24 seconds'
$$;

-- 只輸出紙娃娃可見欄位，順序與星港外觀解碼一致。
create function sw_internal.port_style(h jsonb) returns jsonb
language plpgsql immutable security invoker set search_path='' as $$
declare
  pieces jsonb:='[]';
  k text;
  style_id text;
  slot text;
  equipment integer:=0;
  bit_value integer:=1;
begin
  foreach k in array array['hat','suit','back','hair','face','gloves','shoes','weapon'] loop
    style_id:=h#>>array['look',k];
    pieces:=pieces||jsonb_build_array(case when style_id in ('fox','moon','pilot','sprout','rabbit','tide') then style_id else '' end);
  end loop;
  foreach k in array array['blade','hammer','coat','vest','boots','greaves','grip','magnet','focus','lens','sunring','ruby'] loop
    slot:=case k when 'blade' then 'weapon' when 'coat' then 'body' when 'boots' then 'feet'
      when 'grip' then 'hands' when 'focus' then 'charm' when 'ruby' then 'ring' end;
    if h#>>array['wear',k]='true' or (slot is not null and coalesce(h#>>array['raidGear','wear',slot],'')<>'') then
      equipment:=equipment+bit_value;
    end if;
    bit_value:=bit_value*2;
  end loop;
  return jsonb_build_array(case when h->>'color'~'^[0-3]$' then (h->>'color')::int else 0 end,equipment)||pieces;
end $$;

create function sw_internal.port_request(action text,args jsonb) returns jsonb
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
  if action is null or action not in ('port_join','port_sync','port_leave') then
    return sw_internal.backup_request(action,args);
  end if;
  if u is null then raise exception 'login_required' using errcode='42501'; end if;
  if octet_length(args::text)>1024 then return '{"result":"invalid"}'; end if;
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
          insert into sw_internal.port_lines(author,body,sent) values(member.num,msg,now_at) returning seq into latest;
          delete from sw_internal.port_lines where seq<=latest-60 or sent<=now_at-interval '10 minutes';
          update sw_internal.port_members set spoken=now_at,last_message=request_id where uid=u;
          wake:=true;
        end if;
      end if;
      if member.pose is distinct from pos or member.seen<now_at-interval '7 seconds' then
        update sw_internal.port_members set pose=pos,seen=now_at where uid=u;
      end if;
      since:=greatest(member.first_line,case when args->>'since'~'^[0-9]{1,16}$' then (args->>'since')::bigint end);
      select coalesce(jsonb_agg(jsonb_build_array(seq,author,body) order by seq),'[]'::jsonb),
        coalesce(max(seq),since) into lines,latest from sw_internal.port_lines
        where seq>since and sent>now_at-interval '10 minutes';
    end if;
    select coalesce(jsonb_agg(jsonb_build_array(m.num,m.job,m.rank,
      case when pos is not null and m.pose is not null then m.style end,
      case when pos is not null then m.pose else null end,m.pose is not null) order by m.num),'[]'::jsonb)
      into people from sw_internal.port_active() m;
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
revoke all on function sw_internal.port_active(),sw_internal.port_style(jsonb),
  sw_internal.port_request(text,jsonb),sw_internal.backup_request(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function sw_internal.port_request(text,jsonb) to authenticated;
create or replace function public.sw_beta(action text,args jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$
  select sw_internal.port_request(action,args)
$$;
