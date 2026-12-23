import { start } from './game.js';
import { floorState } from './data.js';
import { fieldTrial } from './disaster-trial.js';
import { courseFor } from './course-progress.js';

// 試演和正式帳號完全分開。任意跳層只存在獨立試演連結中。
export function courseTrial(raw) {
  const n=courseFor(Number(raw))?.n??1;
  if(n===1) return start(()=>.31,true);
  const s=fieldTrial('outbreak');
  s.floor=floorState(n,()=>.31);
  if(n===2) {
    s.hero=start(()=>.31).hero;
    s.hero.career.stage='job';
  }
  Object.assign(s.home,{manualStorage:true,wood:4,gear:4,food:2,water:3});
  return s;
}
