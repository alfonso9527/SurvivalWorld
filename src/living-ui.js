import { deviceGrades, deviceLife, works } from './grid.js';
import { cooling } from './expiry.js';
import { homeDevices } from './domestic-data.js';
import { domesticPanel } from './domestic-ui.js';
import { chanceText, rareGems } from './luck.js';
import { cabinHappiness, happinessPreview } from './happiness.js';
import { placementBenefit } from './happiness-ui.js';
import { furnishings, furnishingUse } from './furnishings.js';
import { moodGain } from './survival.js';
import { nearestItem } from './game.js';
import { contextTarget } from './living.js';
import { searchableChests, rainYield } from './living-data.js';
import { ingredients, pantryText } from './pantry.js';


export function findsText(p) {
  return Object.entries(p.finds??{}).map(([k,n])=>ingredients[k]+' × '+n).join('、');
}
export function inspectPanel(s,{sectionTitle,action,intro,entry},confirm=false) {
  const target=contextTarget(s);
  if(!target) return intro('請站穩並靠近設施或帶放大鏡的物件。');
  const {o,cabin,name,done,fixed}=target,f=s.floor;
  const d=furnishings[o.type],device=Object.hasOwn(homeDevices,o.type);
  const title=cabin && device?domesticPanel(s,action,o.type):sectionTitle(name);
  const preview=!cabin && !fixed?happinessPreview(s.elevator,o.type):null;
  if(!cabin) return title+intro(done?'已搜過這件家具。':'電梯幣直接入帳，散裝物資放入背包。每件只能搜索一次。')+
    (!done && searchableChests.has(o.type)?intro('珍稀開箱率 '+chanceText(s.hero,'chest')+' · 額外晶石 +'+rareGems):'')+
    (preview?intro(placementBenefit(preview)):'')+
    (device?intro(deviceGrades[o.grade??1]+' · 耐久 '+deviceLife(o)+' · 安置後 · '+homeDevices[o.type]):d?intro('搬回電梯安置後可'+furnishingUse(d,preview?.mood)+'。'):'')+
    '<div class="quick">'+(!done?action('site-search','搜索'+name):'')+
    (!fixed && nearestItem(s)===o?action('site-lift','整件搬走 F'):'')+'</div>'+
    (!fixed?entry('家具回收','在底部按 F 整件搬走，建議先搜索。拆解會失去家具和未搜出的內容。',action(confirm?'site-break':'site-confirm',confirm?'確定拆解':'拆解','', 'warn')):'')+
    (s.hero.escort?intro('倖存者跟著你，請先回電梯。'):'');
  if(o.type==='generator' || o.type==='bed' || d?.page==='domestic') return title;
  if(d) {
    if(d.page) return title+action('tab-'+d.page,furnishingUse(d));
    const joy=cabinHappiness(s.elevator),gain=moodGain(s.hero.needs,joy);
    const lock=!works(o)?'需要維修':f.relaxed?'本層已放鬆過':!gain?'心情已滿':'';
    return title+intro('每層可放鬆一次。電梯幸福度 '+joy.score+'，額外回復 '+joy.bonus+' 點心情，最多回復 '+joy.mood+' 點。')+action('site-relax',lock||furnishingUse(d,gain),!!lock);
  }
  if(o.type==='barrel') return title+intro('全艙每層可接取 '+rainYield+' 份生水，送入壁爐煮沸後才能飲用。')+
    '<div class="quick">'+action('site-rain',f.collected?'本層已取水':'接取生水',!!f.collected)+action('tab-kitchen','前往煮沸')+'</div>';
  if(o.type==='bench') return title+action('tab-craft','開啟製作工坊')+action('salvage-stock','批量拆解家具',!works(o));
  return title+intro(o.type==='fridge'?(cooling(s).cold?'冰箱運轉中，括號表示最早到期的趟數。':'未冷藏，請確認電力及耐久。'):'使用電梯箱中的木材添柴，將鮮食煮成可攜口糧。')+
    intro(pantryText(s))+'<div class="quick">'+action('tab-kitchen','壁爐料理')+action('tab-provisions','飲食補給')+'</div>';
}
