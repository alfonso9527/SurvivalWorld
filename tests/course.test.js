import test from 'node:test';
import assert from 'node:assert/strict';
import { courseTrial } from '../src/course-trial.js';
import { floorCourses } from '../src/course-data.js';
import { canVisitLesson, currentCourse, pendingLesson, completeLesson, validCourse, courseScene } from '../src/course.js';
import { courseIndex, coursePage } from '../src/course-ui.js';
import { storyScenes } from '../src/story-data.js';
import { turnStory } from '../src/story.js';
import { newArrival } from '../src/routes.js';
import { titles } from '../src/menus.js';
import { lessons } from '../src/field-guide.js';
import { fieldGuidePage } from '../src/field-guide-ui.js';
import { floorState } from '../src/data.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { step } from '../src/game.js';
import { STEP } from '../src/data.js';
const key='survivalworld:prototype:v1';
const ok=()=>true;
function example(n) {
  const s=courseTrial(n);
  if(n===2) for(const cmd of ['job-0','route-0','start']) assert.ok(newArrival(s,cmd));
  return s;
}
test('十個樓層都有明確教學，功能頁和舊指南皆能找到對應課程',()=>{
  assert.deepEqual(floorCourses.map(c=>c.n),[1,2,3,4,5,6,7,8,9,10]);
  const steps=floorCourses.flatMap(c=>c.steps);
  assert.equal(new Set(steps.map(t=>t.id)).size,steps.length);
  for(const t of steps) {
    assert.match(t.id,/^[a-z]+$/);
    assert.ok(t.text && t.title);
    if(t.page) assert.ok(titles[t.page]);
    if(t.choices) assert.ok(t.choices[t.answer] && t.why);
  }
  // 非獨立練習頁必須明列教學歸屬。新功能缺少課程時讓回歸測試指出缺口。
  const related={course:'branch',help:'branch',pause:'branch',contract:'pact',tree:'pact',feeding:'pact',
    recreate:'inherit',review:'fusion',journal:'genes',materials:'store',inspect:'scavenge'};
  for(const id of [...Object.keys(titles),...lessons.map(t=>t.id)])
    assert.ok(steps.some(t=>t.page===id || t.id===related[id]),'尚未安排教學 · '+id);
});
test('1F 不取代原本的天賦與搬運鎖定，2F 就職前不插入課程',()=>{
  for(const n of [1,2]) {
    const s=courseTrial(n);
    assert.equal(courseScene(s,storyScenes),null);
    assert.equal(courseIndex(s),'');
    assert.equal(completeLesson(s,1,'haul','course',0,assert.fail),false);
  }
  assert.equal(courseTrial(11).floor.n,1);
});
for(let n=2;n<=10;n++) test(n+'F 進場一次、全步驟驗證、存檔續課與重溫不重複結算',()=>{
  const s=example(n),unit=currentCourse(s),db=trialStore(),save=storage(()=>db,assert.fail);
  const scene=courseScene(s,storyScenes);
  assert.equal(scene.id,'brief'+n);
  assert.ok(turnStory(s.hero,scene,1));assert.equal(courseScene(s,storyScenes),null);
  const before=structuredClone(s);
  for(const t of unit.steps) {
    assert.equal(pendingLesson(s.hero,unit),t);
    assert.ok(coursePage(s,unit,t).includes(t.title));
    if(t.page) assert.ok(canVisitLesson(s,t));
    assert.equal(completeLesson(s,n,t.id,'course',1-t.answer,assert.fail),false);
    const finish=write=>completeLesson(s,n,t.id,t.page??'course',t.answer,write);
    assert.equal(finish(()=>false),false);
    assert.equal(pendingLesson(s.hero,unit),t);
    assert.ok(finish(save.write));assert.ok(finish(assert.fail));
    const loaded=storage(()=>db,assert.fail).read();
    assert.deepEqual(loaded.hero.course,s.hero.course);
    assert.equal(courseScene(loaded,storyScenes),null);
  }
  assert.equal(currentCourse(s),null);
  assert.ok(validCourse(s.hero));
  delete s.hero.course;
  assert.deepEqual(s,before);
});
test('已開門讀檔不插話，緊急狀況、試煉和手動關閉提示期間讓出畫面',()=>{
  for(const set of [s=>s.floor.started=true,s=>s.floor.room=0,s=>s.hero.health.poison=Date.now()+60000,
    s=>s.hero.health.infection=Date.now()+60000,s=>s.elevator.door=0,s=>s.travel=1,s=>s.dead='測試',
    s=>s.duel=true,s=>s.floor.gifts.trial='active',s=>s.hero.fieldTraining={done:[],muted:true},
    s=>s.floor.enemies.push({x:125})]) {
    const s=example(4);set(s);assert.equal(courseScene(s,storyScenes),null);
  }
  const s=example(4);s.hero.x=680;
  assert.equal(canVisitLesson(s,floorCourses[3].steps[1]),false);
});
test('10F 正常穿越到 11F 安全層，結束自動教學並保留十層回顧',()=>{
  const s=example(10);
  Object.assign(s.floor,{started:true,enemies:[],events:[],elapsed:60});
  s.floor.stay.elapsed=s.floor.stay.required;
  step(s,{next:true},STEP);
  for(let i=0;i<120;i++) step(s,{},STEP);
  assert.equal(s.floor.n,11);assert.equal(s.floor.world.id,'haven');
  for(const n of [11,12,21,111]) {
    s.floor=floorState(n,()=>.31);
    assert.equal(courseScene(s,storyScenes),null);
    assert.equal(currentCourse(s),null);
    assert.equal(fieldGuidePage(s).match(/data-act="study-unit-/g).length,10);
  }
});
test('舊進度不回填完成紀錄，首次寫入備份原檔，非法步驟不覆寫',()=>{
  const s=example(7),db=trialStore(),save=storage(()=>db,assert.fail);
  s.hero.lessons=['arts','routes'];
  const raw=JSON.stringify({version:22,state:s});db.setItem(key,raw);
  const old=save.read();
  assert.equal(old.hero.course,undefined);assert.deepEqual(old.hero.lessons,s.hero.lessons);
  assert.ok(completeLesson(old,7,'genes','talents',undefined,save.write));
  assert.equal(db.getItem(key+':backup-v22'),raw);
  assert.equal(JSON.parse(db.getItem(key)).version,23);
  for(const course of [null,{},['oops'],['birth'],['genes','genes']]) assert.equal(validCourse({course}),false);
});
test('課內試演另開獨立頁，不寫入目前課程進度',()=>{
  for(const unit of floorCourses) for(const t of unit.steps) if(t.demo) {
    const s=example(unit.n),before=JSON.stringify(s);
    const html=coursePage(s,unit,t);
    assert.ok(html.includes('target="_blank" rel="noopener" href="?training='+t.demo[0].replaceAll('&','&amp;')+'"'));
    assert.equal(JSON.stringify(s),before);
  }
});
