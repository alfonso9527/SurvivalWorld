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
export const inCabin=s=>s.floor.room<0 && inside(s.hero);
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
  const {floor:f,hero:p}=s;
  if(atHaven(f) || !inProfession(p) || s.dead || s.travel || !f.started || f.tutorial || f.arena || inCabin(s)) return;
  const n=p.needs,r=needRules;
  const toEmpty=Math.min(n.full*r.foodSeconds-n.foodTime,n.drink*r.waterSeconds-n.waterTime);
  const before=Math.min(n.full,n.drink);
  function drain(key,time,period) {
    if(!n[key]) return;
    const elapsed=n[time]+dt,units=Math.floor((elapsed+1e-9)/period);
    n[key]=Math.max(0,n[key]-units);
    n[time]=n[key]?Math.max(0,elapsed-units*period):0;
  }
  drain('full','foodTime',r.foodSeconds);
  drain('drink','waterTime',r.waterSeconds);
  const low=Math.min(n.full,n.drink);
  if(!low) {
    if(before) emit('note',(!n.drink?'嚴重口渴':'嚴重飢餓')+' · 持續失血，請補給或返艙');
    n.exposure+=Math.max(0,dt-toEmpty);
    const damage=Math.floor((n.exposure+1e-9)/r.damageSeconds);
    n.exposure=Math.max(0,n.exposure-damage*r.damageSeconds);
    if(damage && p.hp>1) p.hp=Math.max(1,p.hp-damage);
  } else if(before>r.low && low<=r.low) {
    emit('note',(n.drink<=r.low?'口渴了':'肚子餓了')+' · 點頭像旁的飲食列補給');
  }
}
