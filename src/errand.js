import { BASE } from './data.js';
import { courseFor, pendingLesson, canStudy } from './course.js';
import { fieldUrgent } from './field-coach.js';
import { openingGuide } from './guide.js';
import { inCabin } from './survival.js';

// 委託只記錄已接取的樓層。物資、練習步數、首趟搬運仍以原系統為準。
export const dronePost=44, practicePost=163;
export function fieldErrand(s,opening=openingGuide(s)) {
  const {hero:p,floor:f}=s;
  if(s.dead || s.travel || !inCabin(s) || p.guild || p.carry || p.health?.fracture!=null ||
    p.health?.infection!=null || p.health?.poison!=null || fieldUrgent(s)) return null;
  if(opening) {
    if(f.n!==1) return null;
    if(opening.step===1 && !f.started && !f.open && p.commission!==1) return errandTarget(p,courseFor(1),'offer');
    if(opening.step===6 && p.career.stage==='loaded' && p.commission===1) return errandTarget(p,courseFor(1),'finish');
    return null;
  }
  if(!canStudy(s) || f.tutorial || f.open || f.started || p.fieldTraining?.muted || f.gifts.trial==='active') return null;
  // 遇到緊急狀況時先撤離。下一次安全停靠可先向隨行的小叮交回前一份委託。
  const active=p.commission>1 && p.commission<=f.n;
  const unit=courseFor(active?p.commission:f.n);
  if(!unit || unit.n===1) return null;
  const step=pendingLesson(p,unit);
  if(!active && !step) return null;
  return errandTarget(p,unit,!active?'offer':!step?'finish':step.page?'work':'report',step);
}
function errandTarget(p,unit,phase,step) {
  const working=phase==='work',x=working?practicePost:dronePost;
  const low=p.y<BASE-13,close=!low && p.grounded && Math.abs(x-p.x)<=30;
  const control=low?'down':close?'door':x>p.x?'right':'left';
  const label=({offer:'接任務',report:'回報進度',finish:'交任務',work:step?.title})[phase];
  const destination=working?'操作台':'小叮';
  const text=low?'按住 S 或 ▼ 回到底層':close?'按 E 或點頭頂提示 · '+label:
    (control==='right'?'往右 → ':'← 往左 ')+(working?'到操作台 · ':phase==='offer'?'找小叮 · ':'回去找小叮 · ')+label+'，也能直接點'+destination;
  const done=unit.n===1?Number(phase==='finish'):unit.steps.filter(t=>p.course?.includes(t.id)).length;
  return {unit,phase,lesson:step,x,close,control,text,destination,
    count:done+' / '+(unit.n===1?1:unit.steps.length),action:close?['E','door',label]:null};
}
// 讀檔與點擊時都重新檢查距離、角色、危險及操作結果。寫入失敗可原地重試。
export function commitErrand(s,n,phase,write) {
  const q=fieldErrand(s);
  if(!q?.close || q.unit.n!==n || q.phase!==phase || !['offer','finish'].includes(phase)) return false;
  const hero={...s.hero};
  if(phase==='offer') hero.commission=n;
  else delete hero.commission;
  if(!write({...s,hero})) return false;
  if(phase==='offer') s.hero.commission=n;
  else delete s.hero.commission;
  return true;
}
