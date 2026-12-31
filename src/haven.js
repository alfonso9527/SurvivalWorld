import { fitsStock } from './warehouse.js';
import { forgePrices, receiveGear } from './gear-loot.js';
import { gearItems, gearText } from './equipment.js';
import { guildDesk, guildEntrance } from './guild-data.js';
import { atHaven, havenNumber, nearbyShop } from './haven-data.js';
import { inProfession } from './progression.js';
import { coinBalance, payCoins, purchaseQuote } from './coins.js';
import { enjoyMeal, moodGain } from './survival.js';
import { needRules, dinerMeal } from './provision-data.js';
import { supplyQuote, buySupply } from './shop.js';
import { raidCardPrice, raidCardCount, hasRaidSkills } from './raid-data.js';
import { revivalShop, revivalPrice, revivalHint } from './revival-data.js';
import { BASE } from './data.js';

// 服務必須本人到場。散步居民和店員皆不加入怪物、碰撞或戰利品清單。
export function shopAtHero(s) {
  const p=s.hero,f=s.floor;
  if(!atHaven(f) || !f.started || f.tutorial || f.room!==-1 || s.dead || s.travel ||
    !inProfession(p) || p.carry || !p.grounded || p.y!==BASE) return null;
  if(p.guild) return p.guild.level===1 && !p.guild.to && Math.abs(p.x-guildDesk)<=72?guildEntrance:null;
  const shop=nearbyShop(p.x);
  return shop===guildEntrance?null:shop??null;
}
export function havenOffers(s,shop) {
  if(shop.id!=='bazaar' || !atHaven(s.floor) || !havenNumber(s.floor.n))return shop.offers;
  return [...(revivalShop(s.floor)?['reviveCards']:[]),'raidCard',...shop.offers];
}
export function havenQuote(s,id,quantity=1) {
  const shop=shopAtHero(s);
  const {hero:p,home:h,elevator:c,floor:f}=s;
  if(shop?.id==='forge' && Object.hasOwn(forgePrices,id)) {
    const price=forgePrices[id];
    const reason=p.owned[id]?(p.wear[id]?'穿戴中':'已擁有'):coinBalance(h)<price?'電梯幣不足':'';
    return {label:gearItems[id].name,detail:gearText(id),price,reason,equipment:true};
  }
  if(!shop || !havenOffers(s,shop).includes(id)) return null;
  if(id==='reviveCards') {
    const count=p.reviveCards??0;
    return {...purchaseQuote(h,count,revivalPrice,quantity),label:'復活卡',detail:revivalHint+' 隨身 '+count+' 張。',card:true};
  }
  if(id==='raidCard') {
    const cards=raidCardCount(p);
    const q=purchaseQuote(h,cards,raidCardPrice,quantity);
    const reason=hasRaidSkills(p)?q.reason:'此職業沒有九階技能';
    return {...q,label:'九階體驗卡',card:true,detail:raidCardPrice+' 電梯幣／張 · 已持有 '+cards+' 張。僅限公會三樓副本大廳，每場 1 張。沿用自身屬性，體驗本職九階技能，通關可得完整經驗，不掉裝備。',reason};
  }
  if(['food','water','kits'].includes(id)) {
    const q=supplyQuote(s,'shop',id,quantity);
    return {...q,label:'購買'+q.name,detail:q.destination+' × '+q.count,supply:true};
  }
  const full=n=>!Number.isSafeInteger((n??0)+1);
  const joy=moodGain(p.needs,dinerMeal);
  const offers={
    supper:['享用'+dinerMeal.name,'補滿飽足與水分 · '+(joy?'心情 +'+joy:'心情已滿'),3,
      p.needs.full===needRules.max && p.needs.drink===needRules.max && !joy?'已滿':''],
    treat:['接受治療','生命 '+p.hp+' / '+p.max+'，恢復至全滿並治療感冒與骨折',3,p.hp>=p.max && p.health.fracture===null && !p.condition.ill?'生命已滿':''],
    repair:['整修電梯門','門板耐久 '+c.door+' / 100，修復至全滿',2,c.door>=100?'門板完好':''],
    parts:['加工零件','電梯箱木材 2 換零件 1　·　木材 '+h.wood,0,h.wood<2?'木材不足':!fitsStock(h,{wood:-2,gear:1})?'倉庫格已滿':''],
    sellWood:['出售木材','交出電梯箱木材 1　·　庫存 '+h.wood,0,!h.wood?'沒有木材':full(coinBalance(h))?'電梯幣已滿':'',1],
    sellGem:['出售晶石','交出電梯箱晶石 1　·　庫存 '+h.gem,0,!h.gem?'沒有晶石':!Number.isSafeInteger(coinBalance(h)+3)?'電梯幣已滿':'',3],
    register:['登記到站','領取研究資料 1　·　每座安全層一次',0,f.registered?'本層已登記':full(h.research)?'研究資料已滿':'']
  };
  const [label,detail,price,reason,gain]=offers[id];
  return {label,detail,price,gain,reason:reason || (coinBalance(h)<price?'電梯幣不足':'')};
}
// 重新核對交易與餘額，先存再生效，保留引導機追蹤的角色身分。
export function havenAction(s,id,write,quantity=1) {
  const q=havenQuote(s,id,quantity);
  if(!q || q.reason || (!q.card && !q.supply && quantity!==1)) return '';
  const next={...s,hero:{...s.hero,needs:{...s.hero.needs}},home:{...s.home},floor:{...s.floor},elevator:{...s.elevator}};
  const {hero:p,home:h,elevator:c,floor:f}=next;
  let received='';
  if(q.supply) {
    if(!buySupply(next,'shop',id,write,quantity)) return '';
    received=q.label+' × '+quantity+' · 已放入隨身背包';
  } else {
    if(q.price) {
      const paid=payCoins(h,q.price);
      if(!paid) return '';
      h.elevatorCoins=paid.elevatorCoins;
    }
    if(q.equipment) {
      p.owned={...p.owned};p.wear={...p.wear};
      received=receiveGear(p,id);
      if(!received) return '';
    } else if(q.card) {
      const key=id==='raidCard'?'raidCards':'reviveCards';
      p[key]=(p[key]??0)+quantity;
      received='獲得'+q.label+' × '+quantity+' · 持有 '+p[key]+' 張';
    } else if(id==='supper') {
      const gain=enjoyMeal(p.needs,dinerMeal);
      received='已享用'+dinerMeal.name+(gain?' · 心情 +'+gain:'');
    } else if(id==='treat') {
      p.hp=p.max;p.condition={...p.condition,ill:false};p.health={...p.health,fracture:null};
    }
    else if(id==='repair') {c.door=100;f.repair=0;}
    else if(id==='parts') {h.wood-=2;h.gear++;}
    else if(id==='register') {
      f.registered=true;h.research=(h.research??0)+1;
      if(p.quests?.[10]?.done && !p.quests[10].marks.includes('registered')) {
        p.quests=structuredClone(p.quests);
        p.quests[10].marks.push('registered');
        received='星野收下了介紹信 · 研究資料 +1';
      }
    }
    else if(q.gain) {h[id==='sellWood'?'wood':'gem']--;h.elevatorCoins=coinBalance(h)+q.gain;}
    else return '';
    if(!write(next)) return '';
  }
  Object.assign(s.hero,next.hero);
  Object.assign(s.floor,next.floor);
  Object.assign(s.elevator,next.elevator);
  s.home=next.home;
  return (received || q.label+'完成')+(q.gain?' · 電梯幣 +'+q.gain:q.price?' · 電梯幣 −'+q.price:'');
}
