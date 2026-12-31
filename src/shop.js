import { payCoins, purchaseQuote } from './coins.js';
import { marketCatalog, shopHeld, deliverPurchase } from './catalog.js';
import { inProfession } from './progression.js';

// 比照手動提領，購買當下不會被艙內下一次自動入庫收回。先建立副本，寫入成功才套用。
export function purchasedBag(p,id,n=1) {
  const count=p[id]+n;
  if(!Number.isSafeInteger(n) || n<1 || !Number.isSafeInteger(p[id]) || p[id]<0 || !Number.isSafeInteger(count))return null;
  const next={...p,[id]:count};
  if(id!=='kits')next.keep={...p.keep,[id]:(p.keep[id]??0)+n};
  return next;
}

export function supplyQuote(s,page,id,quantity=1) {
  if(!Object.hasOwn(marketCatalog,id) || marketCatalog[id].page!==page) return null;
  const item=marketCatalog[id],h=s.home;
  const count=shopHeld(s.hero,id,item),destination='隨身背包';
  const q=purchaseQuote(h,count,item.price,quantity);
  let reason=q.reason;
  if(item.kind==='equipment'){
    q.max=count?0:Math.min(1,q.max);
    if(count)reason='已擁有';
    else if(quantity>1)reason='同款限持 1 件';
  }
  if(s.dead || s.travel) reason='暫時無法購買';
  else if(!inProfession(s.hero)) reason='就職後開放';
  return {...item,...q,count,destination,reason};
}

// 確認時重查單價、餘額及角色持有量。交易不計入探索入庫量。
export function buySupply(s,page,id,write,quantity=1) {
  const item=supplyQuote(s,page,id,quantity);
  if(!item || item.reason) return false;
  const home=payCoins(s.home,item.price);
  const hero=item.kind==='resource'?purchasedBag(s.hero,id,quantity):deliverPurchase(s.hero,id,item,quantity);
  if(!home || !hero || !write({...s,home,hero})) return false;
  s.home=home;
  Object.assign(s.hero,hero);
  return true;
}
