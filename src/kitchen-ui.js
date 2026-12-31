import { itemStamp } from './visual-ui.js';
import { uiGlyph } from '../assets/interface-icons.js';
import { materialHelp } from './material-guide.js';
import { commissionPack } from './quest-record.js';
import { mealDates } from './expiry.js';
import { survivalPanel, rationHint } from './survival-ui.js';
import { chanceText } from './luck.js';
import { ingredients, pantryText, chilled } from './pantry.js';
import { provisions, hearthCost, needRules, woodHeat } from './provision-data.js';
import { inCabin, moodGain } from './survival.js';
import { provisionReason } from './kitchen.js';
import { MATERIALS } from './workshop.js';
import { healing } from './game.js';

function dishGains(item,needs) {
  const joy=needs?moodGain(needs,item):item.mood;
  return [item.full && ['food','飽足 +'+item.full,'#ffbf78'],item.drink && ['water','水分 +'+item.drink,'#71d2ff'],
    item.mood && ['mood',joy?'心情 +'+joy:'心情已滿','#c9adff']].filter(Boolean);
}
const gainText=rows=>rows.map(([,text])=>text).join('　');
const moodLabel=value=>value>=85?'喜悅':value>=60?'開心':'平靜';
const dishCost=cost=>Object.entries(cost).map(([id,n])=>itemStamp(id)+(ingredients[id]??MATERIALS[id])+' × '+n).join('　');
function kitchenButton(s,action,cmd,label) {
  const reason=provisionReason(s,cmd);
  const mark=({'cook-soup':'soup',unlock:'stove',light:'fire'})[cmd];
  const free=mark && commissionPack(s,mark);
  return action('meal-'+cmd,reason || label+(free?(mark==='soup'?' · 任務食材，交阿穗':' · 任務供料'):''),!!reason);
}

export function provisionPanel(s,{action,entry,intro}) {
  const {hero:p,home:h}=s,n=p.needs;
  const gauge=(id,label)=>'<div class="needGauge '+id+(n[id]<=needRules.low?' low':'')+'"><b>'+uiGlyph(({full:'food',drink:'water',mood:'mood'})[id])+label+'</b><strong>'+n[id]+' / '+needRules.max+
    '</strong><i style="--amount:'+n[id]*100/needRules.max+'%"></i></div>';
  const table=Object.entries(provisions).filter(([id])=>['food','water','roast','stew'].includes(id)||p[id]||h[id]).map(([id,item])=>{
    const use=kitchenButton(s,action,'use-'+id,id==='water'?'喝水':item.beverage?'飲用':item.drink?'享用':'食用');
    const take=inCabin(s)?kitchenButton(s,action,'take-'+id,'帶走 1'):'';
    const gains=dishGains(item,n);
    if(id==='food')gains.push(['heart','生命 +'+healing(s),'#ff9aa5']);
    const benefit=gains.map(([icon,text,tint])=>'<i>'+uiGlyph(icon,tint)+text+'</i>').join('');
    return entry(itemStamp(id)+'<strong title="'+item.name+' · '+gainText(gains)+'">'+item.name+'</strong>'+'<small>隨身 '+p[id]+'  ·  庫存 '+h[id]+'</small>',benefit,
      '<div class="quick">'+use+take+'</div>');
  }).join('');
  return survivalPanel(s,action)+'<div class="needPair">'+gauge('full','飽足')+gauge('drink','水分')+gauge('mood','心情 · '+moodLabel(n.mood))+'</div>'+
    intro('易腐餐點 · '+mealDates(s))+
    '<div class="quick mealLinks">'+action('tab-kitchen',uiGlyph('kitchen')+'壁爐料理')+action('tab-shop',uiGlyph('shop')+'購買補給')+action('tab-aid',uiGlyph('heart')+'生存急救')+action('tab-inventory',uiGlyph('inventory')+'背包')+'</div>'+
    '<div class="mealCards">'+table+'</div><details class="visualNotes"><summary>口糧、心情與消耗規則</summary>'+
    intro('角色暴擊率 '+chanceText(p,'critical')+'　珍稀開箱率 '+chanceText(p,'chest')+'（心情＋幸運）')+
    intro(inCabin(s)?'優先吃喝隨身物資。點「帶走 1」自行選擇口糧，回艙後從背包存取物資。':'出艙後只能吃喝隨身物資。靠近散裝食物即可拾取，按 F 搬整箱回艙自動入庫。')+
    (inCabin(s)?intro(rationHint):'')+
    intro('試玩設定 · 出艙每 '+needRules.foodSeconds+' 秒消耗 1 飽足，每 '+needRules.waterSeconds+' 秒消耗 1 水分，沙漠未防護時耗水加快五成。任一歸零後每 '+needRules.damageSeconds+' 秒失去 1 點生命，最低保留 1 點。返艙後停止消耗。')+'</details>';
}

export function kitchenPanel(s,{action,entry,intro,sectionTitle}) {
  const h=s.home,locked=h.hearth===undefined;
  const button=(cmd,label)=>kitchenButton(s,action,cmd,label);
  const status=locked?'尚未解鎖':h.hearth?'爐火正旺 · 可煮 '+h.hearth+' 次':'爐火已熄滅';
  const heat=locked?dishCost(hearthCost)+'　永久解鎖':'木材 × 1　可烹調 '+woodHeat+' 次';
  const recipe=Object.entries(provisions).filter(([,item])=>item.cost)
    .sort(([a],[b])=>Number(!!provisionReason(s,'cook-'+a))-Number(!!provisionReason(s,'cook-'+b))).map(([id,item])=>
    entry(itemStamp(id)+item.name+'　庫存 '+h[id],dishCost(item.cost)+'<em>'+gainText(dishGains(item))+'</em>',button('cook-'+id,id==='water'?'煮沸':'烹調'))+
    (locked || id==='soup' && commissionPack(s,'soup')?'':materialHelp(s,item.cost,action))).join('');
  return '<div class="hearthScene'+(h.hearth?' burning':'')+'"><canvas id="fireplace" width="100" height="72" aria-hidden="true"></canvas>'+
    '<div><b>'+status+'</b><p>'+heat+'</p></div>'+ (locked?button('unlock','解鎖壁爐'):button('light','添柴生火'))+'</div>'+
    (locked?!commissionPack(s,'stove')?materialHelp(s,hearthCost,action):'':
      !h.hearth && !commissionPack(s,'fire')?materialHelp(s,{wood:1},action,true):'')+
    (locked?'':entry('現煮藥草雞湯','雞肉、藥草、飲用水及火力各一。緩解感冒、疲勞 −20、飽足 +40、水分 +30。',action('tab-aid','前往急救料理')))+
    sectionTitle('電梯箱　零件 '+h.gear+'　木材 '+h.wood+'　罐頭 '+h.food+'　水 '+h.water)+
    '<div class="pantryInfo"><b>'+(chilled(s)?'冰箱保鮮':'常溫保存')+' · 最早到期</b><p>'+pantryText(s)+'</p>'+
    '<small>生鮮可存 3 趟，冰箱延長為 6 趟。主動換樓才計算，先用即將到期的食材。已腐敗 '+(h.spoiled??0)+' 份。</small></div>'+
    '<div class="quick">'+action('tab-farm','農牧收成',!inCabin(s))+action('tab-provisions','吃喝備糧')+'</div>'+
    recipe+intro('試玩配方 · 回電梯使用電梯箱材料。每道料理消耗 1 次火力，委託餐點封裝交件，其他成品自動入庫。剩餘火力可留到下次。')+
    '<div class="quick">'+action('tab-inventory','背包')+action('tab-shop','購買補給')+action('tab-materials','購買木材')+'</div>';
}
