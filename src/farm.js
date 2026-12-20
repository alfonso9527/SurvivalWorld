import { farmKinds } from './farm-data.js';
import { inProfession } from './progression.js';
import { inside } from './physics.js';
import { capacity, stored, MATERIALS } from './workshop.js';

// 同品種、同剩餘趟數合併一批。第零格已成熟，整座家園只需固定數量的計數格。
export function farmSpace(home,group) {
  let used=0;
  for(const [id,spec] of Object.entries(farmKinds)) {
    if(spec.group===group) for(const n of home.farm?.[id]??[]) used+=n;
  }
  return used;
}
export function validFarm(h,c) {
  if(h.farm===undefined) return true;
  if(!h.farm || typeof h.farm!=='object' || Array.isArray(h.farm)) return false;
  for(const [id,batch] of Object.entries(h.farm)) {
    if(!Object.hasOwn(farmKinds,id) || !Array.isArray(batch) || batch.length!==farmKinds[id].trips+1 ||
       !batch.every(n=>Number.isSafeInteger(n) && n>=0)) return false;
  }
  return ['plot','pen'].every(group=>farmSpace(h,group)<=c.tier+1);
}
export function advanceFarm(h) {
  for(const batch of Object.values(h.farm??{})) {
    batch[0]+=batch[1];
    for(let i=1;i<batch.length;i++) batch[i]=batch[i+1]??0;
  }
}
export function farmOrder(s,id) {
  const {home:h,elevator:c,hero:p}=s,spec=farmKinds[id];
  const free=c.tier+1-farmSpace(h,spec.group);
  const amount=spec.feed?Math.min(free,Math.floor(h.food/spec.feed)):free;
  const ready=h.farm?.[id]?.[0]??0;
  const room=spec.item==='herb'?capacity(h)-stored(h):Number.MAX_SAFE_INTEGER-h.food;
  const harvest=Math.min(ready,Math.floor(room/spec.yield));
  const locked=s.dead || s.travel || !inProfession(p) || !inside(p) || s.floor.room!==-1;
  return {amount,ready,harvest,free,locked};
}
export function farmCommand(s,cmd) {
  const match=/^farm-(start|collect)-([a-z]+)(-all)?$/.exec(cmd);
  if(!match || !Object.hasOwn(farmKinds,match[2])) return '';
  const [,op,id,all]=match,h=s.home,spec=farmKinds[id];
  const {locked,amount,harvest}=farmOrder(s,id);
  if(locked) return '';
  if(op==='collect') {
    if(!harvest || all) return '';
    const n=harvest*spec.yield;
    h.farm[id][0]-=harvest;
    h[spec.item]+=n;
    return spec.name+'收成 · '+MATERIALS[spec.item]+' +'+n+' 已入庫';
  }
  if(!amount) return '';
  const n=all?amount:1;
  h.food-=spec.feed*n;
  const batch=(h.farm??={})[id]??=Array(spec.trips+1).fill(0);
  batch[spec.trips]+=n;
  return (spec.group==='plot'?'已播種':'已投餵')+spec.name+' × '+n;
}
