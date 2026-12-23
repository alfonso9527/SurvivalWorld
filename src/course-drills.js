// 每個練習使用自己的試演資料，直接呼叫遊戲邏輯。永遠不將試演角色或物資交給正式存檔。
import { fieldTrial } from './disaster-trial.js';
import { emergencyTrial, domesticTrial } from './living-trial.js';
import { floorState } from './data.js';
import { JOBS, defaultJobArts } from './careers.js';
import { routeAction } from './routes.js';
import { chestAction } from './inventory.js';
import { provisionAction } from './kitchen.js';
import { storeIngredient } from './pantry.js';
import { craft } from './workshop.js';
import { arrange, putAway } from './building.js';
import { firstAid } from './first-aid.js';
import { useDevice } from './domestic.js';
import { advanceFarm, farmCommand } from './farm.js';
import { adjustAttributes, luckOf } from './attributes.js';
import { spendDraw, fuseGenes } from './talents.js';
import { joinTrial } from './talent-events.js';
import { fieldCommand } from './disaster.js';
import { toggleGear } from './equipment.js';
import { buySupply } from './shop.js';
import { purchaseFashion, changeLook, makeLook, saveFashion } from './fashion.js';
import { interiorQuote, applyInterior } from './interior.js';

const drillOK=()=>true;
const doTask=(label,cmd,run)=>({label,cmd,run});
const identify=(question,yes,no,why,reverse=false)=>({
  question,choices:reverse?[no,yes]:[yes,no],answer:reverse?1:0,why,run:()=>why
});
const farmTask=(cmd,label)=>doTask(label,'farm-'+cmd,s=>farmCommand(s,'farm-'+cmd));
const mealTask=(cmd,label)=>doTask(label,'meal-'+cmd,s=>provisionAction(s,cmd,drillOK));
const drillPlan={
  role:[identify('從頭像打開角色資訊。哪一項會隨角色陣亡而消失？','職業與等級','電梯箱','角色成長會重置，家園與電梯箱會保留。',true)],
  keys:[
    doTask('把 L 的技能換到 K','',s=>routeAction(s,'equip-0-'+s.hero.career.slots[1])),
    doTask('套用本職預設','jobDefaults',s=>routeAction(s,'jobDefaults'))
  ],
  branch:[doTask('切換到探勘分支','route-1',s=>routeAction(s,'route-1')),
    identify('切換後要怎麼完成探勘委託？','進入兩個不同的室內區域','拆除兩道路障','回艙後在分支頁領獎。')],
  pack:[
    doTask('點背包裡的木材，存入電梯箱','in-wood',s=>chestAction(s,'in-wood')),
    doTask('點電梯箱的水，取出一瓶','out-water',s=>chestAction(s,'out-water'))
  ],
  rations:[mealTask('use-food','吃一份罐頭'),mealTask('use-water','喝一瓶水')],
  scavenge:[identify('地圖上哪個記號能帶你回電梯？','綠門','紫冠','綠門是電梯，紫冠是首領。',true)],
  cabin:[doTask('幸福度達標，向左擴建','make-tier',s=>craft(s,'tier') && '已多一間艙房，可以安置農場。')],
  layout:[
    doTask('把手中的木箱安置在左艙','',s=>arrange(s,'hand',0,-85,0) && '木箱已放入左艙。'),
    doTask('將剛放下的木箱收納','',s=>putAway(s,0) && '木箱已收納，可再取出。')
  ],
  bench:[
    doTask('製作工作台','make-bench',s=>craft(s,'bench') && '工作台在手上，還需要放下。'),
    doTask('模擬按 F 放下工作台','',s=>arrange(s,'hand',0,80,0) && '工作台已安置，現在能製作發電機。'),
    doTask('製作發電機','make-generator',s=>craft(s,'generator') && '發電機已製作，放下後可使用。')
  ],
  power:[doTask('手搖復電','aid-crank',s=>firstAid(s,'crank',drillOK))],
  care:[doTask('使用床鋪睡眠','care-sleep',s=>useDevice(s,'sleep',drillOK)),
    doTask('使用淋浴間清潔','care-body',s=>useDevice(s,'body',drillOK))],
  conditions:[doTask('先用解毒劑解除感染','aid-infection',s=>firstAid(s,'infection',drillOK)),
    doTask('再用解毒劑解除中毒','aid-poison',s=>firstAid(s,'poison',drillOK))],
  farm:[
    farmTask('build-plot-0:1','在左艙建造土地'),farmTask('start-carrot','播種胡蘿蔔'),
    farmTask('build-pen-0:1','在同一艙建造養殖場'),farmTask('start-hen','消耗一份罐頭投餵蛋雞'),
    doTask('模擬主動換樓抵達一次','',s=>{advanceFarm(s.home);return '胡蘿蔔成熟，蛋雞還要一趟。';}),
    farmTask('fresh-carrot','鮮收胡蘿蔔，送到壁爐')
  ],
  cooking:[mealTask('unlock','解鎖壁爐'),mealTask('light','添柴生火'),mealTask('cook-soup','煮一碗胡蘿蔔湯')],
  cold:[identify('哪一份應該優先吃掉？','剩一趟的三明治','剩三趟的漢堡','易腐餐點先吃即將到期的那份。',true),
    mealTask('use-sandwich','吃掉快過期的三明治')],
  luck:[doTask('幸運加 1 點','attr-more-luk',s=>{
    const p=s.hero,draft=adjustAttributes(p,p.attributes,'luk','more');
    if(!draft) return '';
    p.attributes=draft;return '練習角色的幸運為 '+luckOf(p)+'，正式配點仍要按確認分配。';
  })],
  genes:[doTask('使用一枚天賦結晶抽取','review-crystal',s=>spendDraw(s.hero,'crystal',()=>.31))],
  fusion:[identify('融合前要先確認哪項代價？','會失去兩個原天賦','會重置職業','預覽結果，確認願意消耗素材再融合。'),
    doTask('融合健步與巧手','review-fuse-0-1-16',s=>fuseGenes(s.hero,0,1,16))],
  clinic:[doTask('在艙內接受診所試煉','review-join',s=>joinTrial(s))],
  rules:[identify('關門再打開，哪個倒數會重置？','兩個都不會','最低停留','開門後最低停留與世界崩塌各自計時。',true)],
  navigation:[doTask('花 1 份研究資料開啟偵測','research',s=>fieldCommand(s,'research')),
    doTask('再花 3 份資料解鎖重訪','research',s=>fieldCommand(s,'research'))],
  signals:[identify('想追蹤世界事件，要找哪個記號？','星號','紅點','星號標示事件，紅點代表敵人。')],
  gear:[doTask('穿戴鋼鋒短劍','gear-wear-blade',s=>toggleGear(s.hero,'blade') && '短劍已裝入武器欄。')],
  store:[doTask('花 1 電梯幣買水','shop-buy-water',s=>buySupply(s,'shop','water',drillOK) && '已買入飲用水，記得從電梯箱取出。')],
  style:[doTask('用試玩券兌換緋狐燈祭','style-pick-fox',s=>saveFashion(s,purchaseFashion(s,'fox'),drillOK) && '已加入練習衣櫃。'),
    doTask('穿上整套緋狐燈祭','',s=>saveFashion(s,changeLook(s,makeLook('fox')),drillOK) && '已穿上整套，技能頁可以配置套裝技能。')],
  studio:[doTask('套用朱樓月影背景','',s=>applyInterior(s,interiorQuote(s,'wall','palace'),drillOK) && '已換上朱樓月影。背景不會搬動家具。')],
  haven:[identify('下一次電梯會停在哪裡？','11F 星燈商街','指定的災變世界','每逢安全層都會優先停靠。',true)]
};
export const drillCount=id=>drillPlan[id]?.length??0;

export function newDrill(state,id) {
  const s=id==='power'||id==='conditions'?emergencyTrial():id==='care'?domesticTrial():
    ['role','keys','rules','signals','scavenge','haven'].includes(id)?structuredClone(state):fieldTrial('outbreak');
  const {hero:p,home:h,elevator:c}=s;
  let kit='';
  switch(id) {
    case 'keys':defaultJobArts(p);kit=JOBS[p.career.job].name+'的預設技能組';break;
    case 'branch':kit=JOBS[p.career.job].name+'示範角色';break;
    case 'pack':p.wood=1;h.water=1;h.manualStorage=true;kit='背包木材 ×1、箱內飲用水 ×1';break;
    case 'rations':p.needs.full=p.needs.drink=20;p.food=p.water=1;kit='罐頭、飲用水各 1';break;
    case 'cabin':c.items=[{type:'box',id:'課堂木箱',x:70}];h.gear=h.wood=2;kit='木箱已放好、木材和零件各 2';break;
    case 'layout':c.tier=1;p.carry={id:'練習木箱',type:'box',x:230,crafted:true};kit='左艙、木箱 ×1';break;
    case 'bench':Object.assign(h,{wood:2,gear:5,gem:1});kit='木材 ×2、零件 ×5、晶石 ×1';break;
    case 'power':p.health.infection=p.health.poison=null;kit='停電的練習艙';break;
    case 'care':kit='已安置床鋪、淋浴間與用水';break;
    case 'conditions':kit='解毒劑 ×2';break;
    case 'farm':c.tier=1;h.food=1;kit='擴建艙、罐頭 ×1';break;
    case 'cooking':h.wood=3;h.gear=2;h.water=1;storeIngredient(h,'carrot',1);kit='木材 ×3、零件 ×2、胡蘿蔔與水各 1';break;
    case 'cold':p.needs.full=10;h.sandwich=h.burger=1;h.dated={sandwich:[1,0,0,0,0,0]};kit='三明治、漢堡各 1';break;
    case 'luck':kit='練習角色的自由點數';break;
    case 'genes':p.talent.crystals=1;kit='天賦結晶 ×1';break;
    case 'fusion':p.traits=[0,1];p.talent.grades={0:0,1:1};kit='健步、巧手各 1';break;
    case 'clinic':s.floor=floorState(7,()=>.31);kit='可進入診所的第七層';break;
    case 'navigation':h.research=4;kit='研究資料 ×4';break;
    case 'gear':p.owned.blade=true;kit='鋼鋒短劍 ×1';break;
    case 'store':h.elevatorCoins=1;kit='電梯幣 ×1';break;
    case 'style':h.wardrobe.tickets=1;kit='試玩券 ×1';break;
    case 'studio':h.elevatorCoins=24;kit='電梯幣 ×24';break;
  }
  return {s,id,kit,index:0,feedback:''};
}
export function currentTask(lab) {
  const task=drillPlan[lab.id]?.[lab.index];
  if(lab.id==='keys' && lab.index===0) return {...task,cmd:'equip-0-'+lab.s.hero.career.slots[1]};
  return task;
}
export function performTask(lab,index,answer) {
  const task=currentTask(lab);
  if(!task || lab.index!==index || task.answer!==answer) return false;
  const result=task.run(lab.s);
  if(!result) return false;
  lab.index++;
  lab.feedback=typeof result==='string'?result:'已完成';
  return true;
}
