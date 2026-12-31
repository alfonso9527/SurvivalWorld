import { partnersById, mountOf, mountCardPrice, gearUnlock, petSwitches } from './partner-data.js';
import { payCoins } from './coins.js';
import { inProfession } from './progression.js';
import { GOODS } from './data.js';
import { MATERIALS } from './workshop.js';
import { ingredients } from './pantry.js';
import { gearItems } from './equipment.js';
import { raidItems, raidSets } from './raid-gear.js';
import { isSupplyCase } from './supplies.js';

export const partnerFilters=[
  {...MATERIALS,...ingredients,coins:'電梯幣'},
  {plain:'普通裝備',...Object.fromEntries(Object.entries(raidSets).map(([k,v])=>[k,v.name])),...Object.fromEntries(Array.from({length:10},(_,i)=>['tier'+i,i+' 階']))},
  Object.fromEntries(Object.entries(GOODS).filter(([type])=>!isSupplyCase({type})).map(([k,v])=>[k,v.name]))
];
export function newPartners(){
  return {pets:[],slots:['','',''],mounts:{},active:'',riding:false,cards:0,warp:0,off:['fresh'],locks:[],
    mode:[0,0,0],filters:[[],[],[]],actions:Array(10).fill(0),manual:true,freight:[],delivery:0};
}
const knownPartner=(id,g)=>typeof id==='string' && Object.hasOwn(partnersById,id) && partnersById[id].group===g;
export function validPartners(b){
  if(b===undefined)return true;
  const seq=(v,n)=>Array.isArray(v) && v.length===n;
  const list=(v,fn)=>Array.isArray(v) && new Set(v).size===v.length && v.every(k=>typeof k==='string' && fn(k));
  const nat=n=>Number.isSafeInteger(n) && n>=0;
  return !!b && list(b.pets,k=>[0,1,2].some(g=>knownPartner(k,g))) &&
    seq(b.slots,3) && b.slots.every((k,g)=>k==='' || knownPartner(k,g) && b.pets.includes(k)) &&
    b.mounts && typeof b.mounts==='object' && !Array.isArray(b.mounts) && Object.entries(b.mounts).every(([k,v])=>
      (knownPartner(k,3)||knownPartner(k,4)) && Number.isFinite(v?.hp) && v.hp>=0 && v.hp<=1 &&
      (v.wait===undefined || seq(v.wait,6) && v.wait.every(t=>Number.isFinite(t) && t>=0 && t<=60))) &&
    (b.active==='' || typeof b.active==='string' && Object.hasOwn(b.mounts,b.active)) &&
    typeof b.riding==='boolean' && (!b.riding || b.mounts[b.active]?.hp>0) &&
    nat(b.cards) && nat(b.warp) && b.warp<=8640000000000000 && list(b.off,k=>Object.hasOwn(petSwitches,k)) &&
    list(b.locks,k=>Object.hasOwn(gearItems,k)||Object.hasOwn(raidItems,k)) &&
    seq(b.mode,3) && b.mode.every(n=>nat(n)&&n<=2) && seq(b.filters,3) &&
    b.filters.every((v,g)=>list(v,k=>Object.hasOwn(partnerFilters[g],k))) && seq(b.actions,10) &&
    b.actions.every(n=>nat(n)&&n<gearUnlock.length) && typeof b.manual==='boolean' &&
    Number.isFinite(b.delivery) && b.delivery>=0 && b.delivery<=30 && Array.isArray(b.freight);
}
export function partnerAvailable(s){
  return !s.dead && !s.travel && !s.duel && !s.hero.duel && inProfession(s.hero);
}
function flip(arr,key){
  if(arr.includes(key))arr.splice(arr.indexOf(key),1);
  else arr.push(key);
}
// 候選副本只複製夥伴欄。原本的角色與地圖物件仍供戰鬥及連線追蹤。
export function changePartner(s,op,id,write,n=1){
  if(!partnerAvailable(s))return '';
  const p=s.hero,b=p.partners?structuredClone(p.partners):newPartners();
  const o=Object.hasOwn(partnersById,id)?partnersById[id]:null;
  const pet=o && o.group<3,owned=o && (pet?b.pets.includes(id):Object.hasOwn(b.mounts,id));
  let home=s.home,msg='已儲存';
  if(op==='buy' && id==='card'){
    if(!Number.isSafeInteger(n)||n<1||!Number.isSafeInteger(n+b.cards))return '';
    home=payCoins(home,n*mountCardPrice);b.cards+=n;msg='坐騎復活卡 × '+n;
  }else if(op==='buy' && o && !owned){
    home=payCoins(home,o.price);
    if(pet)b.pets.push(id);
    else b.mounts[id]={hp:1};
    msg='已購入'+o.name+'，可立即裝備';
  }else if(op==='equip' && owned){
    if(pet)b.slots[o.group]=b.slots[o.group]===id?'':id;
    else {
      if(!b.mounts[id].hp && b.active!==id)return '';
      b.active=b.active===id?'':id;
      b.riding=!!b.active;
    }
    msg=(pet?b.slots[o.group]:b.active)?'已裝備'+o.name:'已收回'+o.name;
  }else if(op==='ride' && mountOf(p) && b.active===id){
    if(!b.riding && (p.carry || p.pack?.riding || p.legion?.court?.seat)) return '';
    b.riding=!b.riding;msg=b.riding?'已騎乘':o.skills?'獨立作戰':'已下騎';
  }else if(owned && !pet && b.mounts[id].hp===0 && op==='revive' && b.cards){
    b.cards--;b.mounts[id].hp=1;msg=o.name+'已復活';
  }else if(owned && !pet && !b.mounts[id].hp && op==='release'){
    delete b.mounts[id];if(b.active===id)b.active='';
    msg='已放棄，可重新購買';
  }else if(op==='lock' && (p.owned[id]===true || p.raidGear?.owned.includes(id) || s.home.locker?.[id])){
    flip(b.locks,id);
  }else if(op==='switch' && Object.hasOwn(petSwitches,id))flip(b.off,id);
  else if(op==='manual')b.manual=!b.manual;
  else if(op==='mode' && [0,1,2].includes(id) && [0,1,2].includes(n))b.mode[id]=n;
  else if(op==='filter' && [0,1,2].includes(n) && Object.hasOwn(partnerFilters[n],id))flip(b.filters[n],id);
  else if(op==='action' && Number.isInteger(id) && id>=0 && id<=10 && Number.isInteger(n) && gearUnlock[n]<=partnersById[b.slots[1]]?.i){
    if(id===10)b.actions.fill(n);else b.actions[id]=n;
  }else return '';
  if(home && ['buy','revive','release'].includes(op))home={...home,marketStamp:(home.marketStamp??0)+1};
  if(!home || !validPartners(b) || !write({...s,hero:{...p,partners:b},home}))return '';
  p.partners=b;s.home=home;return msg;
}
