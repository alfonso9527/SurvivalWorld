import { restHint } from './divine-data.js';
import { packHint } from './summon-ui.js';
import { summonRoster } from './summon-data.js';
import { storyScenes } from './story-data.js';
import { collapsing } from './world.js';

// 進度附在角色而非電梯。沒有欄位的舊存檔仍可讀取。
export function validStory(p) {
  const value=p.story;
  return value===undefined || !!value && typeof value==='object' && !Array.isArray(value) &&
    Object.entries(value).every(([id,n])=>Object.hasOwn(storyScenes,id) &&
      Number.isInteger(n) && n>=0 && n<=storyScenes[id].lines.length);
}

// 依真實任務狀態決定對話，不反向修改教學、世界或職業進度。
// 舊檔直接從目前階段接續；危險及空手換樓不插入常規劇情。
export function currentStory(s,guide) {
  if(s.dead || s.travel) return null;
  const p=s.hero,stage=p.career.stage;
  let id;
  if(stage==='talent') id='wake';
  else if(stage==='ready') id='awakened';
  else if(stage==='job') id='profession';
  else if(stage==='route') id='route';
  else if(stage==='play' && p.story?.route===storyScenes.route.lines.length) id='freedom';
  else if(!collapsing(s.floor) && guide?.step && s.elevator.door) {
    if(guide.step<=3 && stage==='haul') id=['gate','search','returnCargo'][guide.step-1];
    if(stage==='loaded') id=({4:'combat',5:'seal',6:'depart'})[guide.step];
  }
  const scene=storyScenes[id],index=p.story?.[id]??0;
  if(id==='freedom' && p.divine && index<scene.lines.length) return {id,index,...scene,lines:[
    '你拿到第一張面具了！開門找岑鋒，長按 J 揮動神兵，關羽放開 J 揮刀。K 可以借招，降神後 O 放大招。按 V 打開萬神錄，擊殺敵人或供奉祭品能累積香火。',
    '按 6 演神、7 化神、8 成神，9 送神。也能點生命條上的按鈕。'+restHint
  ]};
  if(id==='freedom' && p.legion && index<scene.lines.length) return {id,index,...scene,lines:[
    '開門找岑鋒接任務。長按 J 擊倒怪物，趁殘魂還在，按 1 或點「呼喊」說出「臣服吧，亡靈」。每個殘魂有三次機會。',
    '有亡靈回應了嗎？按 2 派牠出征，牠會自己追擊。維持軍團會消耗 MP，按 3 撤回。按 H 或點「亡靈殿」就能查看亡靈庫。'
  ]};
  if(id==='freedom' && p.blood && index<scene.lines.length) return {id,index,...scene,lines:[
    '看見血池了嗎？你沒有魔力。先按 K 獻血，存得越多，攻擊越強。靠近岑鋒旁的獵物，按 L 噬咬再長按 J。',
    '命中先恢復生命，滿血就存進血池。按 1 獻血，2 回流，換掉技能也能用。你不會感冒或骨折，但要小心感染和中毒。'
  ]};
  if(id==='freedom' && p.assassin && index<scene.lines.length) return {id,index,...scene,lines:[
    '看見岑鋒身後那道影子了嗎？按 K 隱匿，靠近敵人再按 L 瞬身到背後，長按 J 連刺。背刺必定暴擊。',
    '擊殺能立刻刷新攻擊技能，接著按 L 追下一個。U 亂舞、I 暗影步，按 V 查看各階技能與配點。'
  ]};
  if(id==='freedom' && p.bow && index<scene.lines.length) return {id,index,...scene,lines:[
    '岑鋒在門外等你。長按 J 邊走邊射，還能點怪物鎖定。每射一箭就有 1 箭意，連空射也算。',
    'K 三連矢，L 按住蓄力，弓弦亮起再放。U 後躍、I 箭雨，O 收回敵人身上的箭。按 V 可以換鍵和看技能樹。'
  ]};
  if(id==='freedom' && p.swordplay && index<scene.lines.length) return {id,index,...scene,lines:[
    '門外那位刀客叫岑鋒。去跟他打聲招呼吧！先長按 J 普攻蓄劍心、回 MP，K 挑月斬後接 L 拔刀斬。看到「追斬」再按 L！',
    '快被打中時按 U 精準閃避或 I 架劍。普攻免費，技能會花劍心，每段命中都能蓄回來。受擊會掉劍心。O 千鋒斬用來清場。按 V 可以換鍵，轉階後能用升級取得的 SP 學新招。'
  ]};
  if(id==='freedom' && p.pack && index<scene.lines.length) {
    const name=summonRoster[p.pack.tier].name;
    return {id,index,...scene,lines:[
      '聽見門邊的動靜了嗎？那是你的'+name+'。'+packHint(p)+'出戰後會跟著你，自行攻擊和施放技能。',
      '預設 L 集火、I 治療、O 解放。U 留給新招。按 V 進技能樹分配 SP。魔力不足會自動收回夥伴。開門找刀客岑鋒，帶著雙犬幫他清路。'
    ]};
  }
  return scene && index<scene.lines.length?{id,index,...scene}:null;
}
export function turnStory(p,scene,direction) {
  if(!scene || !Object.hasOwn(storyScenes,scene.id) || ![-1,1].includes(direction)) return false;
  const index=p.story?.[scene.id]??0,len=storyScenes[scene.id].lines.length;
  if(index!==scene.index || index>=len || index+direction<0) return false;
  p.story??={};
  p.story[scene.id]=index+direction;
  return true;
}
