import { petOf } from './partner-data.js';
import { startingMood } from './provision-data.js';
import { luckOf } from './attributes.js';

// 所有係數均為試玩值，每一單位代表萬分之一。僅受機率的自然邊界限制。
const luckRates={critical:12,drop:15,chest:25,event:15,floor:12};
export const criticalFactor=2;
export const chanceFromLuck=(p,kind)=>Math.min(10000,luckOf(p)*luckRates[kind]);
// 心情係數暫供試玩。只在命中和開箱時合算，不改寫幸運或其他判定。
export function effectiveChance(p,kind) {
  if(kind==='chest') return Math.min(10000,(luckOf(p)+p.needs.mood)*luckRates.chest*(1+(petOf(p,0)?.rate??0)));
  const base=chanceFromLuck(p,kind);
  if(kind==='drop')return Math.min(10000,base*(1+(petOf(p,0)?.rate??0)));
  if(kind==='critical') return Math.min(10000,base+Math.max(0,p.needs.mood-startingMood)*10);
  return base;
}
export const luckyRoll=(p,kind,random)=>random()<effectiveChance(p,kind)/10000;
export const chanceText=(p,kind)=>(effectiveChance(p,kind)/100).toFixed(2)+'%';
export const rareGems=2;

// 各門檻代表「至少 C、B、A、S、SS、SSS」。提高上尾機率，保留各種類的最低階。
// 當低階區間耗盡，較高門檻的機率仍可成長，直到全部落在最高階。
const gradeSteps=[0,12,20,24,18,12,6];
export function rollRarity(row,min,luck,random) {
  const roll=random();
  let upper=0;
  for(let i=row.length-1;i>0;i--) {
    upper+=row[i]*100;
    if(roll>=(10000-upper-luck*gradeSteps[min+i])/10000) return min+i;
  }
  return min;
}
export function useInitialGrade(p) {
  const a=p.attributes;
  return p.career.stage==='talent' && !p.traits.length && a.free>0 && a.spent.luk===a.free;
}
