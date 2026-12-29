import { roomForHero } from './raid-rooms.js';
import { gearName, gearSlots, gearItems, equippedItem } from './equipment.js';
import { forgePrices } from './gear-loot.js';
import { gearIcon } from '../assets/gear-icons.js';
import { metroZone, metroNames } from './metro.js';
import { atPort, portDistricts, portGates, portPeople, portPosition } from './plaza-data.js';
import { guildLanding, guildHalls, guildTitle, guildDesk } from './guild-data.js';
import { havenShops } from './haven-data.js';
import { raidCardPrice, raidCardCount } from './raid-data.js';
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
  const greeting=shop.id==='bazaar'?'每座安全層都能買九階體驗卡。帶卡去公會三樓，進星門前就能換招。':shop.id==='guild' && letter?.done?
    (letter.marks.includes('registered')?'歡迎回來。青岫一直替你留著燈。右邊樓梯上二樓看轉階水晶，再往左上三樓選副本。三樓右側上四樓，去星港市集和其他玩家打聲招呼吧。':'青岫的介紹信！最後一位隊員也回來了。過來登記吧。')+
    (book[3]?.marks.includes('note')?'小禾和哥哥在塔裡團聚了。':'')+
    (book[8]?.marks.includes('photo')?'謝謝你留下搜救隊唯一的合照。':''):shop.greeting;
  return '<div class="havenHost" style="--shop:'+shop.color+'"><b>'+shop.name+'　·　'+shop.job+' '+shop.host+'</b><p>'+greeting+'</p></div>'+
    sectionTitle('電梯幣 × '+coinBalance(s.home))+
    havenOffers(s,shop).map(id=>{
      const q=havenQuote(s,id);
      const price=q.price?'　−'+q.price+' 幣':q.gain?'　+'+q.gain+' 幣':'';
      if(id==='raidCard' && !q.reason) return cardOrder(s,q,action);
      return entry(q.label,q.detail,action('haven-'+id,q.reason || q.label+price,!!q.reason));
    }).join('')+
    (shop.id==='forge'?forgeShelf(s,{action,sectionTitle}):'')+
    intro('試玩服務 · 點按即成交。關閉視窗後可繼續逛街。')+action('tab-map',s.hero.guild?'查看公會樓層':'查看商街地圖');
}
export function havenMap(s,{sectionTitle,row,intro}) {
  const x=s.hero.x;
  const distance=target=>Math.abs(target-x)<10?'就在這裡':(target<x?'← ':'→ ')+walkDistance(x,target);
  const street=metroZone(s.floor);
  if(street) return sectionTitle('外界 · 末日都市')+intro('左右兩端按 E，越往右越危險。回程信標返回原樓層的電梯，受到傷害會中斷。')+
    metroNames.map((name,i)=>row(i<=s.hero.metroChart?name:'未探索',i===street.sector?'所在地':i?i===10?'世界 BOSS':(i-1)+' 階':'安全區')).join('');
  if(s.hero.guild) {
    const g=s.hero.guild;
    if(atPort(s.hero)) return sectionTitle('公會四樓 · 星港市集')+
      intro('每區有一位攤主和兩位人機。靠近按 E 交易，星軌站可前往下一區。天橋上的人機也能在聊天室交易。內測點在線人數查看真人所在地，切到人機頻道才會詢價。')+
      row('下樓 · 副本大廳',distance(guildLanding(4)[0].x))+
      portDistricts.map((d,i)=>sectionTitle(d.name)+portPeople.filter(o=>o.district===i).map(o=>row((o.ai?'人機':'攤主')+' · '+o.name+(o.h?'（天橋）':''),distance(portPosition(o,s.floor.elapsed).x))).join('')+
        row('星軌 → '+portDistricts[portGates[i].to].name,distance(portGates[i].x))).join('');
    return sectionTitle('電梯公會　·　'+guildTitle(g.level))+
      intro('走到樓梯口，按 E、X 或點頭頂提示上下樓。一樓左側通往星燈商街。')+
      guildLanding(g.level).map(o=>row(o.label,distance(o.x))).join('')+
      row(g.level===1?'接待員 · 星野':g.level===2?s.hero.divine?'轉階公告 · 請神使無須轉階':'職業轉階水晶':'副本入口 · '+(s.hero.raidDrop?roomForHero(s.hero).name:'0～9 階選關'),distance(guildDesk))+
      sectionTitle('樓層導覽')+guildHalls.map((hall,i)=>row(guildTitle(i+1),hall.notice??'登記到站，領取研究資料')).join('');
  }
  return sectionTitle(s.floor.n+'F　星燈商街')+
    intro('安全層沒有怪物，不會崩塌。靠近櫃檯按 X、E 或點「交談」。到高塔入口進塔後找星野。回到左側電梯關妥門即可換樓。')+
    row('電梯',distance(GATE-60))+havenShops.map((shop,i)=>
      row((i+1)+'　'+shop.name+' · '+shop.host,distance(shop.x))).join('');
}

// 張數可直接輸入。最多只填入張數，仍要按購買才會結帳。
function cardOrder(s,q,action) {
  const max=Math.min(Math.floor(coinBalance(s.home)/raidCardPrice),Number.MAX_SAFE_INTEGER-raidCardCount(s.hero));
  return '<section class="cardOrder"><b>'+q.label+'</b><p>'+q.detail+'</p><div class="cardAmount">'+
    '<button type="button" class="do" data-count="-1" aria-label="減少一張">−</button>'+
    '<input id="cardQuantity" aria-label="體驗卡張數" type="number" inputmode="numeric" min="1" max="'+max+'" value="1">'+
    '<button type="button" class="do" data-count="1" aria-label="增加一張">＋</button>'+
    '<button type="button" class="do" data-count="max">最多</button></div>'+
    action('haven-raidCard','購買 1 張　−'+q.price+' 幣')+'</section>';
}
export function setupCardOrder(s,root) {
  const input=root.querySelector('#cardQuantity');
  if(!input) return;
  const buy=root.querySelector('[data-act="haven-raidCard"]'),max=Number(input.max);
  const adjust=root.querySelectorAll('.cardAmount button');
  const update=()=>{
    const n=input.valueAsNumber,q=havenQuote(s,'raidCard',n);
    buy.disabled=!q || !!q.reason;
    buy.textContent=buy.disabled?(q?.reason || '無法購買'):'購買 '+n+' 張　−'+q.price+' 幣';
    for(const b of adjust) b.disabled=b.dataset.count==='-1'?n<=1:n>=max;
  };
  input.oninput=update;
  for(const b of adjust) b.onclick=()=>{
    const n=Math.floor(input.valueAsNumber || 0);
    input.value=b.dataset.count==='max'?max:Math.max(1,Math.min(max,n+Number(b.dataset.count)));
    update();
  };
  update();
}
