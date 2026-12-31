-- 只有伺服器可發行密封貨箱與商票。一般存檔的散裝材料不可倒灌市場。
create table sw_internal.expedition_depots(
 uid uuid primary key references sw_internal.players(uid) on delete cascade,
 station bigint generated always as identity unique,
 stamp bigint not null default 0,
 coins bigint not null default 20 check(coins>=0),
 stock int[] not null default '{0,0,0}' check(0<=all(stock)),
 ready timestamptz not null default now(),
 tour jsonb, published timestamptz
);
create table sw_internal.expedition_orders(
 id bigint generated always as identity primary key,
 owner uuid not null references sw_internal.expedition_depots(uid) on delete cascade,
 buying boolean not null, kind int not null check(kind between 1 and 3),
 qty int not null check(qty between 1 and 50),
 price int not null check(price between 1 and 999)
);
create index expedition_owner on sw_internal.expedition_orders(owner);
alter table sw_internal.expedition_depots enable row level security;
alter table sw_internal.expedition_orders enable row level security;
revoke all on sw_internal.expedition_depots,sw_internal.expedition_orders from public,anon,authenticated,service_role;

create function sw_internal.expedition_request(action text,args jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); gate jsonb; p sw_internal.players%rowtype; d sw_internal.expedition_depots%rowtype;
 offer sw_internal.expedition_orders%rowtype; doc jsonb; st jsonb; snap jsonb; value jsonb;
 k int; amount int; cost int; mult int; expected bigint; sale boolean; cursor_id bigint;
begin
 if actor is null or action is null or action not in ('board','sell','buy','take','cancel','produce','cash','open','publish','hide','visit')
    or jsonb_typeof(args) is distinct from 'object' or octet_length((args-'data')::text)>4096 then return '{"result":"invalid"}';end if;
 gate:=sw_internal.monitored_request('status','{}');
 if gate->>'result' is distinct from 'ok' then return gate;end if;
 if not exists(select from sw_internal.presence where uid=actor and page_id::text=args->>'pageId'
    and session_id::text=auth.jwt()->>'session_id' and seen_at>'-infinity') then return '{"result":"denied"}';end if;
 select * into strict p from sw_internal.players where uid=actor and enabled for update;
 doc:=p.payload::jsonb;st:=doc->'state';
 if doc->>'version' is distinct from '25' or st#>>'{hero,career,stage}' is distinct from 'play'
   or coalesce((st#>>'{itinerary,top}')::bigint,(st#>>'{floor,n}')::bigint,0)<11
   or st->'dead' is distinct from 'false'::jsonb or coalesce((st->>'travel')::numeric,0)>0 then return '{"result":"busy"}';end if;
 insert into sw_internal.expedition_depots(uid) values(actor) on conflict do nothing;
 if action='visit' then
   select t.tour into snap from sw_internal.expedition_depots t join sw_internal.players u using(uid)
     where t.station=(args->>'id')::bigint and u.enabled;
   if snap is null then return '{"result":"missing"}';end if;
   return jsonb_build_object('result','ok','tour',snap);
 end if;
 if action='board' then
   select * into d from sw_internal.expedition_depots where uid=actor;
   cursor_id:=coalesce((args->>'before')::bigint,9223372036854775807);
   return jsonb_build_object('result','ok','stamp',d.stamp,'coins',d.coins,'stock',d.stock,'station',d.station,
     'wait',greatest(0,ceil(extract(epoch from d.ready-now()))),'shared',d.tour is not null,
     'orders',coalesce((select jsonb_agg(to_jsonb(x) order by id desc) from (
       select o.id,t.station,o.buying,o.kind-1 kind,o.qty,o.price,o.owner=actor mine
       from sw_internal.expedition_orders o join sw_internal.expedition_depots t on t.uid=o.owner
       join sw_internal.players u on u.uid=o.owner and u.enabled
       where (o.owner=actor and (args->>'mine')='yes' or coalesce(args->>'mine','')<>'yes') and o.id<cursor_id
       order by o.id desc limit 21) x),'[]'),
     'visits',coalesce((select jsonb_agg(x.station order by x.published desc) from (
       select t.station,t.published from sw_internal.expedition_depots t join sw_internal.players u using(uid)
       where t.tour is not null and u.enabled order by t.published desc limit 30) x),'[]'));
 end if;
 -- 先鎖定唯一掛單，再依固定順序鎖住雙方帳本。成交通知遺失時用新序號重讀。
 if action in ('take','cancel') then
   select * into offer from sw_internal.expedition_orders where id=(args->>'id')::bigint for update;
   if not found or (offer.owner=actor)<>(action='cancel') or not exists(
     select from sw_internal.players where uid=offer.owner and enabled) then return '{"result":"missing"}';end if;
   perform 1 from sw_internal.expedition_depots where uid in (actor,offer.owner) order by uid for update;
 end if;
 select * into strict d from sw_internal.expedition_depots where uid=actor for update;
 if d.stamp::text is distinct from args->>'stamp' then return '{"result":"changed"}';end if;
 if action in ('publish','open','produce') and p.revision::text is distinct from args->>'revision' then return '{"result":"conflict"}';end if;
 if action='publish' then
   -- 僅允許樓板與家具種類、相對位置。不散發角色、身分或完整進度。
   select jsonb_build_object('tier',(st#>>'{elevator,tier}')::int,
     'decks',coalesce((select jsonb_agg((j#>>'{}')::int order by i) from jsonb_array_elements(st#>'{elevator,decks}') with ordinality a(j,i)),'[]'),
     'items',coalesce((select jsonb_agg(jsonb_build_object('type',j->>'type','x',(j->>'x')::numeric,'rise',coalesce((j->>'rise')::numeric,0)))
       from jsonb_array_elements(st#>'{elevator,items}') a(j) where j->>'type' ~ '^[a-zA-Z][a-zA-Z0-9]{0,30}$'),'[]')) into snap;
   if octet_length(snap::text)>131072 then return '{"result":"full"}';end if;
   update sw_internal.expedition_depots set tour=snap,published=now() where uid=actor;
 elsif action='hide' then
   update sw_internal.expedition_depots set tour=null,published=null where uid=actor;
 elsif action in ('take','cancel') then
   k:=offer.kind;mult:=case when offer.buying then -1 else 1 end;
   cost:=offer.qty*offer.price;
   if action='cancel' then
     if offer.buying then d.coins:=d.coins+cost;else d.stock[k]:=d.stock[k]+offer.qty;end if;
   else
     if offer.buying then
       if d.stock[k]<offer.qty then return '{"result":"short"}';end if;
       update sw_internal.expedition_depots set stock[k]=stock[k]+offer.qty,stamp=stamp+1 where uid=offer.owner;
     else
       if d.coins<cost then return '{"result":"short"}';end if;
       update sw_internal.expedition_depots set coins=coins+cost,stamp=stamp+1 where uid=offer.owner;
     end if;
     d.coins:=d.coins-mult*cost;d.stock[k]:=d.stock[k]+mult*offer.qty;
   end if;
   delete from sw_internal.expedition_orders where id=offer.id;
 else
   k:=(args->>'kind')::int+1;
   if k is null or k not between 1 and 3 then return '{"result":"invalid"}';end if;
   if action='produce' then
     if d.ready>now() then return '{"result":"waiting"}';end if;
     if not exists(select from jsonb_array_elements(st#>'{home,frontier,staff}') v
       where v->>'kind'=(k-1)::text and (v->>'deck')::int between 0 and jsonb_array_length(st#>'{elevator,decks}'))
       then return '{"result":"crew"}';end if;
     d.stock[k]:=d.stock[k]+3;d.ready:=now()+interval '15 minutes';
   elsif action='cash' then
     if d.stock[k]<1 then return '{"result":"short"}';end if;
     d.stock[k]:=d.stock[k]-1;d.coins:=d.coins+3;
   elsif action='open' then
     if d.stock[k]<1 then return '{"result":"short"}';end if;
     expected:=(st#>>array['home','frontier','goods',(k-1)::text])::bigint+3;
     if expected is null or expected>9007199254740991 or args->>'operation' is null or args->>'data' is null or octet_length(args->>'data')>2097152
       or (args->>'data')::jsonb is distinct from jsonb_set(doc,array['state','home','frontier','goods',(k-1)::text],to_jsonb(expected),false)
       then return '{"result":"invalid"}';end if;
     value:=sw_internal.mail_request('save',jsonb_build_object('uid',actor,'revision',p.revision,'operation',args->>'operation','data',args->>'data'));
     if value->>'result' is distinct from 'ok' then return value;end if;
     d.stock[k]:=d.stock[k]-1;
   else
     sale:=action='sell';amount:=(args->>'qty')::int;cost:=(args->>'price')::int;
     if amount is null or cost is null or amount not between 1 and 50 or cost not between 1 and 999 then return '{"result":"invalid"}';end if;
     if (select count(*) from sw_internal.expedition_orders where owner=actor)>=8 then return '{"result":"full"}';end if;
     if sale then
       if d.stock[k]<amount then return '{"result":"short"}';end if;
       d.stock[k]:=d.stock[k]-amount;
     else
       if d.coins<cost*amount then return '{"result":"short"}';end if;
       d.coins:=d.coins-cost*amount;
     end if;
     insert into sw_internal.expedition_orders(owner,buying,kind,qty,price) values(actor,not sale,k,amount,cost);
   end if;
 end if;
 update sw_internal.expedition_depots set stock=d.stock,coins=d.coins,ready=d.ready,stamp=d.stamp+1 where uid=actor;
 return coalesce(value,'{"result":"ok"}'::jsonb);
exception when invalid_text_representation or numeric_value_out_of_range or invalid_parameter_value or no_data_found then
 return '{"result":"invalid"}';
end $$;
revoke all on function sw_internal.expedition_request(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function sw_internal.expedition_request(text,jsonb) to authenticated;
create function public.sw_exchange(action text,args jsonb) returns jsonb language sql security invoker set search_path='' as $$
 select sw_internal.expedition_request(action,args)
$$;
revoke all on function public.sw_exchange(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.sw_exchange(text,jsonb) to authenticated;
