import { heroLifeLimit } from './hero-life.js';
// 出生值和配點分開保存，尚未投入的點數由等級推算，避免重複領取。
export const abilityNames={str:'力量',agi:'敏捷',vit:'體質',int:'智力',spr:'精神',luk:'幸運'};
export const abilityKeys=Object.keys(abilityNames);
const abilityRecord=fn=>Object.fromEntries(abilityKeys.map(k=>[k,fn(k)]));
export function rollAttributes(random=Math.random) {
  const roll=()=>1+Math.floor(random()*30);
  return {base:abilityRecord(roll),free:roll(),spent:abilityRecord(()=>0)};
}
// 舊快照使用同一份資料時，跨分頁及重新載入會得到一致的初值。
export function legacyAttributes(raw) {
  let seed=2166136261;
  for(let i=0;i<raw.length;i++) seed=Math.imul(seed^raw.charCodeAt(i),16777619);
  return rollAttributes(()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296));
}
export const attributeValue=(p,key)=>p.attributes.base[key]+p.attributes.spent[key];
export const luckOf=p=>attributeValue(p,'luk');
// 目前只提供基礎階段，每次升級獲得五點。轉職和升階不在此模組結算。
const pointsPerLevel=5;
export const pointBudget=p=>p.attributes.free+pointsPerLevel*(p.rank-1);
export const pointsLeft=p=>pointBudget(p)-abilityKeys.reduce((n,k)=>n+p.attributes.spent[k],0);
export const levelNotice=p=>'升至 Lv.'+p.rank+'　可分配 '+pointsLeft(p)+' 點';
export function validAttributes(p) {
  const a=p.attributes;
  const fields=(o,min,max)=>!!o && !Array.isArray(o) && Object.keys(o).length===abilityKeys.length &&
    abilityKeys.every(k=>Object.hasOwn(o,k) && Number.isSafeInteger(o[k]) && o[k]>=min && o[k]<=max);
  return !!a && Number.isSafeInteger(p.rank) && p.rank>0 && Number.isInteger(a.free) && a.free>=1 && a.free<=30 &&
    Number.isSafeInteger(pointBudget(p)) && fields(a.base,1,30) && fields(a.spent,0,pointBudget(p)) && pointsLeft(p)>=0;
}
// 免費調整只撤回草稿。洗點預覽另以投入全零的角色計算，付款前不寫回本人。
export function adjustAttributes(p,draft,key,op,amount=1) {
  if(!validAttributes(p)) return null;
  const floor=p.career.stage==='talent'?abilityRecord(()=>0):p.attributes.spent;
  const candidate={...p,attributes:draft};
  if(!draft || draft.base!==p.attributes.base || draft.free!==p.attributes.free ||
    !validAttributes(candidate) || abilityKeys.some(k=>draft.spent[k]<floor[k])) return null;
  if(op==='reset') return {...draft,spent:{...floor}};
  if(!Object.hasOwn(abilityNames,key) || !Number.isSafeInteger(amount) || amount<=0) return null;
  const left=pointsLeft(candidate);
  const delta=op==='more'?Math.min(amount,left):op==='less'?-Math.min(amount,draft.spent[key]-floor[key]):op==='max'?left:0;
  if(!delta || delta>left || draft.spent[key]+delta<floor[key]) return null;
  return {...draft,spent:{...draft.spent,[key]:draft.spent[key]+delta}};
}
export function commitAttributes(s,draft,write) {
  const p=s.hero,a=p.attributes;
  if(s.dead || s.duel || p.duel || s.travel || !['haul','loaded','play'].includes(p.career.stage) || !draft ||
    draft.free!==a.free || draft.base!==a.base) return false;
  const hero={...p,attributes:draft};
  if(!validAttributes(hero) || pointsLeft(hero)>=pointsLeft(p) ||
    abilityKeys.some(k=>draft.spent[k]<a.spent[k])) return false;
  // 上限與生命差額跟著草稿一次寫入。保留戰鬥中的角色、劍心與箭意物件。
  if((p.legion || p.blood || p.assassin || p.bow || p.swordplay) && draft.spent.vit!==a.spent.vit) {
    hero.max=heroLifeLimit(hero);
    if(hero.hp>0) hero.hp+=hero.max-p.max;
  }
  if(!write({...s,hero})) return false;
  Object.assign(p,{attributes:draft,hp:hero.hp,max:hero.max});
  return true;
}
