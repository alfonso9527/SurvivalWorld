import { validFarmBay } from './farm-bays.js';
import { widths } from './building.js';
import { farmKinds, farmSites } from './farm-data.js';
import { makeFarmScene } from './farm-scene.js';
import { inProfession } from './progression.js';
import { inside } from './physics.js';

export function relocationLocked(s) {
  return !!(s.dead || s.travel || !inProfession(s.hero) || !inside(s.hero) || s.floor.room!==-1);
}

// 僅記位置與畫面對應。收成、數量和進度仍只取自全家園批次。
export function validFarmPositions(h) {
  for(const [field,check] of [
    ['farmPins',(tile,g)=>tile && typeof tile==='object' && !Array.isArray(tile) &&
      (!Object.keys(tile).length || Object.hasOwn(farmKinds,tile.id) && farmKinds[tile.id].group===g &&
       Number.isInteger(tile.left) && tile.left>=0 && tile.left<=farmKinds[tile.id].trips)],
    ['farmAlign',side=>side===-1 || side===1]
  ]) {
    const data=h[field];
    if(data===undefined) continue;
    if(!data || typeof data!=='object' || Array.isArray(data)) return false;
    for(const [key,groups] of Object.entries(data)) {
      if(!Object.hasOwn(h.farmSites??{},key) || !groups || typeof groups!=='object' || Array.isArray(groups)) return false;
      for(const [g,value] of Object.entries(groups)) if(!Object.hasOwn(farmSites,g) || !h.farmSites[key][g] || !check(value,g)) return false;
    }
  }
  return true;
}
// 自由建造和農牧頁共用同一個提交點，未成功存檔時不移動設施。
export function commitFarmMove(s,group,from,to,side,layout,write) {
  const next={...s,home:structuredClone(s.home)};
  const msg=shiftFarm(next,group,from,to,side,layout);
  if(!msg)return '';
  if(!write(next))return '儲存失敗，已保留原有場地、物資與進度。';
  s.home=next.home;
  return msg;
}
export function shiftFarm(s,group,from,to,side=0,layout) {
  const h=s.home,sites=h.farmSites,plan=widths(s.elevator);
  if(relocationLocked(s) || !Object.hasOwn(farmSites,group) || !validFarmBay(plan,from) || !validFarmBay(plan,to) ||
    !sites?.[from]?.[group] || ![-1,0,1].includes(side) || (from===to && !side)) return '';
  const other=group==='plot'?'pen':'plot',name=farmSites[group].name;
  const align=h.farmAlign??={},next={...sites},pins=structuredClone(layout??makeFarmScene()(h));
  const swap=from!==to && !!sites[to]?.[group];
  const setSide=(key,value)=>{
    if(value) (align[key]??={})[group]=value;
    else if(align[key]) delete align[key][group];
    if(next[key]?.[other] && value) align[key][other]=-value;
    if(align[key] && !Object.keys(align[key]).length) delete align[key];
  };
  if(from!==to) {
    const tile=pins[from][group],old=align[from]?.[group],target=align[to]?.[group];
    if(swap) pins[from][group]=pins[to][group];
    else {
      next[from]={...sites[from]};delete next[from][group];delete pins[from][group];
      if(!Object.keys(next[from]).length) {delete next[from];delete pins[from];}
    }
    next[to]={...sites[to],[group]:true};
    (pins[to]??={})[group]=tile;
    setSide(from,swap?old:0);
    setSide(to,side || target || 0);
  } else setSide(from,side);
  h.farmSites=next;h.farmPins=pins;
  return name+(swap?'已交換位置':'已移動')+' · 生長進度保留';
}
