import { activeUnits, spiritStats, spiritAttack, withdrawPack, refreshPack } from './contract.js';
import { contractTree, learned } from './contract-data.js';
import { rankLife, heroLifeLimit } from './talents.js';

// 只計本體。契約分身隨施法收回，不重複借出本體的能力。
function borrowedStats(p,units) {
  let attack=0,life=0,hp=0;
  for(const u of units) {
    const stat=spiritStats(p,u);
    attack+=spiritAttack(u.id,stat);
    life+=stat.max;
    hp+=u.hp;
  }
  return {attack,life,hp};
}
export function startPossession(p) {
  const a=p.pack,units=activeUnits(p);
  if(!learned(p,'possession') || a.tier!==9 || a.possession || p.hp<=0) return '目前無法附生';
  if(!units.length) return '請先召喚夥伴';
  const {attack,life,hp}=borrowedStats(p,units);
  // 出戰名單兼作外觀來源。夥伴原有生命留在契約內，供解除時分配受傷與治療。
  a.possession={ids:units.map(u=>u.id),attack,life,owner:p.hp};
  withdrawPack(p);
  delete a.buff.avatar;
  rankLife(p,false);
  p.hp=Math.min(p.max,p.hp+hp);
  return '';
}
export function endPossession(p) {
  const a=p.pack,form=a?.possession;
  if(!form) return;
  const units=form.ids.map(id=>a.units[id]);
  const original=form.owner+units.reduce((sum,u)=>sum+u.hp,0);
  const pool=p.hp;
  delete a.possession;
  p.career.timers.possession=0;
  for(const u of units) u.out=true;
  if(form.phoenix) a.units[9].out=true;
  refreshPack(p);
  rankLife(p,false);
  if(pool<=0) return;
  // 分開時保持生命總量。受傷按入場生命比例分攤。治療先補主人，再補夥伴。
  const ratio=Math.min(1,pool/original);
  const owner=form.owner*ratio+Math.max(0,pool-original);
  let overflow=Math.max(0,owner-p.max);
  p.hp=Math.min(p.max,owner);
  for(const u of units) {
    const share=u.hp*ratio;
    const heal=Math.min(overflow,spiritStats(p,u).max-share);
    u.hp=share+heal;
    overflow-=heal;
  }
}
// 主人的冷卻是唯一倒數。成長可能提高基礎值，讀檔不可超過當前可借上限。
export function validPossession(p) {
  const a=p.pack,form=a.possession,time=p.career.timers?.possession??0;
  if(form===undefined) return time===0;
  if(!form || a.tier!==9 || !learned(p,'possession') || !Number.isFinite(time) ||
    time<=0 || time>contractTree.possession.seconds || a.active || a.avatar || a.riding ||
    !Array.isArray(form.ids) || !form.ids.length || form.ids.length>a.units.length ||
    !form.ids.every((id,i)=>Number.isInteger(id) && id>=0 && (!i || id>form.ids[i-1]) && a.units[id]?.hp>0) ||
    (form.phoenix!==undefined && (form.phoenix!==true || form.ids.includes(9) || !a.units[9].hp || !a.units[9].lives))) return false;
  const stats=borrowedStats(p,form.ids.map(id=>a.units[id]));
  return Number.isFinite(form.owner) && form.owner>0 && Number.isFinite(form.attack) &&
    form.attack>0 && form.attack<=stats.attack && Number.isSafeInteger(form.life) &&
    form.life>=Math.ceil(stats.hp-1e-8) && form.life<=stats.life && p.max===heroLifeLimit(p)+form.life &&
    p.hp>0 && p.hp<=p.max;
}
