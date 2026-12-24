import { BASE, drop } from './data.js';
import { area } from './regions.js';
import { edges, obstacles, bound } from './physics.js';
import { gearBonus } from './equipment.js';
import { fashionStat, suitArts } from './fashion-power.js';
import { immobile } from './health.js';
import { isGearDrop } from './gear-loot.js';
import { raidItems } from './raid-gear.js';

// 暫定試玩時間。以遊戲步進計算，暫停和讀檔不會讓半空的裝備先被撿走。
export const tossDuration=.55;
export const groundGear=id=>isGearDrop(id) || Object.hasOwn(raidItems,id);
export function tossGear(s,from,id) {
  let [lo,hi]=edges(s);
  lo+=22;hi-=10;
  // 與零件錯開，保留擊倒地點所在的那一側。牆頂的敵人掉在牆上。
  let y=BASE;
  for(const wall of obstacles(s)) {
    const left=wall.x-wall.w/2,right=wall.x+wall.w/2;
    if(from<left) hi=Math.min(hi,left-9);
    else if(from>right) lo=Math.max(lo,right+9);
    else {lo=left;hi=right;y=BASE-wall.h;break;}
  }
  const dir=from>=s.hero.x?1:-1;
  const dx=s.duel?.raid?42:27;
  let x=bound(from+dir*dx,lo,hi);
  // 任務短劍與隨機裝備可能由同一隻怪物掉落，優先分到兩側。
  if(area(s.floor).loot.some(o=>groundGear(o.type) && Math.abs(x-o.x)<24)) {
    const other=bound(from-dir*dx,lo,hi);
    if(Math.abs(x-other)>=24) x=other;
  }
  return {...drop(x,y,id),toss:{from,left:tossDuration}};
}
export function validToss(o) {
  const t=o.toss;
  return t===undefined || (isGearDrop(o.type) && Number.isFinite(t?.from) &&
    Number.isFinite(t.left) && t.left>0 && t.left<=tossDuration);
}
export function advanceDrops(loot,dt) {
  for(const o of loot) if(o.toss && (o.toss.left-=dt)<=0) delete o.toss;
}
// 拾取按鈕與鍵盤共用判定，技能和物資也沿用同一套遮擋規則。
export function lootReach(s,art) {
  const p=s.hero,pull=art==='pull' || art==='cyclone';
  const extra=fashionStat(p,'reach')+gearBonus(p,'reach');
  const reach=pull?(art==='pull'?230:suitArts.cyclone.range):(p.career.branch===1?70:20)+extra;
  // 連續走動時留一點煞停空間。裝備暫用較寬的水平範圍，其他物資和技能沿用原距離。
  const gearReach=pull?reach:Math.max(reach,48+extra);
  const height=pull?180:(p.career.branch===1?60:30)+extra;
  const walls=obstacles(s);
  return o=>!o.toss && Math.abs(o.x-p.x)<=(groundGear(o.type)?gearReach:reach) && Math.abs(o.y-p.y)<=height &&
    !walls.some(w=>(o.x-w.x)*(p.x-w.x)<0 && (pull || p.y>BASE-w.h));
}
export function nearbyGear(s,canReach) {
  const p=s.hero;
  if(s.dead || s.travel || p.guild || immobile(p)) return null;
  let target=null,best=Infinity;
  for(const o of area(s.floor).loot) {
    if(!groundGear(o.type) || o.toss) continue;
    canReach??=lootReach(s);
    const dist=(o.x-p.x)**2+(o.y-p.y)**2;
    if(dist<best && canReach(o)) {target=o;best=dist;}
  }
  return target;
}
