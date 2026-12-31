import { uiGlyph } from '../assets/interface-icons.js';
import { itemStamp } from './visual-ui.js';
import { materialHelp } from './material-guide.js';
import { commissionPack } from './quest-record.js';
import { radioOffer } from './life-events.js';
import { orderControls } from './order-ui.js';
import { aidOptions, antidoteQuote } from './first-aid.js';
import { ailmentNotes, ailmentText, walkFactor, bodyTemp } from './health.js';
import { gridPower, deviceGrades, deviceLife, maxLife, installedUnit } from './grid.js';
import { cooling, mealDates } from './expiry.js';
import { inCabin } from './survival.js';

export function deviceTag(c,type) {
  const o=installedUnit(c,type)??c.items.find(item=>item.type===type);
  if(!o) return '';
  return deviceGrades[o.grade??1]+' · '+(o.life===0?'故障':deviceLife(o)+'/'+maxLife(o));
}
export function aidPanel(s,action) {
  const {hero:p,elevator:c,home:h,floor:f}=s,a=p.health,g=c.grid;
  const ops=aidOptions(s),radio=radioOffer(s);
  const signs={crank:'arts',rescue:'home',infection:'heal',poison:'heal',kit:'heart',clinic:'heart',cold:'plant',recover:'heart',
    mix:'heal','mix-self':'heal',auto:'arts',protect:'ward',boil:'fire',risk:'skull',trade:'shop',buy:'shop'};
  const row=op=>op.id==='buy' && !op.reason?
    '<section class="cardOrder"><b>解毒劑 · '+antidoteQuote(s).unit+' 幣／劑</b>'+
    orderControls('aid-buy','解毒劑購買數量',antidoteQuote(s))+action('aid-buy','購買解毒劑')+'</section>':
    action('aid-'+op.id,uiGlyph(signs[op.id]??'craft',op.id==='risk'?'#ff9086':'#8ee6de')+op.label+(op.reason?' · '+op.reason:''),!!op.reason);
  const repair=ops.filter(o=>o.id.startsWith('fix-')),cold=cooling(s);
  const mobility=Math.round(walkFactor(s)*100);
  const air=inCabin(s)?'艙內':'外界';
  return '<section class="aidBoard"><div class="aidLine"><strong>急救與維護</strong><span>'+itemStamp('antidotes')+'解毒劑 × '+a.antidotes+'　'+itemStamp('kits')+'藥包 × '+p.kits+'　'+itemStamp('gear')+'零件 × '+h.gear+'</span></div>'+
    '<div data-health-clock>'+ailmentText(p)+'</div>'+
    '<div class="vitalTiles"><span>'+uiGlyph('thermometer')+air+' '+bodyTemp(s)+'°C</span><span>'+uiGlyph('dash')+'走速 <b data-walk>'+mobility+'%</b></span><span>'+uiGlyph('clock')+'清醒 '+Math.floor(a.awake/60)+' 分</span></div>'+
    '<p>'+uiGlyph('arts','#ffcd73')+
    (gridPower(c)?'驅動可用 '+gridPower(c)+'（內建 '+g.reserve+'）':'停電 · 禁止主動換樓')+'　'+uiGlyph('water','#93cb80')+'污染水 '+g.dirtyWater+(f.protectedTrip?'　防護生效中':'')+'</p>'+
    (a.infection || a.poison?'<p class="urgent">解毒期限為現實時間 1 小時（遊戲 1 天），選單與離線仍倒數。感染逾時屍變，中毒逾時死亡。每劑解除一種。</p>':'')+
    (a.fracture?'<p>骨折逐漸減速，現實 3 小時（遊戲 3 天）後無法行動。抵達安全層可呼叫醫師，下一站為 '+(f.world.id==='haven'?'本站':(Math.floor((f.n-1)/10)+1)*10+1+'F')+'。</p>':'')+
    '<div class="aidActions">'+ops.filter(o=>!repair.includes(o) && o.id!=='trade').map(row).join('')+'</div>'+
    (inCabin(s) && (!commissionPack(s,'mix') || a.infection || a.poison)?
      materialHelp(s,{herb:2,water:1},action,!!(a.infection || a.poison) && !a.antidotes):'')+
    (radio?'<details><summary>收到廣播 · '+radio.speaker+'</summary><p>「'+radio.line+'」</p>'+ops.filter(o=>o.id==='trade').map(row).join('')+'</details>':'')+
    (repair.length?'<details'+(c.items.some(o=>o.life===0)?' open':'')+'><summary>設備維修 · '+repair.length+' 件</summary><div class="aidActions">'+repair.map(row).join('')+'</div></details>':'')+
    '<details><summary>保存期限與生存說明 · 待處理腐敗物 '+(h.spoiled??0)+'</summary><p>'+mealDates(s)+'</p>'+
    '<p>生鮮與易腐餐點常溫 3 趟。冰箱優先保護最早到期的庫存餐點，隨身食物按常溫計。'+(cold.cold?'目前可冷藏 '+cold.space+' 份餐點。':'目前沒有冷藏。')+'罐頭、乾糧和密封飲料耐放。</p>'+
    '<p>主動換樓扣 1 電，先用內建電池。啟用自動補給後，主動抵達時先儲電，缺電可燒 1 木材，水箱從電梯箱補滿。設備耐久歸零需修理。污染水可用木材煮沸。</p>'+
    '<p>感冒或中毒不能出艙。殭屍咬傷會感染，輻射超標會中毒，重擊可能骨折。防護用品降低本層環境危害，防止溫差減速與接觸染疫。開門後清醒每 15 分鐘增加 15% 落空機率，最高 60%，睡眠重置。</p></details></section>';
}
export function refreshHealth(s,el,now,hidden,practice=false) {
  const p=s.hero,banner=el('aidAlert'),alarm=el('aidAlarm');
  const notes=ailmentNotes(p,now),message=notes.join('　');
  const urgent=p.health?.infection!=null || p.health?.poison!=null;
  if(!gridPower(s.elevator)) notes.push('停電 · 手搖復電');
  if(!notes.length) {
    if(s.floor.world.id==='twilight' && !s.floor.exploration?.step && !s.floor.protectedTrip && !inCabin(s)) notes.push('永夜 · 回艙製作頭燈');
    else if(walkFactor(s,now)<1) notes.push(bodyTemp(s)+'°C · 走速 '+Math.round(walkFactor(s,now)*100)+'%');
  }
  banner.hidden=!notes.length || hidden || !!s.dead || !!s.travel;
  alarm.hidden=!urgent || !!s.dead;
  const update=(node,value)=>{if(node && node.textContent!==value) node.textContent=value;};
  if(!banner.hidden) {
    update(el('aidPrimary'),notes[0]);
    const extra=el('aidExtra');
    if(extra.children.length!==notes.length-1) {
      extra.replaceChildren(...notes.slice(1).map(()=>extra.ownerDocument.createElement('span')));
    }
    for(let i=1;i<notes.length;i++) update(extra.children[i-1],notes[i]);
    update(el('aidCount'),notes.length>1?'+'+(notes.length-1):'');
    const title='急救與維護 · '+notes.join('、');
    if(banner.title!==title) {
      banner.title=title;
      banner.setAttribute('aria-label',title);
    }
  }
  update(alarm,message+' · 現實時間，離線仍倒數');
  if(practice) return;
  update(el('content').querySelector('[data-health-clock]'),message);
  update(el('content').querySelector('[data-walk]'),Math.round(100*walkFactor(s,now))+'%');
}
