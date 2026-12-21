import { atHaven } from './haven-data.js';
import { BRANCHES, missionReady } from './careers.js';
import { exitWarning } from './expedition.js';
import { collapsing } from './world.js';
import { inside } from './physics.js';

// 直接讀取角色分支與本層任務，切換分支、讀檔和換樓時不另存引導狀態。
export function missionGuide(s) {
  const {hero:p,floor:f}=s;
  const index=p.career.branch,b=BRANCHES[index];
  if(atHaven(f) || s.dead || s.travel || p.career.stage!=='play' || !b || f.mission.claimed) return null;
  const count=f.mission.counts[index];
  const ready=missionReady(s);
  if(collapsing(f) && !(ready && inside(p) && f.room<0)) {
    const hint=exitWarning(s) || (inside(p)?'留在電梯內，世界完全崩塌時會自動撤離。':'先回電梯避難，世界正在崩塌。');
    return {phase:'evacuate',label:'撤離優先',hint};
  }
  if(ready) {
    if(f.room>=0) return {phase:'return',label:'返回主街',hint:'從室內返回主街，再回電梯領獎。'};
    if(!inside(p)) return {phase:'return',label:'回電梯領獎',hint:'往左回到電梯，換樓前領取本層獎勵。'};
    return {phase:'claim',label:'任務可領獎',hint:'目標已完成，請在換樓前領獎。'};
  }
  const hint=!f.started?'開啟電梯門，往右探索。'+b.hint:b.hint;
  return {phase:'active',label:b.name+'任務 '+count+'/'+b.quota,hint};
}
