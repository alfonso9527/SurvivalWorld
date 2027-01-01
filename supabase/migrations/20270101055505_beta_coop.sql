-- 每位玩家同時只佔一席。重新開房或重新加入必須換票，舊分頁不能繼續結算。
create table sw_internal.coop_seats(
  member bigint primary key references sw_internal.port_members(num) on delete cascade,
  host bigint not null references sw_internal.port_members(num) on delete cascade,
  room uuid not null, ticket uuid not null unique, tab uuid not null, pair bigint,
  seen timestamptz not null, opened boolean not null default true,
  avatar bigint not null, serial bigint not null default 0, receipt jsonb
);
create index coop_room on sw_internal.coop_seats(room,seen);
alter table sw_internal.coop_seats enable row level security;
revoke all on sw_internal.coop_seats from public,anon,authenticated,service_role;

-- 每條連線使用獨立的單向私有頻道。訪客只能送按鍵，不能以主人身分發布世界畫面。
create function sw_internal.coop_wire(topic text,sending boolean) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(
   select 1 from sw_internal.coop_seats g join sw_internal.coop_seats h on h.member=g.host and h.room=g.room and h.host=h.member
   join sw_internal.friend_pairs f on f.id=g.pair and f.accepted
   join sw_internal.friend_cards k on k.member=h.member and k.welcome
   join sw_internal.port_members m on m.num in (g.member,h.member)
   join sw_internal.logins l on l.uid=m.uid join sw_internal.presence a on a.uid=m.uid and a.session_id=l.current_id
   join sw_internal.players p on p.uid=m.uid and p.enabled
   where g.member<>h.member and g.opened and h.opened and least(g.seen,h.seen)>now()-interval '60 seconds'
     and m.uid=auth.uid() and l.current_id::text=auth.jwt()->>'session_id' and a.page_id=case when m.num=g.member then g.tab else h.tab end
     and a.seen_at>'-infinity' and topic in ('sw-coop:'||g.ticket||':keys','sw-coop:'||g.ticket||':view')
     and (not sending or (m.num=g.member)=(right(topic,5)=':keys'))
 )
$$;
revoke all on function sw_internal.coop_wire(text,boolean) from public,anon,authenticated,service_role;
grant execute on function sw_internal.coop_wire(text,boolean) to authenticated;
create policy sw_coop_read on realtime.messages for select to authenticated using
 (extension='broadcast' and (select realtime.topic()) like 'sw-coop:%' and (select sw_internal.coop_wire(realtime.topic(),false)));
create policy sw_coop_write on realtime.messages for insert to authenticated with check
 (extension='broadcast' and (select realtime.topic()) like 'sw-coop:%' and (select sw_internal.coop_wire(realtime.topic(),true)));

create function sw_internal.coop_request(action text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  me bigint; page_key uuid; leader bigint; pair_id bigint; stamp timestamptz:=clock_timestamp();
  seat sw_internal.coop_seats%rowtype; owner_seat sw_internal.coop_seats%rowtype;
  roster jsonb; doc jsonb; part jsonb; room_id uuid; live boolean; who text;
begin
  if auth.uid() is null or action is null or action not in ('open','join','tick','leave','resume','list')
    or jsonb_typeof(args) is distinct from 'object' or octet_length(args::text)>131072 then return '{"result":"invalid"}';end if;
  page_key:=(args->>'pageId')::uuid;
  select m.num,p.nickname into me,who from sw_internal.port_members m join sw_internal.players p on p.uid=m.uid and p.enabled
    join sw_internal.logins l on l.uid=m.uid join auth.sessions a on a.id=l.current_id and a.user_id=l.uid
    join sw_internal.presence v on v.uid=m.uid and v.session_id=l.current_id
    where m.uid=auth.uid() and l.current_id::text=auth.jwt()->>'session_id' and v.page_id=page_key and v.seen_at>'-infinity';
  if not found then return '{"result":"denied"}';end if;
  if action='list' then
    select coalesce(jsonb_agg(h.member),'[]') into roster from sw_internal.coop_seats h
      join sw_internal.friend_pairs f on f.lo=least(me,h.member) and f.hi=greatest(me,h.member) and f.accepted
      join sw_internal.friend_cards k on k.member=h.member and k.welcome
      where h.member=h.host and h.opened and h.seen>stamp-interval '12 seconds';
    return jsonb_build_object('result','ok','worlds',roster);
  end if;
  if action in ('open','join') then
    leader:=case when action='open' then me else (args->>'id')::bigint end;
    if leader is null or (action='join' and leader=me) then return '{"result":"denied"}';end if;
    -- 固定順序鎖定開房者與加入者，防止第四、五人同時搶到最後一席。
    perform 1 from sw_internal.port_members where num in (leader,me) order by num for update;
    if not exists(select from sw_internal.friend_cards where member=leader and welcome) then return '{"result":"closed"}';end if;
    select payload::jsonb->'state' into doc from sw_internal.players where uid=auth.uid();
    if doc#>>'{hero,career,stage}' is distinct from 'play' or doc->>'dead' is distinct from 'false' or coalesce((doc->>'travel')::numeric,1)>0
      or doc#>'{hero,guild}' is not null or doc#>>'{hero,carry}' is not null or doc#>>'{floor,room}' is distinct from '-1'
      or (doc#>>'{hero,x}')::numeric>199 then return '{"result":"busy"}';end if;
    if action='join' then
      select h.room,f.id into room_id,pair_id from sw_internal.coop_seats h join sw_internal.friend_pairs f on f.lo=least(me,leader)
        and f.hi=greatest(me,leader) and f.accepted and f.id=(args->>'pair')::bigint
        where h.member=leader and h.host=leader and h.opened and h.seen>stamp-interval '12 seconds' for update of h;
      if not found then return '{"result":"closed"}';end if;
      if (select count(*) from sw_internal.coop_seats where room=room_id and member<>me and opened and seen>stamp-interval '60 seconds')>=4
        then return '{"result":"full"}';end if;
    else room_id:=gen_random_uuid();end if;
    select * into seat from sw_internal.coop_seats where member=me;
    if seat.opened and seat.seen>stamp-interval '60 seconds' and exists(select from sw_internal.coop_seats where member=seat.host and room=seat.room and opened and seen>stamp-interval '60 seconds') then return '{"result":"busy"}';end if;
    insert into sw_internal.coop_seats(member,host,room,ticket,tab,pair,seen,avatar)
      values(me,leader,room_id,gen_random_uuid(),page_key,pair_id,stamp,(doc#>>'{hero,id}')::bigint)
      on conflict(member) do update set host=excluded.host,room=excluded.room,ticket=excluded.ticket,tab=excluded.tab,pair=excluded.pair,
      seen=excluded.seen,opened=true,avatar=excluded.avatar,serial=0,receipt=null returning * into seat;
  else
    select * into seat from sw_internal.coop_seats where member=me;
    if not found or seat.ticket::text is distinct from args->>'ticket' or (action<>'resume' and seat.tab<>page_key)
       then return '{"result":"closed"}';end if;
  end if;
  select * into owner_seat from sw_internal.coop_seats where member=seat.host and room=seat.room and host=member for update;
  live:=found and seat.opened and owner_seat.opened and least(seat.seen,owner_seat.seen)>stamp-interval '60 seconds'
    and exists(select from sw_internal.friend_cards where member=seat.host and welcome)
    and (seat.host=me or exists(select from sw_internal.friend_pairs where id=seat.pair and accepted));
  if action='resume' and live then
    select payload::jsonb->'state' into doc from sw_internal.players where uid=auth.uid();
    live:=coalesce((doc#>>'{hero,id}')::bigint=seat.avatar and doc->>'dead'='false',false);
  end if;
  if seat.host=me and live and action in ('tick','leave') then
    -- 戰利品採累計收據，不接受訪客代發，重送同一序號不會重複入帳。
    for part in select value from jsonb_array_elements(coalesce(args->'reports','[]')) loop
      if jsonb_typeof(part) is distinct from 'object' or (part->>'seq') is null or (part->>'avatar') is null
        or octet_length(part::text)>40000 or jsonb_typeof(part->'goods') is distinct from 'object' or (part->>'seq')!~'^[1-9][0-9]{0,12}$'
        then return '{"result":"invalid"}';end if;
      if exists(select from jsonb_each(part->'goods') x
        where x.key!~'^(prop:|gear:)?[a-zA-Z0-9]{1,40}$' or jsonb_typeof(x.value)<>'number' or x.value::text!~'^[0-9]{1,12}$')
        then return '{"result":"invalid"}';end if;
      update sw_internal.coop_seats g set serial=(part->>'seq')::bigint,receipt=part,opened=not coalesce((part->>'end')::boolean,false)
        where g.room=seat.room and g.host=me and g.member<>me and g.opened and g.ticket=(part->>'ticket')::uuid
        and g.avatar=(part->>'avatar')::bigint and g.serial<(part->>'seq')::bigint
        and not exists(select from jsonb_each_text(g.receipt->'goods') old
          where coalesce((part->'goods'->>old.key)::bigint,-1)<old.value::bigint) and g.seen>stamp-interval '60 seconds'
        and exists(select from sw_internal.friend_pairs where id=g.pair and accepted);
    end loop;
  end if;
  update sw_internal.coop_seats set seen=case when live then stamp else seen end,tab=page_key,opened=live and action<>'leave'
    where member=me and ticket=seat.ticket and (action='resume' or tab=page_key) and opened returning * into seat;
  if not found then
    select * into seat from sw_internal.coop_seats where member=me and ticket::text=args->>'ticket';
    live:=false;
  end if;
  if not live or action='leave' then return jsonb_build_object('result','closed','receipt',seat.receipt);end if;
  if seat.host=me then
    select coalesce(jsonb_agg(jsonb_build_object('ticket',g.ticket,'id',g.member,'name',p.nickname,'seq',g.serial,
      'init',case when not coalesce(args->'known','[]') ? g.ticket::text then jsonb_build_object(
        'hero',(p.payload::jsonb#>'{state,hero}')-array['story','lessons','parcels','journal','mail'],
        'receipt',g.receipt) end)),'[]') into roster
      from sw_internal.coop_seats g join sw_internal.friend_pairs f on f.id=g.pair and f.accepted
      join sw_internal.port_members m on m.num=g.member join sw_internal.players p on p.uid=m.uid and p.enabled
      where g.room=seat.room and g.host=me and g.member<>me and g.opened and g.seen>stamp-interval '60 seconds'
        and (p.payload::jsonb#>>'{state,hero,id}')::bigint=g.avatar;
  end if;
  return jsonb_build_object('result','ok','me',me,'name',who,'host',seat.host,'ticket',seat.ticket,'roster',roster,'receipt',seat.receipt,
    'delay',case when me=seat.host then 0 else greatest(0,extract(epoch from (stamp-owner_seat.seen))) end);
exception when invalid_text_representation or numeric_value_out_of_range or invalid_parameter_value then return '{"result":"invalid"}';
end $$;
revoke all on function sw_internal.coop_request(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function sw_internal.coop_request(text,jsonb) to authenticated;
create function public.sw_coop(action text,args jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select sw_internal.coop_request(action,args)
$$;
revoke all on function public.sw_coop(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.sw_coop(text,jsonb) to authenticated;
