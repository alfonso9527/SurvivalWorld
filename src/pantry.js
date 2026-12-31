import { roomFor, batchSize } from './warehouse.js';
import { cooling } from './expiry.js';
// 生鮮按剩餘保鮮刻度分批，常溫每趟消耗兩格，安置冰箱只消耗一格。試玩值。
export const ingredients={
  carrot:'胡蘿蔔',egg:'雞蛋',chicken:'雞肉',fish:'生魚',flour:'麵粉',milk:'牛奶',meat:'生肉',raw:'生水'
};
export const shelfLife=6;
export const perishable=id=>id!=='flour' && id!=='raw';
export const chilled=s=>cooling(s).cold;
export const stockOf=(h,k)=>Object.hasOwn(ingredients,k)?(h.pantry?.[k]??[]).reduce((a,b)=>a+b,0):h[k];
export function validPantry(p,h) {
  const valid=(obj,check)=>obj===undefined || !!obj && typeof obj==='object' && !Array.isArray(obj) &&
    Object.entries(obj).every(([id,x])=>Object.hasOwn(ingredients,id) && check(x,id));
  const count=x=>Number.isSafeInteger(x) && x>=0;
  const batches=obj=>valid(obj,(batch,id)=>Array.isArray(batch) &&
    batch.length===(perishable(id)?shelfLife:1) && batch.every(count) && count(batchSize(batch)));
  return valid(p.finds,count) && batches(h.pantry) && batches(p.cargo) &&
    Object.keys(ingredients).every(k=>count(batchSize(p.cargo?.[k])+(p.finds?.[k]??0))) &&
    (h.spoiled===undefined || count(h.spoiled));
}
export function storeIngredient(h,id,n) {
  if(!Object.hasOwn(ingredients,id) || !Number.isSafeInteger(n) || n<=0 || roomFor(h,id)<n) return false;
  const batch=(h.pantry??={})[id]??=Array(perishable(id)?shelfLife:1).fill(0);
  batch[batch.length-1]+=n;
  return true;
}
export function spendIngredient(h,id,n) {
  if(!Object.hasOwn(ingredients,id)) {h[id]-=n;return;}
  const batch=h.pantry[id];
  for(let i=0;i<batch.length && n;i++) {
    const take=Math.min(batch[i],n);
    batch[i]-=take;n-=take;
  }
}
export function depositFinds(p,h) {
  if(!p.finds) return 0;
  let total=0;
  for(const [k,n] of Object.entries(p.finds)) {
    const amount=Math.min(roomFor(h,k),n);
    if(!amount || !storeIngredient(h,k,amount)) continue;
    total+=amount;
    if(n===amount)delete p.finds[k];
    else p.finds[k]-=amount;
  }
  if(!Object.keys(p.finds).length) delete p.finds;
  return total;
}
export function agePantry(s) {
  const loss=cooling(s).loss,h=s.home;
  let expired=0;
  for(const [stock,steps] of [[h.pantry,loss],[s.hero?.cargo,2]]) for(const [id,batch] of Object.entries(stock??{})) {
    if(!perishable(id)) continue;
    for(let i=0;i<steps;i++) {expired+=batch.shift();batch.push(0);}
  }
  if(expired) h.spoiled=Math.min(Number.MAX_SAFE_INTEGER,(h.spoiled??0)+expired);
  return expired;
}
export function pantryText(s) {
  const parts=[],h=s.home,loss=cooling(s).loss;
  for(const [id,name] of Object.entries(ingredients)) {
    const n=stockOf(h,id);
    if(!n) continue;
    const turns=Math.ceil((h.pantry[id].findIndex(v=>v>0)+1)/loss);
    parts.push(name+' × '+n+(perishable(id)?loss?'（'+turns+' 趟）':'（凍結）':''));
  }
  return parts.join('　')||'尚無食材';
}
