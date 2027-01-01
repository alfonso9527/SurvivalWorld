import { guideMeet, guideNudge, guideFarewell, guideReply } from '../src/guide-talk.js';
import { legacyTrial } from './role-fixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { courseTrial } from '../src/course-trial.js';
import { noteAction } from '../src/quest-notes.js';
import { errandStories } from '../src/errand-data.js';
import { floorCourses } from '../src/course-data.js';
import { currentTask, performTask, drillCount } from '../src/course-drills.js';
import { courseLock, resumeDrill, saveDrill, canVisitLesson, currentCourse, pendingLesson, completeLesson, validCourse, courseScene } from '../src/course.js';
import { courseIndex, coursePage } from '../src/course-ui.js';
import { storyScenes } from '../src/story-data.js';
import { turnStory } from '../src/story.js';
import { JOBS, selectableJobs } from '../src/careers.js';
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
  if(n===2) for(const cmd of ['job-6','route-0','start']) assert.ok(newArrival(s,cmd));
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
  const related={horizon:'haven',zero:'navigation',signal:'navigation',outpost:'navigation',quarters:'navigation',atlas:'navigation',stops:'navigation',course:'branch',help:'branch',pause:'branch',contract:'pact',tree:'pact',feeding:'pact',
    recreate:'inherit',review:'fusion',journal:'genes',materials:'store',partners:'store',broker:'store',inspect:'scavenge'};
  for(const id of [...Object.keys(titles),...lessons.map(t=>t.id)])
    assert.ok(steps.some(t=>t.page===id || t.id===related[id]),'尚未安排教學 · '+id);
});
test('第二層對話、技能筆記與回顧預告靈魂爆發倍率與附生同步攻擊力',()=>{
  const lesson=floorCourses[1].steps.find(t=>t.id==='keys');
  const reminder=noteAction({hero:{pack:{}}},lesson);
  assert.match(errandStories[2].ask,/每點靈魂.*10 倍/);
  for(const line of [lesson.text,reminder.line]) assert.match(line,/主攻擊力總和 ×（靈魂數量 × 10）/);
  for(const line of [errandStories[2].ask,lesson.text,reminder.line]) {
    assert.match(line,/靈魂爆發.*陣亡.*復甦/);
    assert.match(line,/萬靈附生.*留.*場.*攻擊力/);
    assert.doesNotMatch(line,/自動歸隊|召回夥伴/);
  }
});
test('1F 不取代原本的天賦與搬運鎖定，2F 就職前不插入課程',()=>{
  for(const n of [1,2]) {
    const s=courseTrial(n);
    assert.equal(courseScene(s,storyScenes),null);
    assert.equal(courseIndex(s),'');
    assert.equal(completeLesson(s,1,'haul','course',0,assert.fail),false);
  }
  assert.equal(courseTrial(11).floor.n,11);
  assert.equal(currentCourse(courseTrial(11)),null);
  assert.equal(courseTrial(12).floor.n,1);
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
    let result=t.answer;
    if(t.page) {
      assert.ok(drillCount(t.id));
      assert.equal(coursePage(s,unit,t).includes('study-step-'),false);
      result=resumeDrill(s,t.id);
      assert.equal(completeLesson(s,n,t.id,t.page,result,assert.fail),false);
      while(currentTask(result)) {
        const task=currentTask(result),i=result.index;
        if(task.choices) assert.equal(performTask(result,i,1-task.answer),false);
        assert.ok(performTask(result,i,task.answer),t.id);
        assert.equal(performTask(result,i,task.answer),false);
        if(currentTask(result)) {
          assert.equal(saveDrill(s,unit,result,()=>false),false);
          assert.ok(saveDrill(s,unit,result,save.write));
          const loaded=storage(()=>db,assert.fail).read();
          result=resumeDrill(loaded,t.id);
          assert.equal(result.index,i+1);
        }
      }
    }
    const finish=write=>completeLesson(s,n,t.id,t.page??'course',result,write);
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
  const s=legacyTrial(example(7)),db=trialStore(),save=storage(()=>db,assert.fail);
  s.hero.lessons=['arts','routes'];
  const raw=JSON.stringify({version:22,state:s});db.setItem(key,raw);
  const old=save.read();
  assert.equal(old.hero.course,undefined);assert.deepEqual(old.hero.lessons,s.hero.lessons);
  const lab=resumeDrill(old,'luck');
  assert.ok(performTask(lab,0));
  assert.ok(completeLesson(old,7,'luck','attributes',lab,save.write));
  assert.equal(db.getItem(key+':backup-v22'),raw);
  assert.equal(JSON.parse(db.getItem(key)).version,25);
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
test('開門前依序鎖定當層教學，先做後面的動作無效，危急或已開門時讓出畫面',()=>{
  const s=example(3),unit=currentCourse(s);
  assert.equal(courseLock(s),unit);
  assert.equal(completeLesson(s,3,'escape','course',0,assert.fail),false);
  const lab=resumeDrill(s,'rations');
  assert.ok(performTask(lab,0));
  assert.equal(saveDrill(s,unit,lab,assert.fail),false);
  for(const set of [a=>a.floor.started=true,a=>a.hero.health.poison=99,a=>a.floor.open=true,a=>a.hero.health.fracture=123]) {
    const copy=structuredClone(s);set(copy);
    assert.ok(!courseLock(copy));
  }
});
test('沒有任何物資仍可做完農牧練習，跨分頁重讀不重複產出',()=>{
  const s=legacyTrial(example(6)),unit=currentCourse(s),db=trialStore(),save=storage(()=>db,assert.fail);
  s.home.food=0;s.hero.food=0;
  const before=structuredClone(s);
  const raw=JSON.stringify({version:23,state:s});db.setItem(key,raw);
  assert.ok(save.read());
  const lab=resumeDrill(s,'farm');
  assert.equal(lab.s.home.food,1);
  assert.ok(performTask(lab,0));
  assert.ok(saveDrill(s,unit,lab,save.write));
  assert.equal(db.getItem(key+':backup-v23'),raw);
  const resumed=resumeDrill(storage(()=>db,assert.fail).read(),'farm');
  for(let i=1;i<6;i++) assert.ok(performTask(resumed,i));
  assert.equal(resumed.s.home.food,0);
  assert.ok(completeLesson(s,6,'farm','farm',resumed,save.write));
  assert.equal(s.hero.drillSteps,undefined);
  assert.deepEqual(s.home,before.home);
  assert.deepEqual(s.elevator,before.elevator);
  assert.deepEqual(s.floor,before.floor);
  assert.equal(s.hero.food,0);
});
test('拒絕非法練習進度，舊版跳著學的合法紀錄仍保留',()=>{
  assert.ok(validCourse({course:['escape','genes']}));
  for(const drillSteps of [{pack:0},{pack:2},{unknown:1},{keys:1.5},{farm:-1},null,[]])
    assert.equal(validCourse({drillSteps}),false);
  assert.equal(validCourse({course:['pack'],drillSteps:{pack:1}}),false);
});
test('七個職業依自己的技能示範換鍵和還原，不修改原技能組',()=>{
  selectableJobs.forEach(i=>{
    const job=JOBS[i];
    const s=courseTrial(2);
    for(const cmd of ['job-'+i,'route-0','start']) assert.ok(newArrival(s,cmd));
    const slots=[...s.hero.career.slots];
    const lab=resumeDrill(s,'keys');
    assert.ok(performTask(lab,0),job.name);
    assert.equal(lab.s.hero.career.slots[0],slots[1]);
    assert.deepEqual(s.hero.career.slots,slots);
    assert.ok(performTask(lab,1));
    assert.deepEqual(lab.s.hero.career.slots,slots);
  });
});
test('每個現有主題都有對話與操作，詳細說明可展開，所有階段能走到結尾',()=>{
  for(const unit of floorCourses.slice(1)) {
    const s=example(unit.n);
    assert.equal(unit.intro,guideMeet[unit.steps[0].id][0]);
    for(const t of unit.steps) {
      const html=coursePage(s,unit,t);
      assert.match(html,/小叮/);
      assert.ok(html.includes(t.text) && html.includes('<details'));
      assert.doesNotMatch(html,/開始練習|看過了|undefined|下一課/);
      if(!t.page) {
        assert.ok(html.includes(t.question) && html.includes(t.choices[t.answer]) && t.explain);
        continue;
      }
      assert.ok(html.includes(guideMeet[t.id][1]));
      const lab=resumeDrill(s,t.id);
      while(currentTask(lab)) {
        const a=currentTask(lab);
        assert.ok(a.choices?a.explain && a.question:guideNudge[t.id]?.[lab.index],t.id);
        assert.ok(performTask(lab,lab.index,a.answer));
      }
    }
    assert.ok(guideFarewell[unit.n] && coursePage(s,unit,null).includes(guideFarewell[unit.n]));
  }
  for(const [key,replies] of Object.entries(guideReply)) assert.equal(replies.length,storyScenes[key].lines.length);
});
test('玩家先追問時不耗物資、不跳步，接著仍能照原順序採取行動',()=>{
  const s=example(3),unit=currentCourse(s),lab=resumeDrill(s,'cold');
  const snapshot=structuredClone(lab),task=currentTask(lab);
  assert.equal(performTask(lab,0,1-task.answer),false);
  assert.deepEqual(lab,snapshot);
  assert.ok(performTask(lab,0,task.answer));
  assert.equal(currentTask(lab).cmd,'meal-use-sandwich');
  s.hero.course=['pack','rations','scavenge'];
  const last=pendingLesson(s.hero,unit),before=structuredClone(s);
  assert.equal(completeLesson(s,3,last.id,'course',1-last.answer,assert.fail),false);
  assert.deepEqual(s,before);
  assert.ok(completeLesson(s,3,last.id,'course',last.answer,ok));
  assert.equal(currentCourse(s),null);
});
test('讀檔接續時小叮辨識正在進行的操作，不再先播整段開場',()=>{
  const s=example(6),unit=currentCourse(s),lab=resumeDrill(s,'farm');
  const db=trialStore(),save=storage(()=>db,assert.fail);
  assert.ok(turnStory(s.hero,courseScene(s,storyScenes),1));
  assert.ok(performTask(lab,0));
  assert.ok(saveDrill(s,unit,lab,save.write));
  const loaded=storage(()=>db,assert.fail).read();
  assert.equal(courseScene(loaded,storyScenes),null);
  assert.match(coursePage(loaded,unit,unit.steps[0]),/接著剛才/);
  assert.equal(currentTask(resumeDrill(loaded,'farm')).cmd,'farm-start-carrot');
});
