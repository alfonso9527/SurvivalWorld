import { moveBatch } from './expiry.js';
import { stockOf, spendIngredient } from './pantry.js';
import { farmKinds } from './farm-data.js';
import { inCabin } from './survival.js';
import { coinBalance } from './coins.js';
import { collapsing } from './world.js';

// 根據已抽出的世界位置選台，不影響掉落亂數，讀檔仍是同一通廣播。
const broadcasts=[
  {speaker:'白露醫師',line:'這裡是星燈醫院。急診室的燈快熄了，能分我們一些木柴嗎？我會把解毒劑放進輸送箱。',
    offer:'木材 2 換解毒劑 1',pay:'wood',cost:2,get:'antidotes',gain:1},
  {speaker:'商人梨安',line:'轉角還有幾個倖存者等著吃飯。你那裡有熱湯嗎？這趟我用電梯幣收。',
    offer:'暖胃燉湯 1 換電梯幣 4',pay:'stew',cost:1,get:'elevatorCoins',gain:4},
  {speaker:'鐵叔',line:'我拆了台老電車，手上有多餘的零件。這裡的水有股怪味，能換瓶乾淨的嗎？',
    offer:'水 1 換零件 2',pay:'water',cost:1,get:'gear',gain:2}
];
export function radioOffer(s) {
  const f=s.floor;
  if(f.traded || f.tutorial || f.arena || s.hero.career.stage!=='play' || !inCabin(s) || collapsing(f)) return null;
  const index=(f.n+f.world.visit+f.world.region+f.world.id.length)%6;
  return broadcasts[index]??null;
}
// 堆肥和加餵只加速一格，同步搬移過的場地提示。
function speedFarmBatch(h,id,batch,index) {
  batch[index]--;batch[index-1]++;
  if(!h.farmPins)return;
  const tile=Object.values(h.farmPins).map(g=>g[farmKinds[id].group]).find(t=>t?.id===id && t.left===index);
  if(tile)tile.left--;
}
export function campOptions(s,add) {
  const h=s.home,f=s.floor,p=s.hero;
  const offer=radioOffer(s);
  if(offer) {
    const {pay,cost,get,gain}=offer;
    const dest=get==='antidotes'?p.health:h;
    const balance=get==='elevatorCoins'?coinBalance(h):dest[get];
    add('trade',offer.offer,h[pay]<cost?'庫存不足':!Number.isSafeInteger(balance+gain)?'已滿':'',()=>{
      moveBatch(h,null,pay,cost);h[pay]-=cost;dest[get]=balance+gain;f.traded=true;
    });
  }
  if(h.hearth!==undefined && (p.condition.ill || p.condition.fatigue || p.needs.full<100 || p.needs.drink<100)) {
    add('broth','現煮藥草雞湯 · 雞肉、藥草、水及火力各 1',!h.hearth?'先添柴':
      !stockOf(h,'chicken') || !h.herb || !h.water?'缺食材':'',()=>{
      spendIngredient(h,'chicken',1);h.herb--;h.water--;h.hearth--;
      p.condition.ill=false;p.condition.fatigue=Math.max(0,p.condition.fatigue-20);
      p.needs.full=Math.min(100,p.needs.full+40);p.needs.drink=Math.min(100,p.needs.drink+30);p.needs.exposure=0;
    });
  }
  for(const [id,batch] of Object.entries(h.farm??{})) {
    const index=batch.findIndex((n,i)=>i>0 && n);
    if(index<1) continue;
    if(farmKinds[id].group==='plot') {
      if(h.spoiled>=2) add('compost-'+id,'腐敗食物 2 做堆肥 · '+farmKinds[id].name+'加速 1 趟','',()=>{
        h.spoiled-=2;speedFarmBatch(h,id,batch,index);
      });
    } else if(stockOf(h,'carrot') && h.water) {
      add('feed-'+id,'胡蘿蔔、水各 1 · 加餵'+farmKinds[id].name+'加速 1 趟','',()=>{
        spendIngredient(h,'carrot',1);h.water--;speedFarmBatch(h,id,batch,index);
      });
    }
  }
}
