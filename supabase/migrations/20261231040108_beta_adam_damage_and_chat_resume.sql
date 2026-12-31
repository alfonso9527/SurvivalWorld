-- 領獎可能跨輪，擊殺當下就把個人有效傷害保存在該輪獎勵內。保留歷史領獎收據。
alter table sw_internal.adam_prizes add column damage bigint check(damage>0);
update sw_internal.adam_prizes p set damage=s.damage from sw_internal.adam_scores s
  where not p.claimed and s.uid=p.uid and s.hero=p.hero and s.cycle=p.cycle;

-- 呼叫端已取得唯一戰況列鎖。有效傷害只寫入目前輪次，多餘傷害不計。
create or replace function sw_internal.adam_battle(w sw_internal.adam_world,m sw_internal.adam_players,
  clock_ms bigint,dmg bigint,core boolean)
returns sw_internal.adam_world language plpgsql security invoker set search_path='' as $$
declare
  aim int;
  rate int:=100;
  dirty boolean:=false;
begin
  if w.revive>0 and clock_ms>=w.revive then
    w.cycle:=w.cycle+1;w.hp:=300000000;w.last_ms:=0;w.revive:=0;w.killer:=null;
    w.x:=1030;w.stamp:=0;w.combat:=0;w.due:=2300;w.turn:=0;w.stage:=0;w.move:=null;w.active:=false;
    dirty:=true;dmg:=0;
  end if;
  if w.hp>0 then
    if w.hp<300000000 and clock_ms>w.last_ms+60000 then
      w.hp:=least(300000000,w.hp+5*(clock_ms-w.last_ms-60000));w.last_ms:=clock_ms-60000;dirty:=true;
    end if;
    if dmg>0 then
      dmg:=least(w.hp,dmg);w.hp:=w.hp-dmg;w.last_ms:=clock_ms;dirty:=true;
      insert into sw_internal.adam_scores as sc(num,uid,hero,damage,cycle) values(m.num,m.uid,m.hero,dmg,w.cycle)
        on conflict(num) do update set damage=case when sc.hero=m.hero and sc.cycle=w.cycle then sc.damage else 0 end+dmg,hero=m.hero,cycle=w.cycle;
      if w.hp=0 then
        w.revive:=clock_ms+600000;w.killer:=m.num;w.first_num:=coalesce(w.first_num,m.num);w.active:=false;
        insert into sw_internal.adam_prizes(uid,cycle,hero,place,won,damage)
          select uid,w.cycle,hero,row_number() over(order by damage desc,num),num=m.num,sc.damage from sw_internal.adam_scores sc where sc.cycle=w.cycle
          on conflict do nothing;
      end if;
    end if;
    if core and w.hp>0 then
      select (a.pose->>0)::int,min(case when a.seen>clock_ms-850 then a.speed else 100 end) over()
        into aim,rate from sw_internal.adam_players a join sw_internal.presence p on p.uid=a.uid and p.page_id=a.page
        where a.seen>clock_ms-3500 and p.seen_at>'-infinity'
        order by a.attacking desc,((a.pose->>0)::int>=820) desc,abs((a.pose->>0)::int-w.x),a.num limit 1;
      if aim is not null and (w.active or aim>=820 or w.hp<300000000) then
        w:=sw_internal.adam_advance(w,clock_ms,aim,rate);dirty:=true;
        if rate>0 then w.last_ms:=clock_ms;end if;
      end if;
    end if;
  end if;
  if dirty then
    update sw_internal.adam_world set cycle=w.cycle,hp=w.hp,last_ms=w.last_ms,revive=w.revive,
      first_num=w.first_num,killer=w.killer,x=w.x,stamp=w.stamp,combat=w.combat,due=w.due,
      turn=w.turn,stage=w.stage,move=w.move,active=w.active where singleton;
  end if;
  return w;
end $$;
revoke all on function sw_internal.adam_battle(sw_internal.adam_world,sw_internal.adam_players,bigint,bigint,boolean)
  from public,anon,authenticated,service_role;

-- 讀到同一個角色的雲端收據才核銷。死亡後不把獎勵轉給下一位角色。
create or replace function sw_internal.adam_prize(owner_id uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
  d jsonb;
  prize jsonb;
begin
  if not exists(select from sw_internal.adam_prizes where uid=owner_id and not claimed) then return null;end if;
  select p.payload::jsonb->'state' into d from sw_internal.players p where p.uid=owner_id;
  update sw_internal.adam_prizes set claimed=true where uid=owner_id and not claimed and
    (cycle::text=d#>>'{elevator,adamReceipt}' or hero::text<>d#>>'{hero,id}' or d->>'dead'='true');
  select jsonb_build_array(cycle,hero,place,won,damage) into prize from sw_internal.adam_prizes
    where uid=owner_id and not claimed order by cycle limit 1;
  return prize;
end $$;
revoke all on function sw_internal.adam_prize(uuid) from public,anon,authenticated,service_role;

-- 保留登入、頻率限制、房間權限與訊息去重檢查。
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
      -- 同一分頁與同一次造訪在網路中斷後可補收。真正離場或換人仍從最新訊息開始。
      if member.page=page_id_arg and member.visit=token and member.seen>'-infinity'
          and (member.pose is null)=(pos is null) and args->>'since'~'^[0-9]{1,16}$' then
        latest:=least(latest,greatest(member.first_line,(args->>'since')::bigint));
      end if;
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
