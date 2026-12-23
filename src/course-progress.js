import { validQuestRecord } from './quest-record.js';
import { floorCourses } from './course-data.js';
import { inProfession } from './progression.js';

// 凍結 v0.43～0.44 存檔允許的步驟上限。只有多步操作可能留有未完的進度。
// 正式遊戲只驗證這些舊紀錄，不載入舊教學副本或重演指令。
const formerDrillLimit={keys:2,branch:2,pack:2,rations:2,layout:2,bench:3,care:2,
  conditions:2,farm:6,cooking:3,cold:2,fusion:2,navigation:2,style:2};
const courseIds=new Set(floorCourses.slice(1).flatMap(c=>c.steps.map(t=>t.id)));
export function validCourse(p) {
  if(!validQuestRecord(p)) return false;
  if(p.commission!==undefined && !courseFor(p.commission)) return false;
  const done=p.course;
  const progress=p.drillSteps;
  if(progress!==undefined && (!progress || typeof progress!=='object' || Array.isArray(progress) ||
    !Object.entries(progress).every(([id,n])=>courseIds.has(id) && Number.isInteger(n) && n>0 && n<formerDrillLimit[id] &&
      !(Array.isArray(done) && done.includes(id))))) return false;
  return done===undefined || Array.isArray(done) && done.length===new Set(done).size && done.every(id=>courseIds.has(id));
}
export function courseFor(n) {
  return Number.isInteger(n)?floorCourses[n-1]??null:null;
}
export function studied(p,unit,step) {
  // 第一層只根據真正通過搬運與就職流程判斷，複習不能跳過交貨。
  return unit.n===1?inProfession(p):!!p.course?.includes(step.id);
}
export function pendingLesson(p,unit) {
  return unit.steps.find(t=>!studied(p,unit,t));
}
export function canStudy(s) {
  return inProfession(s.hero) && !s.dead && !s.travel && !s.duel && !s.hero.duel && !s.floor.arena;
}
