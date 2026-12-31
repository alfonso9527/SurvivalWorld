import { provisions } from './provision-data.js';

// 倉庫用原有數量和批次推算格數。即使舊檔有大量物資，也不按數量建立格子陣列。
export const stackLimit=99;
export const rackSize=12;
export const rackCapacity=h=>rackSize*((h.store??0)+1);
export const stackCount=n=>Math.ceil(n/stackLimit);
export const batchSize=batch=>batch?.reduce((a,b)=>a+b,0)??0;
const warehouseMaterials=[...Object.keys(provisions),'gear','wood','gem','herb'];
export const cargoKey=type=>'prop'+type;

export function warehouseCounts(h){
  const counts=new Map();
  for(const k of warehouseMaterials)if(h[k]>0)counts.set(k,h[k]);
  for(const [k,batch] of Object.entries(h.pantry??{})){
    const n=batchSize(batch);
    if(n)counts.set(k,n);
  }
  for(const [k,n] of Object.entries(h.locker??{}))if(n)counts.set(k,n);
  for(const item of h.packed??[]){
    const key=cargoKey(item.type);
    counts.set(key,(counts.get(key)??0)+1);
  }
  return counts;
}
export function occupiedSlots(h,counts=warehouseCounts(h)){
  let used=0;
  for(const n of counts.values())used+=stackCount(n);
  return used;
}
// 即使沒有空格，已開的同種格子仍能補到 99。
export function roomFor(h,id,counts=warehouseCounts(h)){
  const n=counts.get(id)??0,free=Math.max(0,rackCapacity(h)-occupiedSlots(h,counts));
  return Math.min(Number.MAX_SAFE_INTEGER-n,free*stackLimit+(stackLimit-n%stackLimit)%stackLimit);
}
export function fitsStock(h,changes){
  const counts=warehouseCounts(h);
  for(const [id,delta] of Object.entries(changes)){
    const n=(counts.get(id)??0)+delta;
    if(!Number.isSafeInteger(n) || n<0)return false;
    counts.set(id,n);
  }
  return occupiedSlots(h,counts)<=rackCapacity(h);
}
// 舊箱未計入飲食、零件與家具。第一次換算保留既有格數和全部物品。
export function migrateRacks(h){
  if(h.racks===undefined){
    h.store=Math.max(h.store,Math.ceil(occupiedSlots(h)/rackSize)-1);
    h.racks=1;
  }
}
// 自動發放的抵達補給不能讓玩家錯失獎勵，放不下的留在背包。
export function deliverStock(s,k,n){
  const h=s.home,p=s.hero,into=Math.min(n,roomFor(h,k));
  h[k]+=into;
  if(n>into)p[k]+=Math.min(n-into,Number.MAX_SAFE_INTEGER-p[k]);
}
