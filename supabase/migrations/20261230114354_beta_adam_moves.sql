-- 全員使用同一個追擊位置、選招血量、起手時間與瞄準點。前搖時間對應 adam-data.js。
create function sw_internal.adam_advance(w sw_internal.adam_world, ms bigint, target int, rate int)
returns sw_internal.adam_world language plpgsql immutable security invoker set search_path='' as $$
declare
  elapsed int:=least(900,greatest(0,ms-w.stamp))*rate/100;
  phase int:=4-least(4,(w.hp-1)/60000000);
  deck int[];
  wind int;
  dist double precision;
begin
  if target is null or w.hp=0 then return w; end if;
  if not w.active then
    if target<820 and w.hp=300000000 then return w; end if;
    elapsed:=0;w.active:=true;
  end if;
  w.combat:=w.combat+elapsed;w.stamp:=ms;
  if phase<>w.stage then w.stage:=phase;w.turn:=0;end if;
  if w.move is null or w.combat>=(w.move->>5)::bigint then
    if w.move is not null and (w.move->>6)::boolean then
      w.x:=(w.move->>4)::int;w.move:=jsonb_set(w.move,'{6}','false');
    end if;
    dist:=least(greatest(0,abs(target-w.x)-65),elapsed*.110*case when w.hp<=30000000 then 1.6 else 1 end);
    w.x:=least(1455,greatest(427,w.x+sign(target-w.x)*dist));
  end if;
  if w.combat>=w.due then
    deck:=case phase when 0 then array[1180,1260,1550] when 1 then array[1400,1500,1280,1260]
      when 2 then array[1700,1460,1680,1500] when 3 then array[1800,1720,1500,1700]
      else array[2600,1650,1800,1720,1700,1680] end;
    wind:=deck[1+w.turn%cardinality(deck)];
    if w.hp<=30000000 then wind:=round(wind*.74);end if;
    w.move:=jsonb_build_array(w.combat,w.hp,w.turn,w.x,least(1485,greatest(397,target)),w.combat+wind,wind=1260);
    w.turn:=w.turn+1;w.due:=w.combat+wind+case when w.hp<=30000000 then 450 else 1050 end;
  end if;
  return w;
end $$;
revoke all on function sw_internal.adam_advance(sw_internal.adam_world,bigint,int,int) from public,anon,authenticated,service_role;
