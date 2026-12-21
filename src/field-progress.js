import { inProfession } from './progression.js';

// 操作進度與原本 14 項「已閱讀」各自記錄。略過只關閉提示，仍可實際完成。
export const fieldSteps=[
  {id:'scan',name:'偵測',help:'開門前點世界名稱或小地圖（G），查看危害與下一個訊號。'},
  {id:'sample',name:'取樣',help:'在末日世界開門後沿主街找補給站。放下家具、站穩地面，點頭頂的啟動提示或按 E。'},
  {id:'bank',name:'入庫',help:'帶著樣本往左走進電梯，樣本和研究資料會自動入庫。途中死亡會失去隨身收穫。'},
  {id:'research',name:'研發',help:'在艙內點「電梯」（T），找到「家園與導航」的「管理」，按「研發」升級偵測器。'}
];
export function validFieldProgress(p) {
  const log=p.fieldTraining;
  if(log===undefined) return true;
  return !!log && !Array.isArray(log) && Array.isArray(log.done) && typeof log.muted==='boolean' &&
    log.done.length===new Set(log.done).size && log.done.every(id=>fieldSteps.some(v=>v.id===id));
}
export function fieldDone(s,id) {
  if(s.hero.fieldTraining?.done.includes(id)) return true;
  // 舊檔不補寫。只採用既有取樣、入庫及偵測器紀錄，不能從已讀指南推定操作。
  if(id==='research') return !!s.elevator.radar;
  if(id==='scan') return false;
  const banked=!!(s.home.research || s.home.projects?.length || Object.values(s.home.samples??{}).some(n=>n>0));
  if(id==='bank') return banked;
  return id==='sample' && (banked || !!s.hero.salvage || !!s.floor.disaster?.linked);
}
function trainingLog(s) {
  return s.hero.fieldTraining??={done:[],muted:false};
}
export function finishFieldStep(s,id) {
  if(!inProfession(s.hero) || s.dead || s.travel || !fieldSteps.some(v=>v.id===id)) return;
  const log=trainingLog(s);
  if(!log.done.includes(id)) log.done.push(id);
}
export function muteFieldTips(s,muted) {
  if(!inProfession(s.hero) || s.dead || s.travel) return;
  trainingLog(s).muted=muted;
}
