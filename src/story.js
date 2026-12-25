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
  if(id==='freedom' && p.swordplay && index<scene.lines.length) return {id,index,...scene,lines:[
    '門外那位劍士叫岑鋒。去跟他打聲招呼吧！K 挑月斬命中就接 L 拔刀斬！等兩秒再拔刀，空檔長按 J 連斬攢劍意。',
    '敵人快打中你時按 I 架劍，擋住後趁金光還在時反擊。U 能旋身加速，劍意滿 5 點按 O 放千鋒斬。按 V 可以換鍵，轉階後能用升級取得的 SP 學新招。'
  ]};
  if(id==='freedom' && p.pack && index<scene.lines.length) {
    const name=summonRoster[p.pack.tier].name;
    return {id,index,...scene,lines:[
      '聽見門邊的動靜了嗎？那是你的'+name+'。'+packHint(p)+'出戰後會跟著你，自行攻擊和施放技能。',
      '預設 L 集火、I 治療、O 解放。U 留給新招。按 V 進技能樹分配 SP。魔力不足會自動收回夥伴。開門找劍士岑鋒，帶著雙犬幫他清路。'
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
