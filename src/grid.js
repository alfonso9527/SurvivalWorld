import { lifeRules, homeDevices } from './domestic-data.js';

// 艙內基本照明及驅動使用內建電池，耗盡後由已連接的家電電源接手。導航另計。
export const newGrid=()=>({reserve:6,auto:false,dirtyWater:0});
export const deviceGrades=['老舊','家用','精良','商用','異界'];
export const maxLife=o=>[6,12,18,24,36][o.grade??1];
export function applianceCost(c,type) {
  const grade=installedUnit(c,type)?.grade??1;
  return grade===4?0:grade===0?2:1;
}
export const works=o=>o.life!==0;
export const deviceLife=o=>o.life??maxLife(o);
export const installedUnit=(c,type)=>c.items.filter(o=>o.type===type && works(o)).sort((a,b)=>(b.grade??1)-(a.grade??1))[0];
export function worn(o) {
  if(o && works(o) && Object.hasOwn(homeDevices,o.type)) o.life=deviceLife(o)-1;
}
export function unitInfo(o) {
  if(!o || !Object.hasOwn(homeDevices,o.type)) return {};
  return {grade:o.grade??1,life:deviceLife(o)};
}
export function gradeFloor(f) {
  let i=0;
  for(const z of [f,...f.rooms]) for(const o of z.objects) {
    if(!Object.hasOwn(homeDevices,o.type)) continue;
    const n=(f.n*31+f.world.visit*13+(++i)*19+Math.round(o.x))%100;
    o.grade=n<20?0:n<72?1:n<90?2:n<98?3:4;
  }
}
export function gridPower(c) {
  const u=c.utilities;
  return (c.grid?.reserve??6)+(u?.supply && installedUnit(c,'generator')?u.supply:0)+(u?.battery && installedUnit(c,'battery')?u.battery:0);
}
export function drawDrive(c) {
  if(!gridPower(c)) return false;
  const g=c.grid??=newGrid();
  if(g.reserve) g.reserve--;
  else if(c.utilities.supply && installedUnit(c,'generator')) c.utilities.supply--;
  else c.utilities.battery--;
  return true;
}
export function autoUtilities(s) {
  const c=s.elevator,h=s.home,u=c.utilities,g=c.grid;
  if(!g?.auto) return;
  const gen=installedUnit(c,'generator'),cell=installedUnit(c,'battery');
  if(gen && cell && deviceLife(cell)>1 && u.supply) {
    const n=Math.min(u.supply,lifeRules.capacity-u.battery);
    u.battery+=n;u.supply-=n;
    if(n) worn(cell);
  }
  if(gen && !u.supply && h.wood && deviceLife(gen)>1) {
    h.wood--;u.supply=lifeRules.buffer;worn(gen);
  }
  const tap=installedUnit(c,'cooler');
  if(tap && h.water && u.tank<lifeRules.tank && deviceLife(tap)>1) {
    const n=Math.min(h.water,lifeRules.tank-u.tank);
    h.water-=n;u.tank+=n;worn(tap);
  }
}
export function validGrid(c,f) {
  const g=c.grid;
  return !!g && Number.isInteger(g.reserve) && g.reserve>=0 && g.reserve<=6 && typeof g.auto==='boolean' &&
    Number.isSafeInteger(g.dirtyWater) && g.dirtyWater>=0 &&
    (f.traded===undefined || typeof f.traded==='boolean') &&
    (f.protectedTrip===undefined || typeof f.protectedTrip==='boolean');
}
export function validUnit(o) {
  return (o.grade===undefined || Number.isInteger(o.grade) && o.grade>=0 && o.grade<=4) &&
    (o.life===undefined || Number.isInteger(o.life) && o.life>=0 && o.life<=maxLife(o));
}
