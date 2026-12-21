import { guildLanding, guildHalls, guildTitle, guildDesk } from './guild-data.js';
import { havenShops } from './haven-data.js';
import { havenQuote } from './haven.js';
import { coinBalance } from './coins.js';
import { GATE } from './data.js';
import { walkDistance } from './street-distance.js';

export function counterPanel(s,shop,{sectionTitle,entry,action,intro}) {
  return '<div class="havenHost" style="--shop:'+shop.color+'"><b>'+shop.name+'　·　'+shop.job+' '+shop.host+'</b><p>'+shop.greeting+'</p></div>'+
    sectionTitle('電梯幣 × '+coinBalance(s.home))+
    shop.offers.map(id=>{
      const q=havenQuote(s,id);
      const price=q.price?'　−'+q.price+' 幣':q.gain?'　+'+q.gain+' 幣':'';
      return entry(q.label,q.detail,action('haven-'+id,q.reason || q.label+price,!!q.reason));
    }).join('')+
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
      row(g.level===1?'接待員 · 星野':g.level===2?'召喚師試煉水晶':'大廳公告',distance(guildDesk))+
      sectionTitle('樓層導覽')+guildHalls.map((hall,i)=>row(guildTitle(i+1),hall.notice??'登記到站，領取研究資料')).join('');
  }
  return sectionTitle(s.floor.n+'F　星燈商街')+
    intro('安全層沒有怪物，不會崩塌。靠近櫃檯按 X、E 或點「交談」。到高塔入口進塔後找星野。回到左側電梯關妥門即可換樓。')+
    row('電梯',distance(GATE-60))+havenShops.map((shop,i)=>
      row((i+1)+'　'+shop.name+' · '+shop.host,distance(shop.x))).join('');
}
