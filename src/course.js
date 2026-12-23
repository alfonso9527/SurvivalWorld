import { currentTask, drillCount, newDrill, performTask } from './course-drills.js';
import { floorCourses } from './course-data.js';
import { inProfession } from './progression.js';
import { inCabin } from './survival.js';
import { fieldUrgent } from './field-coach.js';

const courseIds=new Set(floorCourses.slice(1).flatMap(c=>c.steps.map(t=>t.id)));
export function validCourse(p) {
  if(p.commission!==undefined && !courseFor(p.commission)) return false;
  const done=p.course;
  const progress=p.drillSteps;
  if(progress!==undefined && (!progress || typeof progress!=='object' || Array.isArray(progress) ||
    !Object.entries(progress).every(([id,n])=>courseIds.has(id) && Number.isInteger(n) && n>0 && n<drillCount(id) &&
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
// 各次讀檔以相同教材重建進度，只保存已成功操作的步數。
export function resumeDrill(s,id) {
  const lab=newDrill(s,id);
  const stop=s.hero.drillSteps?.[id]??0;
  for(let i=0;i<stop;i++) {
    if(!performTask(lab,i,currentTask(lab)?.answer)) return newDrill(s,id);
  }
  return lab;
}
export function courseLock(s) {
  return !s.floor.started && !s.floor.open && !s.hero.health?.fracture && currentCourse(s);
}
export function saveDrill(s,unit,lab,write) {
  if(!canStudy(s) || !lab.index || !currentTask(lab)) return false;
  if(s.hero.course?.includes(lab.id)) return true;
  if(pendingLesson(s.hero,unit)?.id!==lab.id) return false;
  const drillSteps={...s.hero.drillSteps,[lab.id]:lab.index};
  if(!write({...s,hero:{...s.hero,drillSteps}})) return false;
  s.hero.drillSteps=drillSteps;
  return true;
}
export function completeLesson(s,n,id,page,choice,write) {
  const unit=courseFor(n),step=unit?.steps.find(t=>t.id===id);
  if(!step || n===1 || !canStudy(s)) return false;
  if(!studied(s.hero,unit,step) && pendingLesson(s.hero,unit)!==step) return false;
  if(step.page) {
    if(!canVisitLesson(s,step) || page!==step.page || choice?.id!==id || !drillCount(id) || choice.index!==drillCount(id)) return false;
  } else if(page!=='course' || choice!==step.answer) return false;
  if(studied(s.hero,unit,step)) return true;
  const course=[...(s.hero.course??[]),id];
  const hero={...s.hero,course};
  if(hero.drillSteps) {
    hero.drillSteps={...hero.drillSteps};
    delete hero.drillSteps[id];
    if(!Object.keys(hero.drillSteps).length) delete hero.drillSteps;
  }
  if(!write({...s,hero})) return false;
  s.hero.course=course;
  if(hero.drillSteps) s.hero.drillSteps=hero.drillSteps;
  else delete s.hero.drillSteps;
  return true;
}
