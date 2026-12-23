// 只供舊教材相容測試，遊戲入口不引用。
import { courseFor, pendingLesson, canStudy, studied } from './course-progress.js';
export { validCourse, courseFor, pendingLesson, canStudy, studied } from './course-progress.js';
import { currentTask, drillCount, newDrill, performTask } from './course-drills.js';
import { floorCourses } from './course-data.js';
import { inCabin } from './survival.js';
import { fieldUrgent } from './field-coach.js';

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
