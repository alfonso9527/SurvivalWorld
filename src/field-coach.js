import { fieldInteraction, fieldSites } from './disaster.js';
import { inProfession } from './progression.js';
import { inside, CABIN_RIGHT } from './physics.js';
import { collapsing } from './world.js';
import { canDoor } from './game.js';
import { BASE } from './data.js';
import { cityAnnex } from './outbreak.js';
import { walkDistance } from './street-distance.js';
import { fieldDone } from './field-progress.js';

// 僅給下一步建議，不變更輸入、倒數、出發及互動判定。
export function fieldUrgent(s) {
  const f=s.floor;
  return collapsing(f) || !s.elevator.door || f.disaster?.dose>=65 ||
    f.enemies.some(m=>inside(m) || m.duel && Math.abs(m.x-s.hero.x)<350);
}
export function fieldCoach(s,touch=false) {
  const {hero:p,floor:f}=s;
  if(!inProfession(p) || p.fieldTraining?.muted || s.dead || s.travel ||
    f.tutorial || f.arena || f.room>=0 || f.gifts.trial==='active' || fieldUrgent(s)) return null;
  const tip=(id,text,control)=>({id,text,control});
  if(p.salvage && !fieldDone(s,'bank') && !inside(p)) {
    if(!f.open && canDoor(s)) return tip('bank',touch?'點開門，再向左進艙':'按 E 開門，再向左進艙','door');
    const branch=f.disaster?.city && cityAnnex(f);
    const extra=branch && !branch.visited && p.x<branch.center?'　→ '+branch.name+' '+walkDistance(p.x,branch.center):' 自動入庫';
    return tip('bank','← 回艙 '+walkDistance(p.x,CABIN_RIGHT)+extra,'left');
  }
  if(inside(p) && s.home.research>0 && !fieldDone(s,'research'))
    return tip('research',touch?'功能 → 電梯 → 管理':'按 T → 家園與導航 → 管理','home');
  if(!f.started && !fieldDone(s,'scan'))
    return tip('scan',touch?(f.disaster?'點世界名稱查看偵測卡':'點世界名稱查看偵測'):'按 G 開啟地圖查看偵測','map');
  if(!f.disaster || fieldDone(s,'sample')) return null;
  const target=fieldInteraction(s),site=target?.site??fieldSites(f)[0];
  if(site?.index!==0) return null;
  if(!f.started) return tip('sample',(touch?'點開門':'按 E 開門')+' → '+site.name,'door');
  if(!f.open && inside(p)) return null;
  if(!target) return null;
  if(!target.inRange) {
    const left=site.x<p.x;
    return tip('sample',(left?'← ':'→ ')+site.name+' '+walkDistance(p.x,site.x),left?'left':'right');
  }
  if(target.reason) return tip('sample',target.reason,p.carry && p.grounded && p.y===BASE?'moveItem':null);
  return tip('sample',touch?'點頭頂「'+site.action+'」':'按 E '+site.action,'door');
}
