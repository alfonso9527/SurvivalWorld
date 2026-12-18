import { luckOf } from './attributes.js';

// 所有係數均為試玩值，每一單位代表萬分之一。僅受機率的自然邊界限制。
const luckRates={critical:12,drop:15,chest:25,event:15,floor:12};
export const criticalFactor=2;
export const chanceFromLuck=(p,kind)=>Math.min(10000,luckOf(p)*luckRates[kind]);
export const luckyRoll=(p,kind,random)=>random()<chanceFromLuck(p,kind)/10000;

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
