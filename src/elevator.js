import { newGrid, gridPower } from './grid.js';
import { emptyUtilities } from './domestic-data.js';
import { practiceTarget } from './practice.js';

// 電梯艙體與永久倉庫分開持有；角色、世界及運行狀態由各自系統結算。
export const CABIN_FIELDS=['decks','tier','items','armor','door','utilities','grid'];
export function newElevator() {
  return {grid:newGrid(),utilities:emptyUtilities(),decks:[],tier:0,items:[],armor:0,door:100};
}
export function migrateElevator(s) {
  const cabin=s.elevator??newElevator();
  for(const key of CABIN_FIELDS) {
    if(Object.hasOwn(s.home,key)) {cabin[key]=s.home[key];delete s.home[key];}
  }
  s.elevator=cabin;
}
export const stayRemaining=f=>Math.max(0,f.stay.required-f.stay.elapsed);
export const stayReady=f=>f.started && stayRemaining(f)<=1e-8;
// 免等資格跟著目前角色的交貨與練習進度，不改寫該層的計時或存檔。
export function meetsStay(s) {
  const f=s.floor;
  return stayReady(f) || (f.started && s.hero.career.stage==='loaded' && !practiceTarget(f));
}
export function advanceStay(f,dt) {
  if(f.started) f.stay.elapsed=Math.min(f.stay.required,f.stay.elapsed+dt);
}
export function stayLabel(f) {
  return !f.started?'首次開門後起算':stayReady(f)?'最低停留已滿':'還需停留 '+Math.ceil(stayRemaining(f))+' 秒';
}
export const cabinUpgrade=key=>key==='tier'||key==='armor';
export function departureReason(s,inCabin) {
  if(s.dead || s.travel) return '電梯目前無法出發';
  if(!inCabin) return '先回到電梯內';
  if(s.hero.carry) return '請先放下家具';
  if(!s.floor.started) return '首次開門後才開始計算最低停留時間';
  if(!meetsStay(s)) return '最低停留尚未結束，還需 '+Math.ceil(stayRemaining(s.floor))+' 秒';
  if(s.floor.open || s.floor.aperture>0) return '關好電梯門後再出發';
  if(!gridPower(s.elevator)) return '電梯停電 · 點停電提示手搖復電';
  return '';
}
