import { validPossession } from './possession.js';
import { SUMMONER, summonLevel } from './summon-data.js';
import { soulCapacity, contractTree, learned } from './contract-data.js';
import { syncPack, maxMana, maxSpirit, spiritHealth, spLeft, refreshPack } from './contract.js';

const buffKeys=new Set(('sacrifice free regen avatar rage purify overload immortal sanctum wind poison moon rainbow drug thunder fog vortex eclipse flame storm defense haste power absorb refuge rabbit feast divine').split(' '));
const range=(n,max)=>Number.isFinite(n)&&n>=0&&n<=max;
const dict=o=>o && typeof o==='object' && !Array.isArray(o);
const natural=n=>Number.isSafeInteger(n)&&n>=0;
function unitOK(p,u,id) {
  if(!dict(u) || u.id!==id || typeof u.out!=='boolean' || u.out&&!u.hp ||
    !range(u.hp,maxSpirit(p,u)) || !range(Math.abs(u.dx),240) || !range(Math.abs(u.aim),240) ||
    !Number.isFinite(u.dx) || !Number.isFinite(u.aim)) return false;
  return (u.slow===undefined || range(u.slow,10)) && ['attack','skill','second','third','flash','guard','awake','fed','revived','form','passive','egg'].every(k=>range(u[k],90))
    && range(u.flash,.3) && range(u.shield,1000000) && natural(u.cast) && u.cast<=3 &&
    natural(u.lives) && u.lives<=5 && (!u.egg || id===9 && !u.hp) && range(u.stack,100);
}
export function validPack(p) {
  const a=p.pack;
  if(p.career.job!==SUMMONER) return a===undefined;
  if(!dict(a) || a.tier!==summonLevel(p.rank).tier || !dict(a.sp) || !dict(a.buff) || !dict(a.food)) return false;
  for(const [k,n] of Object.entries(a.sp)) {
    const d=contractTree[k];
    if(!Object.hasOwn(contractTree,k) || !d.tier || d.tier>a.tier || !natural(n) || !n || n>d.max ||
      d.requires && !learned(p,d.requires)) return false;
  }
  const size=a.tier+2;
  return spLeft(p)>=0 && range(a.mp,maxMana(p)) && range(a.focus,5) && range(a.rally,6) &&
    ['active','riding','double','infuse','barrier'].every(k=>typeof a[k]==='boolean') &&
    (!a.infuse || learned(p,'infuse')) && (!a.barrier || learned(p,'barrier')) &&
    natural(a.souls) && a.souls<=soulCapacity && (!a.souls || learned(p,'reservoir')) &&
    natural(a.devour) && natural(a.feast) && range(a.shield,1000000) &&
    Number.isInteger(a.element) && a.element>=-1 && a.element<7 &&
    (a.element===-1 || learned(p,'imbue')) && range(a.clock,1) && range(a.phase,24) && range(a.cycle,35) &&
    ['life','guard','magic','bonus','power','regen'].every(k=>natural(a.food[k])) &&
    Object.entries(a.buff).every(([k,v])=>buffKeys.has(k)?range(v,120):
      /^legacy([0-9]|10)$/.test(k) && range(v,12) && a.units?.[Number(k.slice(6))]?.hp===0) &&
    Array.isArray(a.order) && a.order.length===size && new Set(a.order).size===size &&
    a.order.every(id=>natural(id)&&id<size) &&
    Array.isArray(a.units) && a.units.length===size && a.units.every((u,id)=>unitOK(p,u,id)) &&
    a.active===a.units.some(u=>u.out) && validPossession(p) && (a.saddle===undefined || natural(a.saddle) && a.saddle<size) &&
    (!a.riding || a.units[a.saddle??4]?.out && (a.saddle!==undefined || learned(p,'ride'))) &&
    (a.avatar===null || learned(p,'avatar') && a.buff.avatar>0 && a.avatar.id<size &&
      natural(a.avatar.id) && unitOK(p,a.avatar,a.avatar.id));
}
// v0.58.0 附生會暫收全隊，夥伴生命當時不變。只在讀取這種舊檔時還原一次。
export function migratePossession(p) {
  const a=p?.pack,form=a?.possession;
  if(!dict(form) || Object.hasOwn(form,'hp') || a.active!==false || a.riding!==false || a.avatar!==null ||
    !Array.isArray(form.ids) || !Array.isArray(a.units) || !a.units.every(u=>u.out===false) ||
    !form.ids.every(id=>natural(id) && a.units[id]?.hp>0)) return;
  const phoenix=a.units[9];
  if(form.phoenix!==undefined && (form.phoenix!==true || form.ids.includes(9) || !phoenix?.hp || !phoenix.lives)) return;
  form.hp=form.ids.reduce((n,id)=>n+a.units[id].hp,0);
  for(const id of form.ids) a.units[id].out=true;
  if(form.phoenix) phoenix.out=true;
  delete form.phoenix;
  a.active=true;
}
// 先檢查第十三版單組快照，再按原階級映射。只允許舊休養倒數自然跑完一次。
export function migratePack(p) {
  const old=p.pack,c=p.career;
  if(c?.job!==SUMMONER) return old===undefined;
  const tier=summonLevel(p.rank).tier;
  if(!dict(old) || old.sp!==undefined || old.tier!==tier || typeof old.active!=='boolean' ||
    !range(old.focus,5) || !range(old.rally,6) || !Array.isArray(old.units) || old.units.length!==(tier?1:2)) return false;
  delete p.pack;syncPack(p);
  const a=p.pack;
  a.focus=old.focus;a.rally=old.rally;
  for(const [i,v] of old.units.entries()) {
    if(!range(v.hp,spiritHealth(tier)) || !range(v.rest,12) || (v.hp===0)!==(v.rest>0) ||
       !range(v.attack,1)||!range(v.skill,5)||!range(v.flash,.3)) return false;
    const u=a.units[tier?tier+1:i];
    for(const k of ['hp','attack','skill','flash','dx','aim']) u[k]=v[k];
    u.out=old.active && u.hp>0;
    if(v.rest) a.buff['legacy'+u.id]=v.rest;
  }
  refreshPack(p);
  if(a.active!==old.active) return false;
  const index=c.slots.indexOf('recallPack');
  if(index>=0) c.slots[index]=c.slots.includes('summon')?null:'summon';
  if(c.fx==='recallPack') c.fx='summon';
  if(c.timers.recallPack!==undefined) {
    c.timers.summon=Math.max(c.timers.summon||0,c.timers.recallPack);
    delete c.timers.recallPack;
  }
  return true;
}
