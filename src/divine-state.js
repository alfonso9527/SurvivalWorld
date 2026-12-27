import { changeSage, validSage } from './wukong.js';
import { masks, godById, godPrice, godDuration, godDrain, mortalKeys, hasMask, MEDIUM } from './divine-data.js';
import { validGodRest, beginGodRest, advanceGodRest } from './divine-rest.js';
import { moveBatch } from './expiry.js';

// 每張面具各有一場行為試煉。正常擊殺及供奉才推進，試打不給正式獎勵。
export const maskTrials={
  wukong:['boss',3,'討伐首領','極高'],yang:['elite',8,'討伐精英或首領','高'],
  nezha:['swift',18,'在空中擊殺','高'],guan:['kill',20,'擊殺敵人','中'],xing:['kill',100,'擊殺敵人','極高']
};
export const godOfferings={food:['罐頭',25],stew:['燉湯',50],roast:['烤肉',50],burger:['漢堡',40]};
export function firstMask(p,random) {
  const g=masks[Math.floor(random()*masks.length)]??masks[0];
  p.divine={god:g.id,weapon:g.id,owned:[g.id],form:0,left:0,rest:0,incense:godPrice,
    trials:{kill:0,boss:0,elite:0,swift:0},lotus:[],will:0,force:0};
}
export function validDivine(p) {
  const a=p.divine;
  if(p.career.job!==MEDIUM) return a===undefined;
  const nat=n=>Number.isSafeInteger(n)&&n>=0;
  const unique=(v,ok)=>Array.isArray(v)&&new Set(v).size===v.length&&v.every(ok);
  return !!a && p.rank===1 && unique(a.owned,k=>typeof k==='string'&&Object.hasOwn(godById,k)) &&
    a.owned.includes(a.god) && a.owned.includes(a.weapon) && nat(a.incense) && nat(a.form) && a.form<godDrain.length &&
    [a.left,a.rest,a.will,a.force].every(n=>Number.isFinite(n)&&n>=0) && a.left<=godDuration && validGodRest(a) &&
    validSage(a) && a.force<=100 && !!a.left===!!a.form && unique(a.lotus,nat) && !!a.trials &&
    ['kill','boss','elite','swift'].every(k=>nat(a.trials[k]));
}
export function divineWin(p,m,emit) {
  const a=p.divine;
  if(!a || m.practice || m.trial) return;
  const boss=m.boss || m.kind==='king' || m.eventBoss,elite=boss || m.big || m.elite;
  a.incense+=boss?50:elite?15:5;
  a.trials.kill++;
  if(boss) a.trials.boss++;
  if(elite) a.trials.elite++;
  if(!p.grounded) a.trials.swift++;
  for(const g of masks) if(!a.owned.includes(g.id)) {
    const [key,n]=maskTrials[g.id];
    if(a.trials[key]<n) continue;
    a.owned.push(g.id);
    emit('bank','試煉完成 · '+g.name+' 已收入萬神錄');
  }
}
export function lotusSave(p,floor,emit) {
  if(p.hp>0 || !hasMask(p,'nezha') || p.divine.lotus.includes(floor)) return false;
  p.divine.lotus.push(floor);p.hp=p.max;p.hurt=2;
  emit('bank','蓮花化身 · 此世界已重塑一次肉身');
  return true;
}
export function giveOffering(p,key) {
  if(!p.divine || !Object.hasOwn(godOfferings,key) || !(p[key]>=1)) return false;
  moveBatch(p,null,key,1);
  p[key]--;if(p.keep[key]) p.keep[key]--;
  p.divine.incense+=godOfferings[key][1];
  return true;
}
// 凡人鍵位留在 career，降神只覆蓋讀取結果。切換境界不刷新招式，不補降神時間。
export function godSwitch(p,id,form,lab=false) {
  const a=p.divine;
  if(!a || !a.owned.includes(id) || !Number.isInteger(form) || form<0 || form>=godDrain.length) return '尚未取得面具或境界無效';
  if(!lab && a.form && id!==a.god) return '請先送神';
  if(!lab && form && !a.form) {
    if(a.rest>0) return '請神冷卻中 · 剩 '+Math.ceil(a.rest)+' 秒，可按 V 用香火抵扣';
    if(a.incense<godPrice) return '香火不足，擊殺或到萬神錄供奉';
    a.incense-=godPrice;
  }
  if(!lab) beginGodRest(a,form);
  if(!form || !a.form || a.god!==id) {
    a.left=form?godDuration:0;
    a.force=a.will=0;
  }
  changeSage(a,id,form);
  a.god=id;a.form=form;
  return '';
}
export function divineClock(p,dt,emit) {
  const a=p.divine;
  advanceGodRest(a,dt);
  if(!a.form) return;
  a.left-=dt*godDrain[a.form];
  if(a.left<=1e-8) {godSwitch(p,a.god,0);emit('note','送神 · 已恢復凡人配置');}
}
export function changeWeapon(p,id,full=false) {
  if(!hasMask(p,id) || p.divine.form) return false;
  p.divine.weapon=id;
  if(full) {
    p.career.slots=mortalKeys(godById[id]);
    delete p.career.primary;delete p.career.styleSlots;
  }
  return true;
}
