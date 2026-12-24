import { BASE, GATE, GOODS } from './data.js';
import { walkDistance } from './street-distance.js';
import { inCabin } from './survival.js';
import { canDoor, placement } from './game.js';
import { sealed, inside } from './physics.js';
import { portal, passageClosed } from './expedition.js';
import { area } from './regions.js';
import { fieldUrgent } from './field-coach.js';
import { guildTarget } from './guild.js';
import { shopAtHero } from './haven.js';

// E、觸控互動鍵與頭頂文字共用排序。站點和出入口有專用操作時，任務保留可點擊圖標。
export function questInteraction(s,q,host,site=portal(s)) {
  if(!q?.close && !host?.close) return null;
  if(s.dead || s.travel || s.duel || fieldUrgent(s) || s.hero.carry || !s.hero.grounded) return null;
  if(q?.n===1 && q.close) return q;
  // 新支線與街上任務同時可互動時，先取任務物。取得後可直接進支線。
  if(q?.close && q.phase==='take' && site?.type==='enter' && site.to===s.floor.exploration?.room) return q;
  if(site || canDoor(s) || guildTarget(s) || shopAtHero(s)) return null;
  if(q?.close) return q;
  return host?.close && !host.radio?host:null;
}
export function pathWall(s,x) {
  const from=s.hero.x;
  let wall=null;
  for(const b of area(s.floor).blocks) {
    if(b.hp>0 && (b.x-from)*(b.x-x)<0 && (!wall || Math.abs(from-b.x)<Math.abs(from-wall.x))) wall=b;
  }
  return wall;
}
export function travelButton(s,q) {
  if(!q) return '';
  if(q.close || q.control==='pickup') return q.label;
  if(q.phase==='work') return '';
  if(q.phase==='gate' || q.phase==='letter' && !s.floor.open) return canDoor(s)?'開門':'走到電梯門';
  if(q.phase==='enter' || q.phase==='exit') {
    const site=portal(s);
    if(site?.type===q.phase && !passageClosed(s.floor,site)) return q.phase==='exit'?'回主街':'進入診所';
  }
  if(q.phase==='letter' && (guildTarget(s)?.enter || s.hero.guild && shopAtHero(s))) return s.hero.guild?'與星野交談':'進入公會塔';
  if(q.phase==='back' && inCabin(s) || q.phase==='skill' && !inside(s.hero)) return '';
  if(q.phase==='wall' && Math.abs(q.x-s.hero.x)<52 || q.phase==='hunt' && Math.abs(q.x-s.hero.x)<65) return '';
  return q.phase==='back'?'帶我回電梯':'走向'+q.destination;
}
export function travelAtDoor(s,q) {
  if(q.phase==='gate' || q.phase==='letter' && !s.floor.open) return !s.floor.open && canDoor(s);
  if(q.phase==='letter') return !!(guildTarget(s)?.enter || s.hero.guild && shopAtHero(s));
  if(q.phase!=='enter' && q.phase!=='exit') return false;
  const site=portal(s);
  return site?.type===q.phase && site.x===q.x && !passageClosed(s.floor,site);
}
export function beginWalk(s,q) {
  return {n:q.n,phase:q.phase,id:q.id,room:s.floor.room,floor:s.floor.n,hp:s.hero.hp,
    host:q.phase==='chat' || q.phase==='after',x:s.hero.x,y:s.hero.y,stuck:0};
}

// 只產生方向輸入。戰鬥、過門、拆障與放置仍由玩家操作，停下時說明原因。
export function advanceWalk(s,route,q,raw,dt) {
  const {hero:p,floor:f}=s,stop=note=>({stop:true,note});
  if(Object.values(raw).some(Boolean)) return stop('');
  if(!q || route.n!==q.n || route.phase!==q.phase || route.id!==q.id || route.room!==f.room ||
     route.floor!==f.n || s.dead || s.travel || fieldUrgent(s)) return stop(q?.phase==='wall'?q.text:'');
  if(q.close) return {stop:true,meet:true};
  if(p.carry) return stop('先把手中的物品放下');
  if(p.hp<route.hp) return stop('受到攻擊，已停下。按 J 反擊或 Q 補血');
  if(travelAtDoor(s,q)) return stop(q.label);
  const delta=q.x-p.x,d=Math.abs(delta);
  if(p.y<BASE-12) {
    if(p.grounded && area(f).blocks.some(b=>b.hp && Math.abs(p.x-b.x)<b.w/2+9)) return stop('先走下路障，再繼續帶路');
    raw.down=true;
  } else {
    if(q.phase==='back' && inCabin(s) || q.phase==='skill' && d<20 ||
       q.phase==='hunt' && d<=56 || q.phase==='wall' && d<=42) return stop(q.label);
    if(f.room<0 && sealed(s) && (p.x-GATE)*(q.x-GATE)<0) {
      if(!f.open && canDoor(s)) return stop('先按 E 開門');
      if(f.open) return {};
    }
    const wall=pathWall(s,q.x);
    if(wall && Math.abs(wall.x-p.x)<=48) return stop('前方有路障，按住 J 拆除後再走');
    if(q.n!==1 && area(f).enemies.some(m=>m.hp>0 && !m.practice && (m.x-p.x)*delta>0 &&
        Math.abs(m.x-p.x)<=65 && Math.abs(m.x-p.x)<d && (!sealed(s) || inside(m)===inside(p))))
      return stop('怪物擋路，先按 J 或技能清路');
    if(d<4 && p.grounded) return stop(q.label || '已抵達');
    if(d>=4) raw.axis=Math.sign(delta);
  }
  if(Math.abs(p.x-route.x)+Math.abs(p.y-route.y)<.5) route.stuck+=dt;
  else {route.stuck=0;route.x=p.x;route.y=p.y;}
  if(route.stuck>.65) return stop('前方受阻，先清路或按 S 回到底層');
  return {};
}

// 只測試已有家具的邊界及角色腳下，不隨無限擴建的長度逐格搜尋。
export function placeHint(s) {
  const p=s.hero;
  if(!p.carry) return '按 N 安置已收納的工作台，或在工坊重新製作';
  if(!p.grounded) return '落地後再安置';
  if(placement(s)) return '這裡放得下，按 F 放下家具';
  if(p.y<BASE-1) return '按住 S 或 ▼ 回到底層找空位';
  const edges=[GATE-13,...s.elevator.items.flatMap(o=>{
    const gap=(GOODS[o.type].w+GOODS[p.carry.type].w)/2+2;
    return [Math.floor(o.x-gap),Math.ceil(o.x+gap)];
  })].sort((a,b)=>Math.abs(p.x-a)-Math.abs(p.x-b));
  for(const x of edges) {
    if(x>GATE-12) continue;
    const item=placement({...s,hero:{...p,x}});
    if(item) return (item.x>p.x?'往右 → ':'← 往左 ')+walkDistance(p.x,item.x)+' 找空位，按 F 放下';
  }
  return '底層沒有空位。按 B 收納，按 N 重排家具';
}
