import { provisions, freshMeals } from './provision-data.js';
import { installedUnit, gridPower, worn } from './grid.js';

// 同剩餘期限合併，沒有批次紀錄的現有份數視為新鮮。搬入、提領與吃掉都先取最早到期者。
const shortLife=new Set([...Object.keys(freshMeals),'stew','roast','burger','riceball','hotdog','sandwich']);
export function validBatches(bag) {
  const batches=bag.dated;
  return batches===undefined || !!batches && typeof batches==='object' && !Array.isArray(batches) &&
    Object.entries(batches).every(([k,arr])=>shortLife.has(k) && Array.isArray(arr) && arr.length===6 &&
      arr.every(n=>Number.isSafeInteger(n) && n>=0) && arr.reduce((a,b)=>a+b,0)<=bag[k]);
}
function batches(bag,k) {
  const a=[...(bag.dated?.[k]??[0,0,0,0,0,0])];
  a[5]+=bag[k]-a.reduce((x,y)=>x+y,0);
  return a;
}
export function moveBatch(from,to,k,n) {
  if(!n || !shortLife.has(k) || !from.dated?.[k]) return;
  const a=batches(from,k),b=to?batches(to,k):null;
  for(let i=0;i<6 && n;i++) {
    const take=Math.min(a[i],n);
    a[i]-=take;n-=take;
    if(b) b[i]+=take;
  }
  from.dated={...from.dated,[k]:a};
  if(to) to.dated={...to.dated,[k]:b};
}
export function cooling(s) {
  const o=installedUnit(s.elevator,'fridge'),level=o?.grade??1;
  const cold=!!o && (level===4 || !!gridPower(s.elevator));
  return {o,cold,loss:cold?level===4?0:1:2,space:cold?[4,12,20,36,60][level]:0};
}
export function ageMeals(s) {
  const {o,cold,loss,space}=cooling(s);
  let slots=space,expired=0;
  // 優先冷藏剩餘保鮮刻度最短的熟食，背包不冷藏。
  for(const bag of [s.home,s.hero]) {
    const entries=[...shortLife].filter(k=>bag[k]>0).map(k=>[k,batches(bag,k),Array(6).fill(0)]);
    for(let i=0;i<6;i++) for(const [k,a,b] of entries) {
      const chilled=bag===s.home?Math.min(slots,a[i]):0;
      slots-=chilled;
      for(const [qty,cost] of [[chilled,loss],[a[i]-chilled,2]]) {
        if(i>=cost) b[i-cost]+=qty;
        else {
          expired+=qty;bag[k]-=qty;
          if(bag.keep?.[k]) bag.keep[k]=Math.min(bag.keep[k],bag[k]);
        }
      }
    }
    for(const [k,,b] of entries) (bag.dated??={})[k]=b;
  }
  if(cold && (slots<space || Object.entries(s.home.pantry??{}).some(([k,a])=>a.length>1 && a.some(Boolean)))) worn(o);
  if(expired) s.home.spoiled=Math.min(Number.MAX_SAFE_INTEGER,(s.home.spoiled??0)+expired);
  return expired;
}
export function mealDates(s) {
  const labels=[];
  for(const bag of [s.home,s.hero]) for(const k of shortLife) if(bag[k]) {
    const v=batches(bag,k).findIndex(n=>n>0)+1;
    labels.push((bag===s.hero?'隨身':'庫存')+provisions[k].name+' × '+bag[k]+'（最快 '+Math.ceil(v/2)+' 趟）');
  }
  return labels.join('、')||'暫無易腐餐點';
}
