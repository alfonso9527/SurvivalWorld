import { revivalSeconds } from './revival-data.js';
import { stackLimit, rackCapacity, roomFor, cargoKey, batchSize, warehouseCounts } from './warehouse.js';
import { gearItems, gearText } from './equipment.js';
import { raidItems, raidItemText } from './raid-gear.js';
import { sigilName, sigilText, sigilLimit } from './sigil.js';
import { ingredients, perishable, shelfLife } from './pantry.js';
import { GATE, GOODS } from './data.js';
import { MATERIALS, RESOURCES, transferAmount, pack, unpack } from './workshop.js';
import { isSupplyCase } from './supplies.js';

export const pocketItems={
  kits:['隨身藥包','隨身補血，也能在急救頁治感冒。'],
  antidotes:['解毒劑','在急救頁解除感染或中毒。','health'],
  reviveCards:['復活卡','隨身攜帶，死亡自動消耗 1 張，'+revivalSeconds+' 秒後在電梯復活。存入倉庫後不會觸發。'],
  raidCards:['九階體驗卡','公會三樓副本大廳使用，每場一張。'],
  cards:['天賦進化卡','提升一項天賦的階級。','talent'],
  crystals:['天賦結晶','在天賦融合時使用。','talent'],
  dust:['星砂','用於強化與鑑定裂隙星印。','sigils']
};
// 同樣的星印才合併。保留尚未鑑定的副屬性，取出後使用當代角色的新編號。
const sealKey=a=>'seal'+[a.family,a.grade,a.main,a.sub,a.level,Number(a.awake)].join('');
export function unpackSeal(k){
  if(!/^seal[0-2][0-2][0-3][0-3][0-3][01]$/.test(k))return null;
  const [family,grade,main,sub,level,awake]=[...k.slice(4)].map(Number);
  return main===sub?null:{family,grade,main,sub,level,awake:!!awake};
}
const lockerKey=k=>Object.hasOwn(pocketItems,k) || Object.hasOwn(gearItems,k) || Object.hasOwn(raidItems,k) || !!unpackSeal(k);
export function validParcels(p) {
  const v=p.parcels;
  return v===undefined || !!v && typeof v==='object' && !Array.isArray(v) &&
    Object.entries(v).every(([type,n])=>Object.hasOwn(GOODS,type) && !isSupplyCase({type}) &&
      Number.isSafeInteger(n) && n>0 && Number.isSafeInteger(n+Number(p.carry?.type===type)));
}
export function validLocker(h){
  if(h.racks!==undefined && h.racks!==1 || !Number.isSafeInteger(rackCapacity(h)))return false;
  const v=h.locker;
  return v===undefined || !!v && typeof v==='object' && !Array.isArray(v) &&
    Object.entries(v).every(([k,n])=>lockerKey(k) && Number.isSafeInteger(n) && n>0);
}
export function lockerItem(k){
  if(Object.hasOwn(pocketItems,k))return pocketItems[k];
  if(Object.hasOwn(gearItems,k))return [gearItems[k].name,gearText(k)];
  if(Object.hasOwn(raidItems,k))return [raidItems[k].name,raidItemText(raidItems[k])];
  const seal=unpackSeal(k);
  if(seal)return [sigilName(seal),sigilText(seal)];
  if(k.startsWith('prop') && Object.hasOwn(GOODS,k.slice(4)))return [GOODS[k.slice(4)].name,'取出後在空位放下，或使用自由建造。'];
  if(Object.hasOwn(ingredients,k))return [ingredients[k],k==='raw'?'在壁爐煮沸後飲用。':'存入倉庫後可在壁爐料理。'];
  return [MATERIALS[k]];
}
function pocket(p,k){
  const path=pocketItems[k][2];
  return path?p[path]:p;
}
export function carriedCounts(p){
  const result=new Map();
  const add=(k,n)=>{if(n>0)result.set(k,(result.get(k)??0)+n);};
  for(const k of RESOURCES)add(k,p[k]);
  for(const k of Object.keys(ingredients))add(k,batchSize(p.cargo?.[k])+(p.finds?.[k]??0));
  for(const k of Object.keys(pocketItems))add(k,pocket(p,k)?.[k]);
  for(const k of Object.keys(gearItems))if(p.owned[k] && !p.wear[k])add(k,1);
  for(const k of p.raidGear?.owned??[])if(p.raidGear.wear[raidItems[k].slot]!==k)add(k,1);
  for(const a of p.sigils?.items??[])if(p.sigils.on!==a.id)add(sealKey(a),1);
  for(const [type,n] of Object.entries(p.parcels??{}))add(cargoKey(type),n);
  if(p.carry && !isSupplyCase(p.carry))add(cargoKey(p.carry.type),1);
  return result;
}
export function receiveLimit(s,k,out,stock){
  const p=s.hero;
  if(!out)return roomFor(s.home,k,stock);
  if(k.startsWith('prop'))return p.carry?0:1;
  if(Object.hasOwn(gearItems,k))return Number(!p.owned[k]);
  if(Object.hasOwn(raidItems,k))return Number(!p.raidGear?.owned.includes(k));
  if(unpackSeal(k))return Math.min(sigilLimit-(p.sigils?.items.length??0),Number.MAX_SAFE_INTEGER-(p.sigils?.serial??0));
  if(Object.hasOwn(pocketItems,k))return Number.MAX_SAFE_INTEGER-(pocket(p,k)?.[k]??0);
  if(Object.hasOwn(ingredients,k))return Number.MAX_SAFE_INTEGER-batchSize(p.cargo?.[k])-(p.finds?.[k]??0);
  return RESOURCES.includes(k)?Number.MAX_SAFE_INTEGER-p[k]:0;
}
// 生鮮提領後仍使用原有保鮮刻度。新採集的先留在 finds，避免提領品在下一幀自動回倉。
function moveFresh(p,h,k,out,n){
  const size=perishable(k)?shelfLife:1;
  const box=(h.pantry??={})[k]??=Array(size).fill(0);
  const bag=(p.cargo??={})[k]??=Array(size).fill(0);
  const [from,to]=out?[box,bag]:[bag,box];
  for(let i=0;i<size && n;i++){
    const amount=Math.min(n,from[i]);
    from[i]-=amount;to[i]+=amount;n-=amount;
  }
  if(n){
    p.finds[k]-=n;
    if(!p.finds[k])delete p.finds[k];
    box[size-1]+=n;
  }
  if(!batchSize(bag))delete p.cargo[k];
}
function moveSpecial(p,h,k,out,n){
  const delta=out?n:-n;
  if(k==='dust' || unpackSeal(k))p.sigils??={items:[],serial:0,on:0,dust:0};
  if(Object.hasOwn(pocketItems,k)){
    const bag=pocket(p,k);
    bag[k]=(bag[k]??0)+delta;
  }else if(Object.hasOwn(gearItems,k))p.owned[k]=out;
  else if(Object.hasOwn(raidItems,k)){
    const r=p.raidGear??={owned:[],wear:{}};
    if(out)r.owned.push(k);
    else r.owned.splice(r.owned.indexOf(k),1);
  }else{
    const v=p.sigils;
    for(let i=0;i<n;i++){
      if(out)v.items.push({...unpackSeal(k),id:++v.serial});
      else v.items.splice(v.items.findIndex(a=>a.id!==v.on && sealKey(a)===k),1);
    }
  }
  const locker=h.locker??={};
  locker[k]=(locker[k]??0)-delta;
  if(!locker[k])delete locker[k];
}
// 整組與半組均以所點的那一格為準。所有原料和消耗品先取最早到期的批次。
export function moveStack(s,k,out,size,index=0){
  const p=s.hero,h=s.home;
  const total=(out?warehouseCounts(h):carriedCounts(p)).get(k)??0;
  if(!Number.isSafeInteger(index) || index<0 || index*stackLimit>=total)return '';
  const qty=Math.min(stackLimit,total-index*stackLimit);
  const amount=size==='all'?qty:size==='half'?Math.ceil(qty/2):1;
  const n=Math.min(amount,receiveLimit(s,k,out));
  if(!n)return '';
  if(RESOURCES.includes(k)){
    if(transferAmount(s,k,out,n)!==n)return '';
  }else if(Object.hasOwn(ingredients,k))moveFresh(p,h,k,out,n);
  else if(k.startsWith('prop')){
    if(out){
      if(!unpack(s,h.packed.findIndex(o=>cargoKey(o.type)===k)))return '';
    }else{
      const type=k.slice(4),held=p.carry?.type===type;
      const boxes=n-Number(held);
      if(boxes>(p.parcels?.[type]??0) || !Number.isSafeInteger(h.serial+boxes))return '';
      if(held && !pack(s))return '';
      if(boxes){
        for(let i=0;i<boxes;i++)h.packed.push({type,id:'商城-'+(++h.serial),x:GATE+1,crafted:true,searched:true});
        p.parcels[type]-=boxes;
        if(!p.parcels[type])delete p.parcels[type];
      }
    }
  }else if(lockerKey(k))moveSpecial(p,h,k,out,n);
  else return '';
  return (out?'已取出':'已存入')+lockerItem(k)[0]+' × '+n+(amount>n?'，其餘留在原處':'');
}
