import { fitsStock, occupiedSlots, rackCapacity } from './warehouse.js';
import { commissionPack, questMark } from './quest-record.js';
import { moveBatch } from './expiry.js';
import { packPlan } from './survival-plan.js';
import { installStove } from './living.js';
import { ingredients, stockOf, spendIngredient } from './pantry.js';
import { provisions, hearthCost, woodHeat, needRules } from './provision-data.js';
import { inCabin, replenish, moodGain } from './survival.js';
import { inProfession } from './progression.js';
import { MATERIALS, transferAmount } from './workshop.js';
import { healing } from './game.js';

// 飲食頁與實際操作共用檢查。倉庫食材不能從街上或支線隔空使用。
export function provisionReason(s,cmd) {
  const {hero:p,home:h}=s;
  if(s.dead || s.travel || !inProfession(p)) return '就職後開放';
  const [op,id]=cmd.split('-'),item=Object.hasOwn(provisions,id)?provisions[id]:null;
  if(op==='use' && item) {
    if(!p[id] && !(inCabin(s) && h[id])) return h[id]?'回艙取用':'缺貨';
    if(moodGain(p.needs,item) || item.full && p.needs.full<needRules.max || item.drink && p.needs.drink<needRules.max ||
      id==='food' && p.hp<p.max) return '';
    return '已滿';
  }
  if(!inCabin(s)) return '需回電梯';
  if(cmd==='pack') return packPlan(s).take.length?'':'沒有需要提領的補給';
  if(op==='take' && item) return !h[id]?'無庫存':p[id]>=Number.MAX_SAFE_INTEGER?'已達上限':'';
  const missing=cost=>Object.entries(cost).filter(([k,n])=>stockOf(h,k)<n).map(([k,n])=>'缺'+(ingredients[k]??MATERIALS[k])+' × '+(n-stockOf(h,k))).join('、');
  if(cmd==='unlock') return h.hearth===undefined?(commissionPack(s,'stove')?'':missing(hearthCost)):'已解鎖';
  if(h.hearth===undefined) return '先解鎖壁爐';
  if(cmd==='light') return h.hearth?'燃燒中':commissionPack(s,'fire')?'':missing({wood:1});
  if(op!=='cook' || !item?.cost) return '無效配方';
  if(!h.hearth) return '先添柴';
  if(id==='soup' && commissionPack(s,'soup')) return '';
  if(h[id]>=Number.MAX_SAFE_INTEGER) return '已達上限';
  return missing(item.cost) || (fitsStock(h,{...Object.fromEntries(Object.entries(item.cost).map(([k,n])=>[k,-n])),[id]:1})?'':'倉庫格已滿');
}

// 一般進食與微波加熱共用扣貨、隨身保留量和罐頭治療。呼叫端先驗證，再於副本上結算。
export function eatDish(s,id) {
  const p=s.hero,bag=p[id]?p:s.home;
  moveBatch(bag,null,id,1);
  bag[id]--;
  if(bag===p && p.keep[id]) p.keep[id]--;
  const gain=replenish(p,id);
  if(id==='food') p.hp=Math.min(p.max,p.hp+healing(s));
  return gain;
}

export function provisionAction(s,cmd,write) {
  if(!/^(pack|unlock|light|(?:use|take|cook)-[a-z]+)$/.test(cmd) || provisionReason(s,cmd)) return '';
  const p={...s.hero,needs:{...s.hero.needs},keep:{...s.hero.keep}},h={...s.home};
  if(h.pantry) h.pantry=structuredClone(h.pantry);
  const next={...s,hero:p,home:h,elevator:{...s.elevator}},[op,id]=cmd.split('-');
  const mark=({'cook-soup':'soup',unlock:'stove',light:'fire'})[cmd];
  const supplied=mark && commissionPack(s,mark);
  if(supplied) {
    p.quests=structuredClone(p.quests);
    if(!questMark(p,mark)) return '';
  }
  let message;
  if(op==='use') {
    const gain=eatDish(next,id);
    message='已享用'+MATERIALS[id]+(gain?' · 心情 +'+gain+'（'+p.needs.mood+' / '+needRules.max+'）':'');
  } else if(op==='pack') {
    const {take}=packPlan(next);
    for(const key of take) if(transferAmount(next,key,true)!==1) return '';
    message='已裝入背包 · '+take.map(k=>MATERIALS[k]+' × 1').join('、');
  } else if(op==='take') {
    if(!transferAmount(next,id,true)) return '';
    message=MATERIALS[id]+' × 1 已放入背包';
  } else if(op==='light') {
    if(!supplied) h.wood--;
    h.hearth=woodHeat;
    message='投入木材 × 1，可烹調 '+woodHeat+' 次';
  } else if(supplied && mark==='soup') {
    h.hearth--;
    message='已用任務食材煮好胡蘿蔔湯，封裝給阿穗';
  } else {
    const cost=op==='unlock'?hearthCost:provisions[id].cost;
    if(!supplied) for(const [k,n] of Object.entries(cost)) spendIngredient(h,k,n);
    if(op==='unlock') {
      h.hearth=0;
      message='壁爐已解鎖，'+installStove(next)+' · 投入木材生火';
    } else {
      h.hearth--;h[id]++;
      message=MATERIALS[id]+' × 1 已入庫'+(h.hearth?'':'，爐火已熄滅');
    }
  }
  if(op==='unlock' && occupiedSlots(h)>rackCapacity(h))return '請先騰出位置安置壁爐';
  if(!write(next)) return '儲存失敗，未消耗物資';
  // 保留角色物件的身分，避免重設小機器人追蹤的路線。
  Object.assign(s.hero,p);
  s.home=h;
  if(op==='unlock') s.elevator.items=next.elevator.items;
  return message;
}
