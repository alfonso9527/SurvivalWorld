import { coopGain } from './coop-hooks.js';
import { roomFor, cargoKey } from './warehouse.js';
import { isSupplyCase } from './supplies.js';
import { rearrangeFarm } from './farm-bays.js';
import { startPractice } from './practice.js';
import { BASE, GATE, GOODS } from './data.js';

// 上層由門側向左延伸。主艙與各層都以右邊界對齊，每間艙室共用相同的高度。
export const BAY=170;
export const DECK=170;
export const CLEAR=126;
export const baseWidth=h=>1+h.tier-h.decks.reduce((sum,n)=>sum+n,0);
export const widths=h=>[baseWidth(h),...h.decks];
export const deckLeft=(h,i=0)=>-((i?h.decks[i-1]:baseWidth(h))-1)*BAY;
// 直接核對間數與樓板支撐，避免為驗證一個排列而窮舉所有可能。
export function validLayout(plan,total) {
  if(!Array.isArray(plan) || !plan.length || !Number.isSafeInteger(total*BAY)) return false;
  let remaining=total,below=total;
  for(const n of plan) {
    if(!Number.isSafeInteger(n) || n<1 || n>below || n>remaining) return false;
    remaining-=n;below=n;
  }
  return remaining===0;
}
export const bottom=o=>BASE-(o.rise||0);
export const deckOf=o=>Math.floor((o.rise||0)/DECK);
export const footDeck=p=>Math.max(0,Math.floor((BASE-p.y+.01)/DECK));
export function layouts(total,max=total) {
  if(!total) return [[]];
  // 小型電梯沿用原來的完整清單，大型改用常見範本搭配手動輸入。
  if(total>10) return [[total],[total-1,1],[Math.ceil(total/2),Math.floor(total/2)]];
  const plans=[];
  for(let n=Math.min(total,max);n>0;n--) for(const tail of layouts(total-n,n)) plans.push([n,...tail]);
  return plans;
}
export function fitsCabin(h,item,skip=-1) {
  const d=GOODS[item.type],r=item.rise??0,i=deckOf(item);
  if(!d || isSupplyCase(item) || !Number.isFinite(item.x) || !Number.isFinite(r) || r<0 || i>h.decks.length) return false;
  if(r%DECK+d.h>CLEAR || item.x-d.w/2<deckLeft(h,i)+20 || item.x+d.w/2>GATE-14) return false;
  return !h.items.some((o,j)=>j!==skip && Math.abs(item.x-o.x)<(GOODS[o.type].w+d.w)/2+2 &&
    r<(o.rise||0)+GOODS[o.type].h && (o.rise||0)<r+d.h);
}
// 三種入艙方式共用同一判定。帶到門外再撿回的家產不算新家具。
export const fieldCargo=item=>item && item.x>=GATE && !item.packed && !item.crafted && !item.fromHome;
export function finishDelivery(s,item) {
  const p=s.hero;
  if(fieldCargo(item) && !isSupplyCase(item))coopGain(p,'prop:'+item.type);
  if(p.career.stage!=='haul' || isSupplyCase(item) || !fieldCargo(item)) return false;
  p.career.stage='loaded';
  startPractice(s);
  return true;
}
// 換人時，家園家具歸位或收納。尚未帶回的樓層物件不會自動入庫。
export function carryDestination(h,item) {
  if(!item) return null;
  // 門外落地後只剩家產標記，物件座標已不代表原來的艙內位置。
  if(item.packed || item.crafted || item.fromHome) return 'packed';
  if(item.x>=GATE) return null;
  return fitsCabin(h,item)?'items':'packed';
}
export function buildAllowed(s) {
  return !s.dead && !s.travel && s.floor.room===-1 && s.hero.x<=GATE-12;
}
export function reshape(s,plan) {
  if(!buildAllowed(s) || !validLayout(plan,s.elevator.tier+1)) return false;
  const temp={...s.elevator,decks:plan.slice(1)};
  if(s.elevator.items.some((o,i)=>!fitsCabin(temp,o,i))) return false;
  const hand=s.hero.carry;
  if(hand && hand.x<GATE && !hand.packed && !fitsCabin(temp,hand)) return false;
  if(s.floor.enemies.some(m=>m.x<deckLeft(temp)+22)) return false;
  if(s.home.lodging){
    const rooms=s.home.lodging.rooms;
    const relocated=rearrangeFarm(Object.fromEntries(rooms.map((r,i)=>[r.key,i])),widths(s.elevator),plan);
    for(const [key,i] of Object.entries(relocated)) rooms[i].key=key;
  }
  for(const field of ['farmSites','farmPins','farmAlign']) {
    if(s.home[field]) s.home[field]=rearrangeFarm(s.home[field],widths(s.elevator),plan);
  }
  s.elevator.decks=temp.decks;
  Object.assign(s.hero,{x:140,y:BASE,vx:0,vy:0,grounded:true});
  return true;
}
export function sourceItem(s,kind,index) {
  if(!Number.isInteger(index) || index<0) return;
  if(kind==='hand') return s.hero.carry;
  if(kind==='room') return s.elevator.items[index];
  if(kind==='packed') return s.home.packed[index];
}
import { unitInfo } from './grid.js';
export function arrange(s,kind,index,x,rise) {
  if(!buildAllowed(s)) return false;
  const h=s.elevator,src=sourceItem(s,kind,index);
  if(!src) return false;
  const item={type:src.type,id:src.id,x,rise,...unitInfo(src)};
  if(!fitsCabin(h,item,kind==='room'?index:-1)) return false;
  if(kind==='room') h.items[index]=item;
  else {
    if(kind==='hand') {
      finishDelivery(s,src);
      s.hero.carry=null;
    }
    else s.home.packed.splice(index,1);
    h.items.push(item);
  }
  return true;
}
export function putAway(s,index) {
  if(!buildAllowed(s) || !sourceItem(s,'room',index)) return false;
  if(!roomFor(s.home,cargoKey(s.elevator.items[index].type)))return false;
  s.home.packed.push(s.elevator.items.splice(index,1)[0]);
  return true;
}
