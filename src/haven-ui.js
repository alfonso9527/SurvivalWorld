import { roomForHero } from './raid-rooms.js';
import { gearName, gearSlots, gearItems, equippedItem } from './equipment.js';
import { forgePrices } from './gear-loot.js';
import { gearIcon } from '../assets/gear-icons.js';
import { guildLanding, guildHalls, guildTitle, guildDesk } from './guild-data.js';
import { havenShops } from './haven-data.js';
import { havenQuote, havenOffers } from './haven.js';
import { coinBalance } from './coins.js';
import { GATE } from './data.js';
import { walkDistance } from './street-distance.js';

function forgeShelf(s,{action,sectionTitle}) {
  const cards=Object.keys(forgePrices).map(id=>{
    const q=havenQuote(s,id),slot=gearItems[id].slot,current=equippedItem(s.hero,slot);
    const compare=current && current!==id?' · 現用'+gearName(current):'';
    return '<div class="gearItem'+(s.hero.wear[id]?' worn':'')+'"><canvas width="24" height="24" data-forge="'+id+'"></canvas>'+
      '<div><small>'+gearSlots[slot]+compare+'</small><b>'+q.label+'</b><strong>'+q.detail+'</strong></div>'+
      action('haven-'+id,(q.reason||'購買')+'<br>'+q.price+' 幣',!!q.reason)+'</div>';
  }).join('');
  return sectionTitle('裝備選購 · 試玩售價 · 0 階')+'<div class="forgeShelf">'+cards+'</div>'+
    '<div class="quick">'+action('tab-gear','穿戴與替換')+'</div>';
}
export function drawForgeShelf(content) {
  for(const canvas of content.querySelectorAll('[data-forge]')) {
    const id=canvas.dataset.forge;
    gearIcon(canvas,gearItems[id].slot,id);
  }
}

export function counterPanel(s,shop,{sectionTitle,entry,action,intro}) {
  const book=s.hero.quests,letter=book?.[10];
  const greeting=shop.id==='bazaar' && s.floor.n===11?'想先試試九階絕招嗎？帶一張卡去公會三樓，進星門前就能換招。':shop.id==='guild' && letter?.done?
    (letter.marks.includes('registered')?'歡迎回來。青岫一直替你留著燈。上二樓後走左邊的樓梯，三樓星門可選 0～9 階首領，也能使用九階體驗卡。':'青岫的介紹信！最後一位隊員也回來了。過來登記吧。')+
    (book[3]?.marks.includes('note')?'小禾和哥哥在塔裡團聚了。':'')+
    (book[8]?.marks.includes('photo')?'謝謝你留下搜救隊唯一的合照。':''):shop.greeting;
  return '<div class="havenHost" style="--shop:'+shop.color+'"><b>'+shop.name+'　·　'+shop.job+' '+shop.host+'</b><p>'+greeting+'</p></div>'+
    sectionTitle('電梯幣 × '+coinBalance(s.home))+
    havenOffers(s,shop).map(id=>{
      const q=havenQuote(s,id);
      const price=q.price?'　−'+q.price+' 幣':q.gain?'　+'+q.gain+' 幣':'';
      return entry(q.label,q.detail,action('haven-'+id,q.reason || (id==='raidCard'?'購買 1 張':q.label)+price,!!q.reason));
    }).join('')+
    (shop.id==='forge'?forgeShelf(s,{action,sectionTitle}):'')+
    intro('試玩服務 · 點按即成交。關閉視窗後可繼續逛街。')+action('tab-map',s.hero.guild?'查看公會樓層':'查看商街地圖');
}
export function havenMap(s,{sectionTitle,row,intro}) {
  const x=s.hero.x;
  const distance=target=>Math.abs(target-x)<10?'就在這裡':(target<x?'← ':'→ ')+walkDistance(x,target);
  if(s.hero.guild) {
    const g=s.hero.guild;
    return sectionTitle('電梯公會　·　'+guildTitle(g.level))+
      intro('走到樓梯口，按 E、X 或點頭頂提示上下樓。一樓左側通往星燈商街。')+
      guildLanding(g.level).map(o=>row(o.label,distance(o.x))).join('')+
      row(g.level===1?'接待員 · 星野':g.level===2?'召喚師試煉水晶':'副本入口 · '+(s.hero.raidDrop?roomForHero(s.hero).name:'0～9 階選關'),distance(guildDesk))+
      sectionTitle('樓層導覽')+guildHalls.map((hall,i)=>row(guildTitle(i+1),hall.notice??'登記到站，領取研究資料')).join('');
  }
  return sectionTitle(s.floor.n+'F　星燈商街')+
    intro('安全層沒有怪物，不會崩塌。靠近櫃檯按 X、E 或點「交談」。到高塔入口進塔後找星野。回到左側電梯關妥門即可換樓。')+
    row('電梯',distance(GATE-60))+havenShops.map((shop,i)=>
      row((i+1)+'　'+shop.name+' · '+shop.host,distance(shop.x))).join('');
}
