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
    intro('試玩服務 · 點按即成交。關閉視窗後可繼續逛街。')+action('tab-map','查看商街地圖');
}
export function havenMap(s,{sectionTitle,row,intro}) {
  const x=s.hero.x;
  const distance=target=>Math.abs(target-x)<10?'就在這裡':(target<x?'← ':'→ ')+walkDistance(x,target);
  return sectionTitle(s.floor.n+'F　星燈商街')+
    intro('安全層沒有怪物，不會崩塌。靠近櫃檯按 X、E 或點「交談」。回到左側電梯關妥門即可換樓。')+
    row('電梯',distance(GATE-60))+havenShops.map((shop,i)=>
      row((i+1)+'　'+shop.name+' · '+shop.host,distance(shop.x))).join('');
}
