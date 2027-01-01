import { havenTrial } from './haven-trial.js';
import { start } from './game.js';
import { floorState } from './data.js';
import { fieldTrial } from './disaster-trial.js';
import { courseFor } from './course-progress.js';

// 試演和正式帳號完全分開。任意跳層只存在獨立試演連結中。
export function courseTrial(raw,desk=false) {
  if(Number(raw)===11) {
    const s=havenTrial(true);
    s.hero.quests={10:{done:true,marks:['kill','found','safe']}};
    return s;
  }
  const n=courseFor(Number(raw))?.n??1;
  if(n===1) return start(()=>.31,true);
  const s=fieldTrial('outbreak');
  s.floor=floorState(n,()=>.31);
  // 試演讓兩種清潔都能立即練習，不改正式角色的清潔度。
  if(n===6 && desk){
    Object.assign(s.hero.owned,{blade:true,hammer:true});
    s.hero.wear.blade=true;
  }
  if(n===5) Object.assign(s.hero.condition,{body:72,clothes:64});
  if(n===2) {
    s.hero=start(()=>.31).hero;
    s.hero.career.stage='job';
  }
  Object.assign(s.home,{manualStorage:true,wood:4,gear:4,food:2,water:3});
  return s;
}
