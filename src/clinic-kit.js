import { occupiedSlots, rackCapacity } from './warehouse.js';
import { courseFor, pendingLesson } from './course-progress.js';
import { GOODS } from './data.js';
import { DECK, deckLeft, fitsCabin } from './building.js';
import { unitInfo } from './grid.js';

// 收據跟著永久家園。兩份耗材只可在生活設備各使用一次，不能轉成庫存。
export function validClinicKit(h) {
  const kit=h.clinicKit;
  return kit===undefined || !!kit && typeof kit.clothes==='boolean' && typeof kit.body==='boolean';
}
export function clinicUsed(kit) {
  return Number(!kit.clothes)+Number(!kit.body);
}
export function clinicEligible(s) {
  const visit=s.hero.quests?.[5];
  if(s.home.clinicKit) return false;
  return visit?visit.done || s.hero.commission===5:!pendingLesson(s.hero,courseFor(5));
}

// 只試各層左端與原家具右側的空位。不移動玩家家具，不把設備懸在空中。
function clinicFurniture(c,h,type) {
  const w=GOODS[type].w/2;
  const item={type,id:'白露-'+type,x:0,...unitInfo({type})};
  for(let floor=0;floor<=c.decks.length;floor++) {
    const rise=floor*DECK;
    const edges=[deckLeft(c,floor)+20];
    for(const o of c.items) {
      if((o.rise||0)>=rise && (o.rise||0)<rise+GOODS[type].h) edges.push(o.x+GOODS[o.type].w/2+2);
    }
    for(const edge of edges.sort((a,b)=>a-b)) {
      const spot={...item,x:edge+w,rise};
      if(fitsCabin(c,spot)) {c.items.push(spot);return;}
    }
  }
  h.packed.push(item);
}
// 由接單或補領交易在副本上呼叫，與任務一起存檔。
export function deliverClinicKit(s) {
  if(!clinicEligible(s)) return false;
  const {home:h,elevator:c}=s;
  const room={...c,items:[...c.items]},home={...h,packed:[...h.packed]};
  for(const type of ['shower','washer'])clinicFurniture(room,home,type);
  if(occupiedSlots(home)>rackCapacity(home))return false;
  c.items=room.items;h.packed=home.packed;
  h.clinicKit={clothes:true,body:true};
  return true;
}
export function clinicLocation(s) {
  if(!s.home.clinicKit)return '倉庫空間不足，騰出位置後可至生活設備補領。';
  const packed=s.home.packed.filter(o=>o.id==='白露-'+o.type).map(o=>GOODS[o.type].name);
  return packed.length?packed.join('、')+'已收納，回艙開「自由建造」擺放。':'洗衣機與淋浴間已安置。';
}
