import { coinBalance, payCoins, validCoins } from './coins.js';
import { supplies } from './shop-data.js';
import { inProfession } from './progression.js';
import { MATERIALS, RECIPES, stored, capacity } from './workshop.js';

export function supplyQuote(s,page,id) {
  if(!Object.hasOwn(supplies,id) || supplies[id].page!==page) return null;
  const item=supplies[id],h=s.home;
  const name=id==='kits'?RECIPES.kits[0]:MATERIALS[id];
  const count=id==='kits'?s.hero.kits:h[id];
  const destination=id==='kits'?'隨身背包':page==='materials'?'電梯箱材料格':'電梯箱';
  let reason='';
  if(s.dead || s.travel) reason='暫時無法購買';
  else if(!inProfession(s.hero)) reason='就職後開放';
  else if(!Number.isSafeInteger(count) || count<0 || count>=Number.MAX_SAFE_INTEGER) reason='數量已達上限';
  else if(page==='materials' && stored(h)>=capacity(h)) reason='電梯箱材料格已滿';
  else if(!validCoins(h) || coinBalance(h)<item.price) reason='電梯幣不足';
  return {...item,name,count,destination,reason};
}

// 確認時重查單價、持有量及倉容。交易不計入探索入庫量。
export function buySupply(s,page,id,write) {
  const item=supplyQuote(s,page,id);
  if(!item || item.reason) return false;
  const home=payCoins(s.home,item.price);
  if(!home) return false;
  const next={...s,home};
  if(id==='kits') next.hero={...s.hero,kits:item.count+1};
  else home[id]=item.count+1;
  if(!write(next)) return false;
  Object.assign(s,next);
  return true;
}
