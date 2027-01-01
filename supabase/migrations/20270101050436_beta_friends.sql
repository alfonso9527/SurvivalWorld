-- 沿用星港的公開旅人編號，好友關係與訊息不跟著角色死亡清除。
create table sw_internal.friend_cards(
  member bigint primary key references sw_internal.port_members(num) on delete cascade,
  welcome boolean not null default true,
  page uuid, seen timestamptz, target bigint, pose jsonb, outfit jsonb, requested timestamptz
);
create index friend_visitors on sw_internal.friend_cards(target,seen);
create table sw_internal.friend_pairs(
  id bigint generated always as identity primary key,
  lo bigint not null references sw_internal.port_members(num) on delete cascade,
  hi bigint not null references sw_internal.port_members(num) on delete cascade,
  sender bigint not null, accepted boolean not null default false,
  lo_read bigint not null default 0,hi_read bigint not null default 0,
  check(lo<hi and sender in (lo,hi)),unique(lo,hi)
);
create index friend_hi on sw_internal.friend_pairs(hi);
create table sw_internal.friend_messages(
  seq bigint generated always as identity primary key,
  pair_id bigint not null references sw_internal.friend_pairs(id) on delete cascade,
  author bigint not null, nonce uuid not null, body text not null check(char_length(body) between 1 and 160),
  sent timestamptz not null default clock_timestamp(), unique(pair_id,author,nonce)
);
create index friend_recent on sw_internal.friend_messages(pair_id,seq desc);
alter table sw_internal.friend_cards enable row level security;
alter table sw_internal.friend_pairs enable row level security;
alter table sw_internal.friend_messages enable row level security;
revoke all on sw_internal.friend_cards,sw_internal.friend_pairs,sw_internal.friend_messages from public,anon,authenticated,service_role;

-- 有效登入、分頁、交友關係由伺服器判斷，瀏覽器只能提供要找的公開編號。
create function sw_internal.friend_request(action text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  actor uuid:=auth.uid(); tab uuid; me bigint; peer bigint; nick text; self_name text;
  link sw_internal.friend_pairs%rowtype; card sw_internal.friend_cards%rowtype;
  roster jsonb; visitors jsonb; lines jsonb; room jsonb; st jsonb; host jsonb;
  pos jsonb:=nullif(args->'pose','null'::jsonb); msg text; token uuid; last_seq bigint;
  stamp timestamptz:=clock_timestamp(); opened boolean;
begin
  if actor is null or action is null or action not in ('list','request','accept','remove','thread','send','visit','pulse','welcome')
      or jsonb_typeof(args) is distinct from 'object' or octet_length(args::text)>1600 then return '{"result":"invalid"}';end if;
  tab:=(args->>'pageId')::uuid;
  select p.nickname into self_name from sw_internal.players p join sw_internal.logins l on l.uid=p.uid
    join auth.sessions s on s.user_id=p.uid and s.id=l.current_id
    join sw_internal.presence a on a.uid=p.uid and a.session_id=l.current_id
    where p.uid=actor and p.enabled and l.current_id::text=auth.jwt()->>'session_id' and a.page_id=tab and a.seen_at>'-infinity'
    for share of p,l,a;
  if not found then return '{"result":"denied"}';end if;
  select num into me from sw_internal.port_members where uid=actor;
  if me is null then
    insert into sw_internal.port_members(uid,page,visit,seen,joined,job,rank,style,first_line)
      values(actor,tab,gen_random_uuid(),'-infinity','-infinity',0,1,'[]',0) on conflict(uid) do nothing;
    select num into strict me from sw_internal.port_members where uid=actor;
  end if;
  insert into sw_internal.friend_cards(member) values(me) on conflict do nothing;
  if pos is not null and pos::text !~ '^\[-?[0-9]{1,9}, -?[0-9]{1,9}, -?1, [01], [01]\]$' then return '{"result":"invalid"}';end if;
  if action='welcome' then
    if jsonb_typeof(args->'allow') is distinct from 'boolean' then return '{"result":"invalid"}';end if;
    update sw_internal.friend_cards set welcome=(args->>'allow')::boolean where member=me;
    return '{"result":"ok"}';
  end if;
  if action='list' then
    update sw_internal.friend_cards set page=tab,seen=stamp,pose=pos,target=case when pos is not null then me end,
      outfit=case when outfit is null or page is distinct from tab then sw_internal.port_style(
        (select payload::jsonb#>'{state,hero}' from sw_internal.players where uid=actor)) else outfit end
      where member=me returning welcome into opened;
    select coalesce(jsonb_agg(jsonb_build_object('id',m.num,'name',p.nickname,'pair',f.id,
      'status',case when f.accepted then 'friend' when f.sender=me then 'sent' else 'incoming' end,
      'online',c.seen>stamp-interval '50 seconds' and a.page_id=c.page and a.seen_at>'-infinity',
      'open',f.accepted and c.welcome,
      'unread',(select count(*) from sw_internal.friend_messages d where d.pair_id=f.id and d.author<>me
        and d.seq>case when me=f.lo then f.lo_read else f.hi_read end)) order by f.id desc),'[]') into roster
      from sw_internal.friend_pairs f join sw_internal.port_members m on m.num=case when me=f.lo then f.hi else f.lo end
      join sw_internal.players p on p.uid=m.uid and p.enabled left join sw_internal.friend_cards c on c.member=m.num
      left join sw_internal.presence a on a.uid=p.uid where me in (f.lo,f.hi);
    if opened and pos is not null then
      select jsonb_agg(jsonb_build_array(c.member,p.nickname,c.pose,c.outfit)) into visitors from sw_internal.friend_cards c
        join sw_internal.port_members m on m.num=c.member join sw_internal.players p on p.uid=m.uid and p.enabled
        join sw_internal.presence a on a.uid=p.uid and a.page_id=c.page and a.seen_at>'-infinity'
        join sw_internal.friend_pairs f on f.lo=least(me,c.member) and f.hi=greatest(me,c.member) and f.accepted
        where c.target=me and c.member<>me and c.seen>stamp-interval '6 seconds' and c.pose is not null;
    end if;
    return jsonb_build_object('result','ok','me',me,'name',self_name,'allow',opened,'people',roster,'visitors',coalesce(visitors,'[]'));
  end if;
  peer:=(args->>'id')::bigint;
  select p.nickname into nick from sw_internal.players p join sw_internal.port_members m on m.uid=p.uid
    where m.num=peer and p.enabled and m.uid<>actor;
  if not found then return '{"result":"missing"}';end if;
  if action='request' then
    select * into card from sw_internal.friend_cards where member=me for update;
    if card.requested>stamp-interval '2 seconds' then return '{"result":"slow"}';end if;
    if (select count(*) from sw_internal.friend_pairs where me in (lo,hi))>=80
       or (select count(*) from sw_internal.friend_pairs where peer in (lo,hi))>=80 then return '{"result":"full"}';end if;
    insert into sw_internal.friend_pairs(lo,hi,sender) values(least(me,peer),greatest(me,peer),me) on conflict do nothing;
    if not found then return '{"result":"exists"}';end if;
    update sw_internal.friend_cards set requested=stamp where member=me;
    return jsonb_build_object('result','ok','name',nick);
  end if;
  select * into link from sw_internal.friend_pairs where lo=least(me,peer) and hi=greatest(me,peer) for update;
  if not found or link.id::text is distinct from args->>'pair' then return '{"result":"missing"}';end if;
  if action='remove' then
    delete from sw_internal.friend_pairs where id=link.id;
    return '{"result":"ok"}';
  elsif action='accept' and not link.accepted and link.sender<>me then
    update sw_internal.friend_pairs set accepted=true where id=link.id;
    return '{"result":"ok"}';
  end if;
  if not link.accepted then return '{"result":"denied"}';end if;
  if action in ('visit','pulse') then
    select * into card from sw_internal.friend_cards where member=peer;
    if not found or not card.welcome then return '{"result":"closed"}';end if;
    if action='visit' then
      select p.payload::jsonb->'state' into st from sw_internal.players p join sw_internal.port_members m on m.uid=p.uid where m.num=peer;
      if st#>'{elevator,tier}' is null then return '{"result":"busy"}';end if;
      -- 僅輸出樓板、家具種類和位置。私人艙只給座標，不提供住戶或背包、任務、存檔。
      with locked as (select j->>'key' as k from jsonb_array_elements(st#>'{home,lodging,rooms}') a(j)
                      where jsonb_array_length(j->'ids')>0 and j->>'key'~'^[0-9]{1,8}:[0-9]{1,8}$')
      select jsonb_build_object('tier',(st#>>'{elevator,tier}')::int,
        'decks',coalesce((select jsonb_agg((j#>>'{}')::int order by i) from jsonb_array_elements(st#>'{elevator,decks}') with ordinality a(j,i)),'[]'),
        'closed',coalesce((select jsonb_agg(k) from locked),'[]'),
        'items',coalesce((select jsonb_agg(jsonb_build_object('type',j->>'type','x',(j->>'x')::numeric,'rise',coalesce((j->>'rise')::numeric,0)))
          from jsonb_array_elements(st#>'{elevator,items}') a(j) where j->>'type'~'^[a-zA-Z][a-zA-Z0-9]{0,30}$'
          and not exists(select from locked where k=floor(coalesce((j->>'rise')::numeric,0)/170)::text||':'||greatest(0,floor((183-(j->>'x')::numeric)/170))::text)),'[]')) into room;
      if octet_length(room::text)>131072 then return '{"result":"full"}';end if;
    end if;
    update sw_internal.friend_cards set page=tab,seen=stamp,target=peer,pose=pos,
      outfit=case when action='visit' then sw_internal.port_style((select payload::jsonb#>'{state,hero}' from sw_internal.players where uid=actor)) else outfit end
      where member=me;
    if card.target=peer and card.pose is not null and card.seen>stamp-interval '24 seconds' then
      host:=jsonb_build_array(peer,nick,card.pose,card.outfit);
    end if;
    return jsonb_build_object('result','ok','room',room,'host',host);
  end if;
  if action not in ('thread','send') then return '{"result":"invalid"}';end if;
  -- 私聊保持在線。沒有新訊息時，省去重傳整段對話的流量。
  update sw_internal.friend_cards set seen=stamp where member=me and page=tab and (target is null or target=me)
    and seen<stamp-interval '15 seconds';
  if action='thread' and args->>'after'=(select max(seq)::text from sw_internal.friend_messages where pair_id=link.id) then
    return '{"result":"ok","unchanged":true}';
  end if;
  if action='send' then
    msg:=btrim(args->>'text');token:=(args->>'nonce')::uuid;
    if token is null or jsonb_typeof(args->'text') is distinct from 'string' or char_length(msg) not between 1 and 160 or msg~'[[:cntrl:]]'
       then return '{"result":"invalid"}';end if;
    if not exists(select from sw_internal.friend_messages where pair_id=link.id and author=me and nonce=token) then
      if exists(select from sw_internal.friend_messages where pair_id=link.id and author=me and sent>stamp-interval '0.5 seconds') then return '{"result":"slow"}';end if;
      insert into sw_internal.friend_messages(pair_id,author,nonce,body) values(link.id,me,token,msg);
      delete from sw_internal.friend_messages where pair_id=link.id and seq<=(select seq from sw_internal.friend_messages
        where pair_id=link.id order by seq desc offset 100 limit 1);
    end if;
  end if;
  select coalesce(jsonb_agg(jsonb_build_array(seq,author=me,body,sent) order by seq),'[]'),max(seq) into lines,last_seq
    from sw_internal.friend_messages where pair_id=link.id;
  if last_seq is not null and last_seq>(case when me=link.lo then link.lo_read else link.hi_read end) then
    update sw_internal.friend_pairs set lo_read=case when me=lo then last_seq else lo_read end,
      hi_read=case when me=hi then last_seq else hi_read end where id=link.id;
  end if;
  return jsonb_build_object('result','ok','lines',lines);
exception when invalid_text_representation or numeric_value_out_of_range or invalid_parameter_value then
  return '{"result":"invalid"}';
end $$;
revoke all on function sw_internal.friend_request(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function sw_internal.friend_request(text,jsonb) to authenticated;
create function public.sw_friends(action text,args jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select sw_internal.friend_request(action,args)
$$;
revoke all on function public.sw_friends(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.sw_friends(text,jsonb) to authenticated;
