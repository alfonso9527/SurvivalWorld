import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldErrand, commitErrand, dronePost, practicePost } from '../src/errand.js';
import { courseTrial } from '../src/course-trial.js';
import { openingGuide, guidedInput } from '../src/guide.js';
import { step } from '../src/game.js';
import { STEP, floorState } from '../src/data.js';
import { currentTask, performTask } from '../src/course-drills.js';
import { validCourse, resumeDrill, completeLesson, saveDrill } from '../src/course.js';
import { coursePage } from '../src/course-ui.js';
import { newArrival } from '../src/routes.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { guidePoint } from '../src/navigation.js';

const rng=()=>.31;
function encounter(n) {
  const s=courseTrial(n);
  if(n===1) for(const cmd of ['birth','start']) assert.ok(newArrival(s,cmd,rng));
  if(n===2) for(const cmd of ['job-0','route-0','start']) assert.ok(newArrival(s,cmd,rng));
  return s;
}
function walk(s,phase) {
  for(let i=0;i<160;i++) {
    const q=fieldErrand(s);
    assert.equal(q?.phase,phase);
    assert.equal(guidePoint(s,q),phase==='work'?practicePost:dronePost);
    if(q.close) {
      assert.equal(q.control,'door');
      return q;
    }
    const input=guidedInput(q,{axis:q.control==='left'?-1:1,next:true,door:true,attack:true,down:true});
    assert.ok(!input.next && !input.door && !input.attack);
    step(s,input,STEP,assert.fail,rng);
  }
  assert.fail('走不到目標');
}
test('首層接任務後實地搬運，清怪關門才可回報，交付後仍須換樓就職',()=>{
  const s=encounter(1),db=trialStore(),save=storage(()=>db,assert.fail);
  const tick=(keys,n=1)=>{
    for(let i=0;i<n;i++) {
      const g=fieldErrand(s)??openingGuide(s);
      step(s,guidedInput(g,keys),STEP,undefined,rng);
    }
  };
  walk(s,'offer');
  assert.ok(commitErrand(s,1,'offer',save.write));
  assert.ok(!fieldErrand(s));
  assert.ok(!commitErrand(s,1,'finish',assert.fail));
  tick({door:true});tick({axis:1},130);tick({moveItem:true});
  assert.ok(s.hero.carry);
  tick({axis:-1},120);tick({moveItem:true});
  assert.equal(s.hero.career.stage,'loaded');
  assert.ok(!fieldErrand(s));
  tick({attack:true},180);tick({door:true});tick({},25);
  walk(s,'finish');
  assert.ok(commitErrand(s,1,'finish',save.write));
  assert.equal(openingGuide(s).control,'next');
  assert.equal(s.hero.career.stage,'loaded');
  tick({next:true});tick({},90);
  assert.equal(s.hero.career.stage,'job');
});
for(let n=2;n<=10;n++) test(n+'F 必須靠近接取、走到操作台、回報並親手交付，存讀檔不重置',()=>{
  let s=encounter(n);
  const db=trialStore(),save=storage(()=>db,assert.fail);
  const read=()=>storage(()=>db,assert.fail).read();
  assert.equal(commitErrand(s,n,'offer',assert.fail),false);
  const q=walk(s,'offer');
  assert.match(coursePage(s,q.unit,q.lesson,'',q.phase),/接下任務/);
  assert.equal(commitErrand(s,n,'offer',()=>false),false);
  assert.ok(!s.hero.commission);
  assert.ok(commitErrand(s,n,'offer',save.write));
  s=read();
  assert.equal(s.hero.commission,n);
  assert.equal(commitErrand(s,n,'offer',assert.fail),false);
  assert.equal(commitErrand(s,n,'finish',assert.fail),false);
  const home=structuredClone(s.home),elevator=structuredClone(s.elevator);
  for(const t of q.unit.steps) {
    const phase=t.page?'work':'report';
    const target=walk(s,phase);
    assert.equal(target.lesson,t);
    assert.ok(!s.floor.started);
    let result=t.answer;
    if(t.page) {
      result=resumeDrill(s,t.id);
      while(currentTask(result)) {
        assert.ok(performTask(result,result.index,currentTask(result).answer));
        if(currentTask(result)) {
          assert.ok(saveDrill(s,q.unit,result,save.write));
          s=read();
          assert.equal(fieldErrand(s).lesson,t);
          result=resumeDrill(s,t.id);
        }
      }
    }
    assert.ok(completeLesson(s,n,t.id,t.page??'course',result,save.write));
    s=read();
  }
  assert.equal(fieldErrand(s).phase,'finish');
  assert.match(coursePage(s,q.unit,null,'','finish'),/交付任務/);
  s.hero.x=practicePost;
  assert.equal(commitErrand(s,n,'finish',assert.fail),false);
  walk(s,'finish');
  assert.equal(commitErrand(s,n,'finish',()=>false),false);
  assert.ok(commitErrand(s,n,'finish',save.write));
  s=read();
  assert.equal(fieldErrand(s),null);
  assert.equal(commitErrand(s,n,'finish',assert.fail),false);
  assert.deepEqual(s.home,home);
  assert.deepEqual(s.elevator,elevator);
  assert.equal(s.floor.started,false);
});
test('舊檔保留部分進度，感染、骨折、開門和撤離優先，安全後再回報',()=>{
  const s=encounter(3);
  s.hero.course=['pack'];
  s.hero.drillSteps={rations:1};
  walk(s,'offer');
  assert.ok(commitErrand(s,3,'offer',()=>true));
  assert.equal(fieldErrand(s).lesson.id,'rations');
  assert.equal(resumeDrill(s,'rations').index,1);
  for(const key of ['poison','infection','fracture']) {
    s.hero.health[key]=Date.now()+3000;
    assert.equal(fieldErrand(s),null);
    s.hero.health[key]=null;
  }
  s.floor.started=true;
  assert.equal(fieldErrand(s),null);
  s.floor=floorState(4,rng);
  assert.equal(fieldErrand(s).unit.n,3);
  for(const commission of [0,11,'3',null,{},1.5]) assert.ok(!validCourse({commission}));
});
