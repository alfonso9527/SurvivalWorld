// 樓號跟著電梯。回訪只交換場景，不複製角色、電梯、家園或當前場上的物資。
import { archiveScene, restoreScene, checkScene } from './stop-storage.js';
import { eventPeriod } from './regions.js';
import { havenNumber } from './haven-data.js';
import { inProfession } from './progression.js';
import { collapsed, advanceWorld } from './world.js';
import { disasterOf } from './disaster-data.js';

export const nextFloorNumber=s=>(s.itinerary?.top??s.floor.n)+1;
const oldStopLimit=s=>s.itinerary?.legacy??s.floor.n-1;
const savedStop=(s,n)=>s.itinerary?.stops.find(f=>f.n===n);
export function canRevisit(s,n) {
  if(!Number.isSafeInteger(n) || n<1 || n===s.floor.n || n>=nextFloorNumber(s)) return false;
  const f=savedStop(s,n);
  return f?f.packed!==undefined || f.started && !collapsed(f):havenNumber(n) && n<=oldStopLimit(s);
}
// 舊存檔只能由進度推回固定商街，無法重建已探索的一般地圖。舊商街不再發登記獎勵。
export function availableStops(s) {
  const stops=(s.itinerary?.stops??[]).filter(f=>!collapsed(f));
  const seen=new Set([s.floor.n,...stops.map(f=>f.n)]);
  for(let n=11;n<=oldStopLimit(s);n+=10) if(!seen.has(n)) stops.push({n,legacy:true,limit:null,world:{id:'haven'}});
  return stops.sort((a,b)=>b.n-a.n);
}
export function advancePast(s,dt) {
  const stops=s.itinerary?.stops;
  if(!stops) return;
  for(let i=stops.length-1;i>=0;i--) {
    const f=stops[i];
    if(f.limit===null) continue;
    advanceWorld(f,dt);
    // 電梯已離開的時段不積壓襲擊或物資事件，避免回去時連續補觸發。
    f.ev=Math.max(f.ev,Math.min(f.events.length,Math.floor(f.elapsed/eventPeriod)));
    if(collapsed(f)) stops.splice(i,1);
  }
}
// 入站才交接，運行中存檔仍指向唯一的原樓層。跟進電梯的敵人由入站流程接手。
export function exchangeFloor(s,next,intruders,returnTo) {
  const f=s.floor;
  const log=s.itinerary??={top:f.n,legacy:f.n-1,stops:[]};
  if(returnTo!==undefined) {
    const i=log.stops.findIndex(o=>o.n===returnTo);
    if(i>=0) next=restoreScene(log.stops.splice(i,1)[0]);
  } else log.top=next.n;
  if(f.started && !collapsed(f) && !f.arena) {
    // 死亡接替也可保留世界，但新角色仍需先完成首趟。
    f.room=-1;f.open=false;f.aperture=0;
    f.enemies=f.enemies.filter(m=>!intruders.includes(m));
    // 首趟結束後不重播教學。重新創角時暫存的怪物也跟隨原場景。
    if(f.tutorial && (f.disaster || !disasterOf(f.world.id))) {
      delete f.tutorial;
      for(const zone of [f,...f.rooms]) if(zone.resting) {
        zone.enemies.push(...zone.resting);
        delete zone.resting;
      }
    }
    log.stops.push(archiveScene(f));
  }
  return next;
}

export function validItinerary(s,check) {
  const log=s.itinerary;
  if(log===undefined) return true;
  if(!log || !Number.isSafeInteger(log.top) || log.top<s.floor.n ||
     !Number.isSafeInteger(log.legacy) || log.legacy<0 || log.legacy>=log.top || !Array.isArray(log.stops)) return false;
  const seen=new Set([s.floor.n]);
  return log.stops.every(f=>{
    if(!f || seen.has(f.n) || f.n>log.top || !checkScene(f,o=>o.started && o.room===-1 &&
       o.open===false && o.aperture===0 && !o.arena && check(o) && !collapsed(o))) return false;
    seen.add(f.n);
    return true;
  });
}
export function validReturn(s,d) {
  return Object.keys(d).length===1 && inProfession(s.hero) && !s.hero.carry && !s.hero.guild &&
    s.floor.started && !collapsed(s.floor) && !s.floor.open && s.floor.aperture===0 && s.floor.room===-1 && canRevisit(s,d.returnFloor);
}
