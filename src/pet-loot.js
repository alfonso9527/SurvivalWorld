import { coopGain } from './coop-hooks.js';
import { petOf, petAllowed } from './partner-data.js';
import { BASE, drop } from './data.js';
import { area } from './regions.js';
import { ingredients } from './pantry.js';

// 只追加一次獨立抽取。兩份都能加倍，追加那份不再觸發追加。
export function petBundles(p,roll,random){
  const rate=petOf(p,0)?.rate??0;
  const one=roll();
  if(!rate)return one;
  const sum={};
  const append=items=>{
    const factor=random()<rate?2:1;
    for(const [k,n] of Object.entries(items))sum[k]=(sum[k]??0)+n*factor;
  };
  append(one);
  if(random()<rate)append(roll());
  return sum;
}
export function scatterLoot(z,x,items){
  for(const [k,n] of Object.entries(items))for(let i=0;i<n;i++)z.loot.push(drop(x,BASE,k));
}
export function petRejects(s,x,items){
  const b=s.hero.partners;
  for(const [k,n] of Object.entries(items))if(b.off.includes('get') || !petAllowed(b,0,k)){
    scatterLoot(area(s.floor),x,{[k]:n});delete items[k];
  }
}
export function bagFind(p,h,key){
  const fresh=Object.hasOwn(ingredients,key),coin=key==='coins';
  const bag=coin?h:fresh?(p.finds??={}):p,k=coin?'elevatorCoins':key;
  if(!Number.isSafeInteger((bag[k]??0)+1))return false;
  bag[k]=(bag[k]??0)+1;coopGain(p,key);return true;
}
