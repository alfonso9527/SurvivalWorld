import { lockedItem } from './partner-data.js';
import { portPeople, atPort, portTarget } from './plaza-data.js';
import { atHaven } from './haven-data.js';
import { inProfession } from './progression.js';
import { raidItems, raidPools } from './raid-gear.js';
import { capacity, stored, MATERIALS } from './workshop.js';
import { purchasedBag } from './shop.js';
import { coinBalance } from './coins.js';
import { BASE } from './data.js';

// 對方的庫存與收購量跟隨這座安全層。聊天只傳身分與交易意向，不能指定價格或直接加物品。
const portPrices={wood:[2,1],gear:[4,2],herb:[2,1],gem:[6,3]};
const portSwaps={wood:['herb',1],gear:['wood',2],herb:['wood',1],gem:['gear',2]};
const portLimits={buy:12,sell:12,swap:6,suit:1};
export const portName=key=>key==='elevatorCoins'?'電梯幣':MATERIALS[key]??raidItems[key]?.name;
export const portMember=id=>portPeople.find(o=>o.id===id);
const amount=(h,k)=>k==='elevatorCoins'?coinBalance(h):h[k];
export const portStock=(f,id,op)=>portLimits[op]-(f.market?.used[id+'-'+op]??0);
export function validPort(f) {
  if(!f) return false;
  if(f.market===undefined) return true;
  const m=f.market;
  if(!atHaven(f) || !m || !m.used || typeof m.used!=='object' || Array.isArray(m.used) ||
    !Number.isSafeInteger(m.rev) || m.rev<1) return false;
  let n=0;
  for(const [key,count] of Object.entries(m.used)) {
    const [id,op]=key.split('-');
    if(key!==id+'-'+op || !portMember(id) || !Object.hasOwn(portLimits,op) ||
      !Number.isInteger(count) || count<1 || count>portLimits[op]) return false;
    n+=count;
  }
  return n===m.rev;
}
export function portReady(s) {
  const p=s.hero,f=s.floor;
  return atPort(p) && atHaven(f) && f.started && !f.tutorial && f.room===-1 && inProfession(p) &&
    !s.dead && !s.travel && !s.duel && !p.carry;
}
function portAccess(s,o,channel) {
  if(!o || !portReady(s)) return false;
  return channel==='chat'?o.ai:channel==='street' && portTarget(s.hero,s.floor.elapsed,BASE)?.person===o.id;
}
// 只能用未穿戴的副本裝備交換同階同部位的其他套裝，不產生高階裝備。
export function portSpares(p) {
  const g=p.raidGear;
  if(!g) return [];
  const keys=[];
  for(const id of g.owned) {
    const item=raidItems[id];
    if(g.wear[item.slot]===id || lockedItem(p,id)) continue;
    for(const next of raidPools[item.tier]) {
      if(next.slot===item.slot && !g.owned.includes(next.id)) keys.push([item,next]);
    }
  }
  return keys;
}
export function portQuote(s,id,channel,op,qty=1,from='',to='') {
  const o=portMember(id);
  if(!portAccess(s,o,channel) || !Object.hasOwn(portLimits,op) || !Number.isSafeInteger(qty) || qty<1 || qty>12) return null;
  const f=s.floor,h=s.home,key=o.goods,coins='elevatorCoins';
  const [ask,bid]=portPrices[key],[other,units]=portSwaps[key];
  const limit=portStock(f,id,op);
  const q={id,channel,op,qty,n:f.n,owner:s.hero.id,rev:f.market?.rev??0,from,to,limit};
  let reason=qty>limit?(limit?'本層只剩 '+limit+' 份':'本層已額滿'):'';
  if(op==='suit') {
    if(qty!==1 || !portSpares(s.hero).some(([a,b])=>a.id===from && b.id===to)) return null;
    return {...q,give:from,take:to,pay:1,get:1,reason};
  }
  if(from!=='' || to!=='') return null;
  const [give,take,pay,get]=op==='buy'?[coins,key,ask*qty,qty]:op==='sell'?[key,coins,qty,bid*qty]:[other,key,units*qty,qty];
  const left=amount(h,give)-pay,right=amount(op==='buy'?s.hero:h,take)+get;
  if(!reason && (!Number.isSafeInteger(left) || left<0)) reason=portName(give)+'不足';
  if(!reason && (!Number.isSafeInteger(right) || right<0)) reason=portName(take)+'已達上限';
  if(!reason && op==='swap') {
    const next={...h,[give]:left,[take]:right};
    if(stored(next)>capacity(h) && stored(next)>stored(h)) reason='倉庫格已滿';
  }
  return {...q,give,take,pay,get,reason};
}
// 星港每筆最多十二份。換物可能需先交出整格才能放下新品，依實際報價由大往小核對。
export function portMaximum(s,id,channel,op) {
  if(!['buy','sell','swap'].includes(op))return 0;
  for(let n=portStock(s.floor,id,op);n>0;n--){
    const q=portQuote(s,id,channel,op,n);
    if(q && !q.reason)return n;
  }
  return 0;
}
export function settlePort(s,order,write) {
  if(!order || !Number.isInteger(order.qty)) return {error:'請重新詢價'};
  const {id,channel,op,qty,from,to}=order;
  const q=portQuote(s,id,channel,op,qty,from,to);
  if(!q || Object.keys(q).some(k=>q[k]!==order[k])) return {error:'交易條件已變更，請重新詢價'};
  if(q.reason) return {error:q.reason};
  const key=id+'-'+op,old=s.floor.market;
  const used={...old?.used,[key]:(old?.used[key]??0)+qty};
  const market={used,rev:q.rev+qty};
  const next={...s,floor:{...s.floor,market}};
  if(op==='suit') {
    const g=s.hero.raidGear;
    next.hero={...s.hero,raidGear:{...g,owned:g.owned.map(k=>k===from?to:k)}};
  } else {
    next.home={...s.home,[q.give]:amount(s.home,q.give)-q.pay};
    if(op==='buy') {
      next.hero=purchasedBag(s.hero,q.take,q.get);
      if(!next.hero)return {error:'持有數量已達上限'};
    } else next.home[q.take]=amount(s.home,q.take)+q.get;
  }
  if(!write(next)) return {error:'儲存失敗，物資、裝備及額度均未變動'};
  s.floor.market=market;s.home=next.home;
  if(next.hero!==s.hero)Object.assign(s.hero,next.hero);
  return {message:'和'+portMember(id).name+'成交，交出'+portName(q.give)+' ×'+q.pay+(op==='buy'?'，隨身背包收到':'，收到')+portName(q.take)+' ×'+q.get};
}
