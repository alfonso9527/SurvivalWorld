import { activeUnits, baseSpiritStats, spiritAttack, maxSpirit } from './contract.js';
import { contractTree, learned } from './contract-data.js';
import { heroLifeLimit } from './hero-life.js';
import { rankLife } from './talents.js';

// 契約分身同樣參戰，但每隻本體只提供一次攻擊與生命。
function borrowedStats(p,units) {
  let attack=0,life=0,hp=0;
  for(const u of units) {
    const stat=baseSpiritStats(p,u);
    attack+=spiritAttack(u.id,stat);
    life+=stat.max;
    hp+=u.hp;
  }
  return {attack,life,hp};
}
// 洗點不能藉機重新附生。保留出戰名單和剩餘時間，只截掉超過新上限的借用值。
export function limitPossession(p) {
  const a=p.pack,form=a.possession;
  if(!form) return;
  const stats=borrowedStats(p,form.ids.map(id=>a.units[id]));
  form.attack=Math.min(form.attack,stats.attack);
  form.life=Math.min(form.life,stats.life);
  if(form.hp>form.life) {
    p.hp*=(form.owner+form.life)/(form.owner+form.hp);
    form.hp=form.life;
  }
  rankLife(p,false);
}
export function startPossession(p) {
  const a=p.pack,units=activeUnits(p);
  if(!learned(p,'possession') || a.tier!==9 || a.possession || p.hp<=0) return '目前無法附生';
  if(!units.length) return '請先召喚夥伴';
  const {attack,life,hp}=borrowedStats(p,units);
  // 只記錄施法時的加成與外觀。場上夥伴仍會獨立受傷、治療與進退場。
  a.possession={ids:units.map(u=>u.id),attack,life,hp,owner:p.hp};
  rankLife(p,false);
  p.hp=Math.min(p.max,p.hp+hp);
  return '';
}
export function endPossession(p) {
  const a=p.pack,form=a?.possession;
  if(!form) return;
  const pool=p.hp;
  delete a.possession;
  p.career.timers.possession=0;
  rankLife(p,false);
  if(pool>0) settleLifePool(p,form,pool,p.max);
}
function settleLifePool(p,form,pool,cap) {
  const original=form.owner+form.hp;
  // 只分攤附生生命池的淨損益，保留夥伴在場上另受的傷與治療，不復活陣亡者。
  const ratio=Math.min(1,pool/original);
  const owner=form.owner*ratio+Math.max(0,pool-original);
  let overflow=Math.max(0,owner-cap);
  p.hp=Math.min(cap,owner);
  for(const id of form.ids) {
    const u=p.pack.units[id];
    if(!u.hp) continue;
    const share=u.hp*ratio;
    const heal=Math.min(overflow,maxSpirit(p,u)-share);
    u.hp=share+heal;
    overflow-=heal;
  }
}
// 生命平衡先結清附生的淨損益，只分配一次實際生命，再按同一比例更新暫時生命。
export function balancePackLife(p,list) {
  const form=p.pack.possession,base=p.max-(form?.life||0);
  if(form) settleLifePool(p,form,p.hp,base);
  const total=list.reduce((n,v)=>n+v.hp,p.hp),cap=list.reduce((n,v)=>n+maxSpirit(p,v),base);
  for(const v of list) v.hp=total*maxSpirit(p,v)/cap;
  p.hp=total*base/cap;
  if(form) {
    form.owner=p.hp;
    form.hp=total*form.life/cap;
    p.hp=Math.min(p.max,p.hp+form.hp);
  }
}
// 主人的冷卻是唯一倒數。成長可能提高基礎值，讀檔不可超過當前可借上限。
export function validPossession(p) {
  const a=p.pack,form=a.possession,time=p.career.timers?.possession??0;
  if(form===undefined) return time===0;
  if(!form || a.tier!==9 || !learned(p,'possession') || !Number.isFinite(time) ||
    time<=0 || time>contractTree.possession.seconds || form.phoenix!==undefined ||
    !Array.isArray(form.ids) || !form.ids.length || form.ids.length>a.units.length ||
    !form.ids.every((id,i)=>Number.isInteger(id) && id>=0 && (!i || id>form.ids[i-1]) && id<a.units.length)) return false;
  const stats=borrowedStats(p,form.ids.map(id=>a.units[id]));
  return Number.isFinite(form.owner) && form.owner>0 && Number.isFinite(form.attack) &&
    form.attack>0 && form.attack<=stats.attack && Number.isSafeInteger(form.life) &&
    Number.isFinite(form.hp) && form.hp>0 && form.hp<=form.life+1e-8 &&
    form.life<=stats.life && p.max===heroLifeLimit(p)+form.life &&
    p.hp>0 && p.hp<=p.max;
}
