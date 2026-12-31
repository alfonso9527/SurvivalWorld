-- 只調整多人亞當的選敵。既有戰況、傷害、獎勵與重生時間沿用。
create or replace function sw_internal.adam_battle(w sw_internal.adam_world,m sw_internal.adam_players,
  clock_ms bigint,dmg bigint,core boolean)
returns sw_internal.adam_world language plpgsql security invoker set search_path='' as $$
declare
  aim int;
  targets int[];
  before_due bigint;
  slot int;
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
      -- 只排目前核心內、同一輪且同一角色的有效傷害。零傷害時先找已越過警戒線的近身玩家。
      select array_agg((a.pose->>0)::int order by sc.damage desc nulls last,sc.num,
               ((a.pose->>0)::int>=820) desc,abs((a.pose->>0)::int-w.x),a.num),
             min(case when a.seen>clock_ms-850 then a.speed else 100 end)
        into targets,rate from sw_internal.adam_players a
        join sw_internal.presence p on p.uid=a.uid and p.page_id=a.page
        left join sw_internal.adam_scores sc on sc.num=a.num and sc.uid=a.uid
          and sc.hero=a.hero and sc.cycle=w.cycle
        where a.seen>clock_ms-3500 and p.seen_at>'-infinity';
      aim:=targets[1];
      if aim is not null and (w.active or aim>=820 or w.hp<300000000) then
        before_due:=w.due;
        w:=sw_internal.adam_advance(w,clock_ms,aim,rate);dirty:=true;
        -- 只有新起招才決定落點。沿用原追擊與招式時序，全服共用這次點名。
        if w.due<>before_due and cardinality(targets)>1 then
          slot:=(w.turn-1) % case w.stage when 0 then 3 when 4 then 6 else 4 end;
          if (w.stage=1 and slot=2) or (w.stage=2 and slot=2) or (w.stage=4 and slot=5) then
            -- 寄生孢子、感染爆裂避開首位，從其餘在場旅人中抽一人。
            aim:=targets[2+floor(random()*(cardinality(targets)-1))::int];
          elsif (w.stage=0 and slot=2) or (w.stage=3 and slot=1) or (w.stage=4 and slot=3) then
            -- 脊刺穿心、巨臂處決依起手時的實際距離，等距時先取仇恨高者。
            select pos into aim from unnest(targets) with ordinality as t(pos,idx)
              order by abs(pos-w.x) desc,idx limit 1;
          end if;
          w.move:=jsonb_set(w.move,'{4}',to_jsonb(least(1485,greatest(397,aim))));
        end if;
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
