import test from 'node:test';
import assert from 'node:assert/strict';
import { courseTrial } from '../src/course-trial.js';
import { newArrival } from '../src/routes.js';
import { openingGuide } from '../src/guide.js';
import { fieldErrand, restoreErrand } from '../src/errand.js';
import { introFloor, firstTask } from '../src/first-steps.js';
import { auditionState, auditionStep } from '../src/audition.js';
import { selectableJobs } from '../src/careers.js';
import { monster, STEP } from '../src/data.js';

test('小叮只在前三層帶路，急撤、旅行、死亡與第四層保留原介面',()=>{
  for(const n of [1,2,3,4]){
    const s=courseTrial(n);
    assert.equal(introFloor(s),n<=3?n:0);
    assert.equal(introFloor({...s,dead:true}),0);
    assert.equal(introFloor({...s,travel:{}}),0);
    assert.equal(firstTask(s,{step:0,control:'door'}),null);
  }
});
test('創角用原本的天賦與交貨進度，接下小叮委託後再開門',()=>{
  const s=courseTrial(1);
  for(const cmd of ['birth','start'])assert.ok(newArrival(s,cmd,()=>.31));
  const opening=openingGuide(s);
  assert.equal(fieldErrand(s,opening).phase,'offer');
  assert.equal(firstTask(s,opening)[0],'door');
  assert.equal(s.hero.career.stage,'haul');
});
test('第三層讀回已取的任務物資，遇敵先防衛，集齊後顯示打包',()=>{
  const s=courseTrial(3),p=s.hero;
  Object.assign(s.floor,{started:true,open:true,aperture:1,enemies:[],blocks:[]});
  Object.assign(p,{commission:3,x:390,quests:{3:{done:false,marks:['food']}}});
  restoreErrand(s);
  const next=fieldErrand(s);
  assert.equal(next.id,'water');
  s.floor.enemies.push(monster(p.x+20));
  assert.equal(firstTask(s,next)[0],'attack');
  s.floor.enemies=[];
  p.quests[3].marks.push('water');
  const before=JSON.stringify(p);
  assert.deepEqual(firstTask(s,fieldErrand(s)),['inventory','打包給小禾']);
  assert.equal(JSON.stringify(p),before);
});
test('職業試打拒絕非選職清單的編號',()=>assert.throws(()=>auditionState(-1),/職業/));
for(const id of selectableJobs)test('試打可命中，切換重建且無正式角色副作用 · '+id,()=>{
  const official=courseTrial(2),before=JSON.stringify(official);
  const s=auditionState(id);
  assert.equal(s.hero.career.job,id);
  const keys=new Map([[9,'K'],[55,'L'],[100,'J'],[140,'J'],[185,'J']]);
  for(let i=0;i<5/STEP;i++)auditionStep(s,keys.get(i));
  assert.ok(s.floor.enemies.some(m=>m.hp<m.max));
  assert.ok(auditionState(id).floor.enemies.every(m=>m.hp===m.max));
  assert.equal(JSON.stringify(official),before);
});
