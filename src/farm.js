import { roomFor, fitsStock } from './warehouse.js';
import { questMark, questHas } from './quest-record.js';
import { storeIngredient } from './pantry.js';
import { widths } from './building.js';
import { validFarmBay } from './farm-bays.js';
import { farmKinds, farmSites } from './farm-data.js';
import { relocationLocked, validFarmPositions, shiftFarm, commitFarmMove } from './farm-move.js';
import { makeFarmScene } from './farm-scene.js';
import { MATERIALS } from './workshop.js';

export const farmLocked=relocationLocked;

// 同品種、同剩餘趟數合併一批。第零格已成熟，整座家園只需固定數量的計數格。
export function farmSpace(home,group) {
  let used=0;
  for(const [id,spec] of Object.entries(farmKinds)) {
    if(spec.group===group) for(const n of home.farm?.[id]??[]) used+=n;
  }
  return used;
}
export function farmCapacity(h,group) {
  return Object.values(h.farmSites??{}).filter(site=>site[group]).length;
}
export function validFarm(h,c) {
  const sites=h.farmSites;
  if(sites!==undefined) {
    if(!sites || typeof sites!=='object' || Array.isArray(sites)) return false;
    const plan=widths(c);
    for(const [key,site] of Object.entries(sites)) {
      if(!validFarmBay(plan,key) || !site || typeof site!=='object' || Array.isArray(site) ||
        !Object.keys(site).length || !Object.entries(site).every(([k,v])=>Object.hasOwn(farmSites,k) && v===true)) return false;
    }
  }
  if(!validFarmPositions(h)) return false;
  // v0.20.2 以前主艙也能生產。容許原有批次成熟和收成，不補發場地。
  if(h.farm===undefined) return true;
  if(!h.farm || typeof h.farm!=='object' || Array.isArray(h.farm)) return false;
  for(const [id,batch] of Object.entries(h.farm)) {
    if(!Object.hasOwn(farmKinds,id) || !Array.isArray(batch) || batch.length!==farmKinds[id].trips+1 ||
       !batch.every(n=>Number.isSafeInteger(n) && n>=0)) return false;
  }
  return Object.keys(farmSites).every(group=>farmSpace(h,group)<=c.tier+1);
}
export function advanceFarm(h) {
  for(const groups of Object.values(h.farmPins??{})) for(const tile of Object.values(groups)) if(tile.left) tile.left--;
  for(const batch of Object.values(h.farm??{})) {
    batch[0]+=batch[1];
    for(let i=1;i<batch.length;i++) batch[i]=batch[i+1]??0;
  }
}
export function farmOrder(s,id) {
  const h=s.home,spec=farmKinds[id];
  const locked=farmLocked(s);
  const free=Math.max(0,farmCapacity(h,spec.group)-farmSpace(h,spec.group));
  const amount=spec.feed?Math.min(free,Math.floor(h.food/spec.feed)):free;
  const ready=h.farm?.[id]?.[0]??0;
  const room=spec.item?roomFor(h,spec.item):0;
  const harvest=spec.item?Math.min(ready,Math.floor(room/spec.yield)):0;
  // 一批可能同時產出兩種食材，按整批試算需要的空格。
  let fresh=0,high=spec.fresh?ready:0;
  while(fresh<high){
    const mid=fresh+Math.ceil((high-fresh)/2);
    if(fitsStock(h,Object.fromEntries(Object.entries(spec.fresh).map(([k,n])=>[k,n*mid]))))fresh=mid;
    else high=mid-1;
  }
  return {amount,ready,harvest,free,locked,fresh};
}
export function farmCommand(s,cmd,{layout,selected,write}={}) {
  const move=/^farm-move-(plot|pen)-(\d+:\d+)-(\d+:\d+)-(left|right|auto)$/.exec(cmd);
  if(move) {
    const change=write?commitFarmMove:shiftFarm;
    return change(s,move[1],move[2],move[3],{left:-1,right:1,auto:0}[move[4]],layout,write);
  }
  const result=farmOperation(s,cmd),p=s.hero;
  if(result && s.home.farmPins) s.home.farmPins=makeFarmScene()(s.home,selected);
  if(result && p.commission===6 && questHas(p,'crop')) {
    if(cmd.startsWith('farm-build-plot-')) questMark(p,'plot');
    if(cmd.startsWith('farm-start-carrot')) questMark(p,'plant');
  }
  return result;
}
function farmOperation(s,cmd) {
  const build=/^farm-build-([a-z]+)-(\d+:\d+)$/.exec(cmd);
  if(build) {
    const [,group,key]=build,h=s.home;
    if(farmLocked(s) || !Object.hasOwn(farmSites,group) || !validFarmBay(widths(s.elevator),key) ||
       h.farmSites?.[key]?.[group]) return '';
    h.farmSites={...h.farmSites};
    const site=h.farmSites[key]??={};
    site[group]=true;
    return '已建造'+farmSites[group].name+' · '+farmSites[group].activity+'空間 +1 格';
  }
  const match=/^farm-(start|collect|fresh)-([a-z]+)(-all)?$/.exec(cmd);
  if(!match || !Object.hasOwn(farmKinds,match[2])) return '';
  const [,op,id,all]=match,h=s.home,spec=farmKinds[id];
  const {locked,amount,harvest,fresh}=farmOrder(s,id);
  if(locked) return '';
  if(op==='fresh' || op==='collect' && !spec.item) {
    if(!fresh || all) return '';
    for(const [k,count] of Object.entries(spec.fresh)) storeIngredient(h,k,count*fresh);
    h.farm[id][0]-=fresh;
    return spec.name+'收成 · 鮮食已送入壁爐食材庫';
  }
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
