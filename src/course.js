import { floorCourses } from './course-data.js';
import { inProfession } from './progression.js';
import { inCabin } from './survival.js';
import { fieldUrgent } from './field-coach.js';

const courseIds=new Set(floorCourses.slice(1).flatMap(c=>c.steps.map(t=>t.id)));
export function validCourse(p) {
  const done=p.course;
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
export function canVisitLesson(s,step) {
  return !!step?.page && canStudy(s) && (step.page!=='build' || inCabin(s));
}
export function currentCourse(s) {
  const unit=courseFor(s.floor.n);
  if(!unit || unit.n===1 || !canStudy(s) || s.floor.tutorial || s.hero.fieldTraining?.muted ||
    s.hero.health?.infection!=null || s.hero.health?.poison!=null || s.floor.gifts.trial==='active' || !inCabin(s) || fieldUrgent(s)) return null;
  return pendingLesson(s.hero,unit)?unit:null;
}
export function courseScene(s,scenes) {
  if(s.floor.started || s.floor.open) return null;
  const unit=currentCourse(s);
  if(!unit) return null;
  const id='brief'+unit.n,index=s.hero.story?.[id]??0,scene=scenes[id];
  return index<scene.lines.length?{id,index,...scene}:null;
}
// 僅記錄實際查看過的頁面或答對的演練。沒有經驗、金錢或道具獎勵。
export function completeLesson(s,n,id,page,choice,write) {
  const unit=courseFor(n),step=unit?.steps.find(t=>t.id===id);
  if(!step || n===1 || !canStudy(s)) return false;
  if(step.page) {
    if(!canVisitLesson(s,step) || page!==step.page) return false;
  } else if(page!=='course' || choice!==step.answer) return false;
  if(studied(s.hero,unit,step)) return true;
  const course=[...(s.hero.course??[]),id];
  if(!write({...s,hero:{...s.hero,course}})) return false;
  s.hero.course=course;
  return true;
}
