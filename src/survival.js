import { atHaven } from './haven-data.js';
import { startingMood, freshNeeds, emptyPantry, needRules, woodHeat, provisions } from './provision-data.js';
import { inside } from './physics.js';
import { inProfession } from './progression.js';

export function upgradeNeeds(s) {
  if(!s?.hero || !s.home) return;
  if(s.hero.needs===undefined) s.hero.needs=freshNeeds();
  for(const bag of [s.hero,s.home]) for(const key of Object.keys(emptyPantry())) {
    if(bag[key]===undefined) bag[key]=0;
  }
}
export function upgradeMood(s) {
  const n=s?.hero?.needs;
  if(n && n.mood===undefined) n.mood=startingMood;
}
export function validNeeds(p,h) {
  const n=p.needs,r=needRules;
  const clock=(v,limit)=>Number.isFinite(v) && v>=0 && v<limit;
  return !!n && ['full','drink','mood'].every(k=>Number.isInteger(n[k]) && n[k]>=0 && n[k]<=r.max) &&
    clock(n.foodTime,r.foodSeconds) && clock(n.waterTime,r.waterSeconds) && clock(n.exposure,r.damageSeconds) &&
    (h.hearth===undefined || Number.isInteger(h.hearth) && h.hearth>=0 && h.hearth<=woodHeat);
}
export const inCabin=s=>!s.duel && s.floor.room<0 && inside(s.hero);
export function needsActive(s) {
  const f=s.floor;
  return inProfession(s.hero) && !s.dead && !s.travel && !s.duel && f.started &&
    (!atHaven(f) || f.rooms?.[f.room]?.sector!==undefined) && !f.tutorial && !f.arena && !inCabin(s);
}
// 預估和結算共用尚未扣掉的零頭。這是純出艙消耗時間，不預測戰鬥或崩塌。
const thirstFactor=s=>s?.floor?.world?.id==='dunes' && !s.floor.protectedTrip?1.5:1;
export function needSeconds(n,s) {
  return {full:Math.max(0,n.full*needRules.foodSeconds-n.foodTime),
    drink:Math.max(0,n.drink*needRules.waterSeconds-n.waterTime)/thirstFactor(s)};
}
export const moodGain=(n,item)=>Math.min(needRules.max-n.mood,item.mood??0);
export function enjoyMeal(n,item) {
  const gain=moodGain(n,item);
  n.mood+=gain;
  n.full=Math.min(needRules.max,n.full+item.full);
  n.drink=Math.min(needRules.max,n.drink+item.drink);
  if(n.full && n.drink) n.exposure=0;
  return gain;
}
export function replenish(p,id) {
  return enjoyMeal(p.needs,provisions[id]);
}

// 僅計遊戲中的出艙時間。存下未滿一個週期的秒數，返艙、存讀檔和換樓不重置進度。
export function advanceNeeds(s,dt,emit) {
  if(!needsActive(s) || !Number.isFinite(dt) || dt<=0) return;
  const p=s.hero;
  const n=p.needs,r=needRules;
  const thirst=thirstFactor(s);
  const time=needSeconds(n),toEmpty=Math.min(time.full,time.drink/thirst);
  const {full,drink}=n;
  function drain(key,time,period) {
    if(!n[key]) return;
    const elapsed=n[time]+dt*(key==='drink'?thirst:1),units=Math.floor((elapsed+1e-9)/period);
    n[key]=Math.max(0,n[key]-units);
    n[time]=n[key]?Math.max(0,elapsed-units*period):0;
  }
  drain('full','foodTime',r.foodSeconds);
  drain('drink','waterTime',r.waterSeconds);
  const low=Math.min(n.full,n.drink);
  if(!low) {
    if((drink && !n.drink) || (full && !n.full)) {
      const risk=!n.drink && !n.full?'飢渴交迫':!n.drink?'嚴重口渴':'嚴重飢餓';
      emit('note',risk+' · 點頭像旁的飲食列補給或回艙暫停消耗');
    }
    n.exposure+=Math.max(0,dt-toEmpty);
    const damage=Math.floor((n.exposure+1e-9)/r.damageSeconds);
    n.exposure=Math.max(0,n.exposure-damage*r.damageSeconds);
    if(damage && p.hp>1) p.hp=Math.max(1,p.hp-damage);
  } else {
    const thirsty=drink>r.low && n.drink<=r.low,hungry=full>r.low && n.full<=r.low;
    if(thirsty || hungry) emit('note',(thirsty && hungry?'又餓又渴':thirsty?'口渴了':'肚子餓了')+' · 點頭像旁的飲食列補給');
  }
}
