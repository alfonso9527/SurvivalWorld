import { havenNumber, havenProfile } from './haven-data.js';
import { worldProfiles, drawDestination, nextStop, worldById } from './destinations.js';
// 停留時間與崩塌條件均非正式平衡數值。
export const TRIAL_STAY=30;
export function selectWorld(n,context={},policy) {
  if(havenNumber(n) && !context.destination) return {...havenProfile,visit:(context.previousWorld?.visit??0)+1,region:1};
  if(policy) return policy(n,context);
  const {destination,previousWorld}=context;
  if(destination) return {...worldById(destination.id),visit:destination.visit,region:destination.region};
  const profile=n===1?worldProfiles[0]:drawDestination(context);
  return {...profile,...nextStop(previousWorld,profile)};
}
export function configureWorld(f,profile) {
  f.world={id:profile.id,visit:profile.visit??1,region:profile.region??1,collapse:{kind:profile.limit===null?'none':'timed',outer:profile.outer,inner:profile.inner}};
  f.limit=profile.limit;
  f.stay={required:profile.stay??TRIAL_STAY,elapsed:0};
  return f;
}
// 舊世界保留原來的總時間、事件、崩塌速度與已生成地圖，不重新抽取。
export function migrateWorld(f,entry) {
  configureWorld(f,{id:worldProfiles[f.theme].id,limit:f.limit,outer:f.end===entry?0:100,inner:45});
  f.stay.elapsed=f.started?Math.min(f.stay.required,Math.max(0,f.elapsed)):0;
}
export function validWorld(f) {
  const c=f.world?.collapse,st=f.stay;
  return typeof f.world?.id==='string' && !!f.world.id && !!c &&
    (c.kind==='none'?f.limit===null && c.outer===0 && c.inner===0:
      c.kind==='timed' && Number.isFinite(f.limit) && f.limit>0 &&
      Number.isFinite(c.outer) && c.outer>=0 && Number.isFinite(c.inner) && c.inner>0 && c.outer+c.inner<=f.limit) &&
    Number.isFinite(f.elapsed) && f.elapsed>=0 && (f.limit===null || f.elapsed<=f.limit) &&
    typeof f.started==='boolean' && !!st && Number.isFinite(st.required) && st.required>=0 &&
    Number.isFinite(st.elapsed) && st.elapsed>=0 && st.elapsed<=st.required && st.elapsed<=f.elapsed+1e-8 &&
    (f.started || (st.elapsed===0 && f.elapsed===0));
}
export const collapseRemaining=f=>f.limit===null?Infinity:Math.max(0,f.limit-f.elapsed);
export const collapseDuration=f=>f.world.collapse.outer+f.world.collapse.inner;
export const collapsing=f=>f.started && f.limit!==null && collapseRemaining(f)<=collapseDuration(f);
export const collapsed=f=>f.started && f.limit!==null && collapseRemaining(f)===0;
export function worldFrontier(f,entry) {
  if(!f.started || f.limit===null) return f.end;
  const left=collapseRemaining(f),{outer,inner}=f.world.collapse;
  if(left<=inner) return entry*left/inner;
  return outer?entry+(f.end-entry)*Math.min(1,(left-inner)/outer):f.end;
}
// 反推邊界抵達指定通道的時間，入口內外的收縮速度不同。
export function passageSeconds(f,entry,x) {
  if(!f.started || f.limit===null) return Infinity;
  const {outer,inner}=f.world.collapse;
  const remainingAtExit=x<=entry?inner*x/entry:inner+outer*(x-entry)/(f.end-entry);
  return Math.max(0,collapseRemaining(f)-remainingAtExit);
}
export function advanceWorld(f,dt) {
  if(!f.started) return;
  f.elapsed=f.limit===null?f.elapsed+dt:Math.min(f.limit,f.elapsed+dt);
}
