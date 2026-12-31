import { coinBalance, payCoins, validCoins } from './coins.js';
import { supplies } from './shop-data.js';
import { inProfession } from './progression.js';
import { MATERIALS, RECIPES } from './workshop.js';

// 比照手動提領，購買當下不會被艙內下一次自動入庫收回。先建立副本，寫入成功才套用。
export function purchasedBag(p,id,n=1) {
  const count=p[id]+n;
  if(!Number.isSafeInteger(n) || n<1 || !Number.isSafeInteger(p[id]) || p[id]<0 || !Number.isSafeInteger(count))return null;
  const next={...p,[id]:count};
  if(id!=='kits')next.keep={...p.keep,[id]:(p.keep[id]??0)+n};
  return next;
}

export function supplyQuote(s,page,id) {
  if(!Object.hasOwn(supplies,id) || supplies[id].page!==page) return null;
  const item=supplies[id],h=s.home;
  const name=id==='kits'?RECIPES.kits[0]:MATERIALS[id];
  const count=s.hero[id],destination='隨身背包';
  let reason='';
  if(s.dead || s.travel) reason='暫時無法購買';
  else if(!inProfession(s.hero)) reason='就職後開放';
  else if(!Number.isSafeInteger(count) || count<0 || count>=Number.MAX_SAFE_INTEGER) reason='數量已達上限';
  else if(!validCoins(h) || coinBalance(h)<item.price) reason='電梯幣不足';
  return {...item,name,count,destination,reason};
}

// 確認時重查單價、餘額及角色持有量。交易不計入探索入庫量。
export function buySupply(s,page,id,write) {
  const item=supplyQuote(s,page,id);
  if(!item || item.reason) return false;
  const home=payCoins(s.home,item.price);
  const hero=purchasedBag(s.hero,id);
  if(!home || !hero || !write({...s,home,hero})) return false;
  s.home=home;
  Object.assign(s.hero,hero);
  return true;
}
