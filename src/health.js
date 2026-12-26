import { realHourMs } from './calendar.js';
import { ambientTemps } from './domestic-data.js';
import { inCabin } from './survival.js';
import { cabinStatus } from './wellness.js';

// 毫秒期限使用裝置時間，睡眠只累積實際遊玩秒數。除一小時與三小時外均為試玩值。
export const hourMs=realHourMs;
export const illnessNames={infection:'感染',poison:'中毒',fracture:'骨折'};
export function validHealth(a) {
  return !!a && Number.isFinite(a.awake) && a.awake>=0 && Number.isSafeInteger(a.antidotes) && a.antidotes>=0 &&
    Object.keys(illnessNames).every(k=>a[k]===null || Number.isSafeInteger(a[k]) && a[k]>=0) &&
    (a.zombie===undefined || a.zombie===true);
}
export function afflict(p,key,emit=()=>{},now=Date.now()) {
  const a=p.health;
  if(p.divine?.form || p.blood && key==='fracture' || !a || a[key]!==null || !Object.hasOwn(illnessNames,key)) return false;
  a[key]=now+(key==='fracture'?3:1)*hourMs;
  emit('ailment',illnessNames[key]+(key==='fracture'?'！三小時後無法行動，前往安全層':'！現實一小時內使用解毒劑，離線仍計時'));
  return true;
}
export function lethalCondition(p,now=Date.now()) {
  const a=p.health;
  if(!a) return '';
  const i=a.infection??Infinity,t=a.poison??Infinity;
  return now<Math.min(i,t)?'':i<=t?'infection':'poison';
}
export const immobile=(p,now=Date.now())=>!p.divine?.form && (p.health?.fracture??Infinity)<=now;
export const groundedByIllness=p=>!p.divine?.form && (!!p.condition?.ill || p.health?.poison!=null);
export const missRate=p=>Math.min(.6,Math.floor((p.health?.awake??0)/900)*.15);
export function bodyTemp(s) {
  return inCabin(s)?cabinStatus(s).temp:ambientTemps[s.floor.world.id]??24;
}
export function walkFactor(s,now=Date.now()) {
  if(s.hero.divine?.form || s.duel || s.floor.tutorial || s.floor.arena) return 1;
  const a=s.hero.health;
  const temp=s.floor.ventilated?bodyTemp(s):ambientTemps[s.floor.world.id]??24;
  const thermal=(temp<=12 || temp>=32) && !s.floor.protectedTrip ? .75:1;
  return thermal*(a?.fracture==null?1:Math.min(1,Math.max(0,(a.fracture-now)/(3*hourMs))));
}
// 頭像列優先顯示最早到期的致命病症，詳細面板沿用相同讀秒。
export function ailmentNotes(p,now=Date.now()) {
  const a=p.health,notes=[];
  const urgent=(a?.poison??Infinity)<(a?.infection??Infinity)?['poison','infection']:['infection','poison'];
  for(const key of [...urgent,'fracture']) {
    const name=illnessNames[key];
    if(a?.[key]==null) continue;
    const t=Math.max(0,Math.ceil((a[key]-now)/1000));
    const clock=[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':');
    notes.push(name+' '+(key==='fracture'&&!t?'無法行動':clock));
  }
  if(p.condition?.ill) notes.push('感冒 · 禁止外出');
  if(missRate(p)) notes.push('缺眠 · MISS '+Math.round(missRate(p)*100)+'%');
  return notes;
}
export function ailmentText(p,now=Date.now()) {
  return ailmentNotes(p,now).join('　');
}
