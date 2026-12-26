import { works, installedUnit, worn, gridPower, applianceCost } from './grid.js';
import { GATE } from './data.js';
import { restGain } from './living-data.js';
import { lifeRules, ambientTemps, emptyUtilities, freshCondition } from './domestic-data.js';
import { needsActive } from './survival.js';

export function upgradeCondition(s) {
  if(s?.hero && s.hero.condition===undefined) s.hero.condition=freshCondition();
  if(s?.elevator && s.elevator.utilities===undefined) s.elevator.utilities=emptyUtilities();
}
export function validCondition(p,c,f) {
  const n=p.condition,u=c.utilities,r=lifeRules;
  const ok=(x,limit)=>Number.isInteger(x) && x>=0 && x<=limit;
  return !!n && ['body','clothes','stress','fatigue'].every(k=>ok(n[k],100)) &&
    typeof n.ill==='boolean' && Number.isFinite(n.seconds) && n.seconds>=0 && n.seconds<r.period &&
    !!u && ok(u.supply,r.buffer) && ok(u.battery,r.capacity) && ok(u.tank,r.tank) &&
    ['ventilated','movie','couched','outing','comfort'].every(k=>f[k]===undefined || typeof f[k]==='boolean');
}

export function advanceCondition(s,dt,emit) {
  if(!needsActive(s) || !Number.isFinite(dt) || dt<=0) return;
  const n=s.hero.condition,r=lifeRules;
  n.seconds+=dt;
  if(n.seconds+1e-9<r.period) return;
  const steps=Math.floor((n.seconds+1e-9)/r.period);
  n.seconds=Math.max(0,n.seconds-steps*r.period);
  s.floor.outing=true;
  // 全部數值達到邊界後停止迴圈。
  for(let i=0;i<steps;i++) {
    if(!n.body && !n.clothes && (n.ill || s.hero.blood) && n.stress===100 && n.fatigue===100) break;
    n.body=Math.max(0,n.body-r.dirt);
    n.clothes=Math.max(0,n.clothes-r.laundry);
    if(!s.hero.blood && !n.ill && Math.min(n.body,n.clothes)<=r.dirty) {
      n.ill=true;
      emit('note','衛生偏低，角色感冒了 · 回電梯清洗並使用醫藥櫃');
    }
    const tired=n.fatigue>=60;
    n.fatigue=Math.min(100,n.fatigue+r.fatigue*(n.ill?2:1));
    n.stress=Math.min(100,n.stress+r.stress*(tired?2:1));
    if(!tired && n.fatigue>=60) emit('note','疲勞使壓力累積加快 · 回艙按 T 查看電梯生活');
  }
}

export function cabinStatus(s) {
  const installed=new Set(s.elevator.items.filter(works).map(o=>o.type));
  const u=s.elevator.utilities;
  const supply=installed.has('generator')?u.supply:0;
  const battery=installed.has('battery')?u.battery:0;
  const tank=installed.has('cooler')?u.tank:0;
  const temp=s.floor.ventilated && installed.has('climate') && (gridPower(s.elevator) || !applianceCost(s.elevator,'climate'))?lifeRules.climate:
    ambientTemps[s.floor.world.id]??lifeRules.climate;
  return {installed,supply,battery,power:supply+battery,tank,temp};
}

// 由現場和生活頁共用。滿血時仍可睡眠，兩項皆滿不占用次數。
export function bedPlan(s) {
  const {hero:p,floor:f}=s;
  const hp=Math.min(restGain,p.max-p.hp),relief=Math.min(lifeRules.nap,p.condition.fatigue);
  const reason=!installedUnit(s.elevator,'bed')?'床鋪需維修':f.rested?'本層已睡過':f.open || f.aperture || !s.elevator.door?'請先修門並關妥':
    f.enemies.some(m=>m.x<GATE)?'先清除艙內威脅':!hp && !relief && !(p.health?.awake>=900)?'已充分休息':'';
  return {hp,relief,reason};
}
export function sleepInBed(s) {
  const {hp,relief,reason}=bedPlan(s);
  if(reason) return '';
  s.floor.rested=true;
  worn(installedUnit(s.elevator,'bed'));
  s.hero.health.awake=0;
  s.hero.hp+=hp;s.hero.condition.fatigue-=relief;
  return '睡眠完成 · 生命 +'+hp+' · 疲勞 −'+relief;
}
