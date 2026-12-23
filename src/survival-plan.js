import { provisions, needRules, rationRules } from './provision-data.js';
import { inCabin, needSeconds, enjoyMeal } from './survival.js';
import { area } from './regions.js';
import { frontier } from './expedition.js';

const rationIds=Object.keys(provisions);
const rationKeys=['full','drink'];

// 只補背包缺少的類別，先找能兼顧兩項的單份餐點，同等時優先基本補給。
export function packPlan(s) {
  let missing=rationKeys.filter(k=>!rationIds.some(id=>s.hero[id]>0 && provisions[id][k]>=rationRules[k]));
  const take=[];
  if(inCabin(s)) {
    while(missing.length) {
      let best=null,count=0;
      for(const id of rationIds) {
        if(!s.home[id] || s.hero[id]>=Number.MAX_SAFE_INTEGER) continue;
        const covered=missing.filter(k=>provisions[id][k]>=rationRules[k]).length;
        if(covered>count) {best=id;count=covered;}
      }
      if(!best) break;
      take.push(best);
      missing=missing.filter(k=>provisions[best][k]<rationRules[k]);
    }
  }
  return {take,missing};
}

export function needPriority(n,s) {
  const t=needSeconds(n,s);
  return t.drink<=t.full?'drink':'full';
}

// 只推薦能補最先歸零項目的餐點。兩項都空時先找能同時補充的，否則先救一項。
export function suggestedMeal(s) {
  const p=s.hero,n=p.needs;
  if(Math.min(n.full,n.drink)>needRules.low) return null;
  const key=needPriority(n,s),both=!n.full && !n.drink;
  let best=null;
  for(const id of rationIds) {
    if(!p[id] && !(inCabin(s) && s.home[id])) continue;
    const item=provisions[id];
    if(!item[key] && !(both && item.full)) continue;
    const after={...n};
    enjoyMeal(after,item);
    const time=needSeconds(after,s),seconds=Math.min(time.full,time.drink);
    if(!best || seconds>best.seconds || (seconds===best.seconds && after[key]>best.after[key])) {
      best={id,after,seconds};
    }
  }
  return best;
}

// 限定當前區域已掉落的食物，略過主街已崩塌的區段。只提供方位，不保證路線安全。
export function localSupply(s) {
  const f=s.floor,p=s.hero,key=needPriority(p.needs,s);
  const edgeX=f.room<0?frontier(f):Infinity;
  let best=null;
  for(const o of area(f).loot) {
    if(o.x>edgeX || !provisions[o.type]?.[key]) continue;
    const dx=o.x-p.x,dy=o.y-p.y,distance=Math.hypot(dx,dy);
    if(!best || distance<best.distance) best={id:o.type,dx,dy,distance};
  }
  return best;
}
