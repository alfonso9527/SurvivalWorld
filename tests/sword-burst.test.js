import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, STEP, monster } from '../src/data.js';
import { fighterStep } from '../src/game.js';
import { attackPower } from '../src/workshop.js';
import { swordTrial } from '../src/sword-trial.js';
import { raidTrial } from '../src/promotion-trial.js';
import { swordKit, swordArts } from '../src/sword-data.js';
import { beginArt, advanceArts, remaining, recharge } from '../src/careers.js';
import { cooldownLabel, swordTreePage } from '../src/sword-tree-ui.js';
import { makeLook } from '../src/fashion.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';

const quiet=()=>{};
function target(tier=0) {
  const s=swordTrial(tier,false,tier>0),p=s.hero,m={...monster(552),hp:1000,max:1000};
  Object.assign(p,{x:520,y:BASE,dir:1});
  Object.assign(s.floor,{open:true,started:true,aperture:1,blocks:[],ledges:[],enemies:[m]});
  const frame=key=>fighterStep(s,key?{[key]:true}:{},STEP,quiet,()=>.71);
  return {p,m,frame};
}

test('零階五點劍心起手，兩輪挑月拔刀之間能穿插踏風，準時按鍵可接招',()=>{
  const {p,m,frame}=target();
  assert.deepEqual(swordKit.arts.map(k=>recharge(p,k)),[1.5,2,4,3,6]);
  p.swordplay.focus=5;
  const inputs={0:'skill',12:'second',24:'third',89:'skill',90:'skill',131:'second',132:'second'};
  const cast=[];
  for(let i=0;i<180;i++) {
    const key=frame(inputs[i]);
    if(key) cast.push([i,key,p.swordplay.focus]);
  }
  assert.deepEqual(cast,[[0,'moonCut',16],[12,'drawCut',21],[24,'windCut',26],[90,'moonCut',37],[132,'drawCut',42]]);
  assert.ok(Math.abs(1000-m.hp-16.25*attackPower(p))<1e-8);
});

test('打空扣劍心，魔力或劍心不足均不出招，千鋒斬命中補回十點',()=>{
  const {p,m,frame}=target();
  p.swordplay.focus=10;m.x=850;frame('skill');p.swordplay.mp=3;frame('second');
  assert.equal(p.swordplay.focus,5);
  p.swordplay.focus=0;
  assert.equal(remaining(p,'drawCut'),0);
  assert.ok(remaining(p,'moonCut')>0);
  m.x=552;p.swordplay.mp=18;frame('fifth');
  assert.equal(1000-m.hp,0);assert.equal(remaining(p,'thousandCuts'),0);
  assert.ok(p.swordplay.mp>=18);
  p.swordplay.focus=10;frame('fifth');
  assert.ok(Math.abs(1000-m.hp-10*attackPower(p))<1e-8);
  assert.equal(remaining(p,'thousandCuts'),6);
  assert.equal(p.swordplay.focus,10);
});

test('九階終式先解放、斷嶽與回身再掠過敵人，收刀期間不重出招',()=>{
  const {p,m,frame}=target(9);
  const keys=['worldCut','heavenGate','moonCut','myriadSwords'];
  assert.deepEqual(keys.map(k=>swordArts[k].scale),[20,6,2,13]);
  assert.deepEqual(keys.map(k=>recharge(p,k)),[8,3,1.5,6].map(n=>n*.85));
  assert.equal(frame('fourth'),'worldCut');assert.equal(p.swordplay.mp,100-24);
  for(let i=0;i<33;i++) frame('second');
  assert.ok(p.x>m.x);assert.equal(p.dir,-1);
  assert.ok(m.hp<1000);assert.equal(remaining(p,'heavenGate'),0);
  for(let i=0;i<32;i++) frame('second');
  const hp=m.hp;
  assert.equal(remaining(p,'heavenGate'),0);
  for(let i=0;i<5;i++) frame();
  assert.ok(m.hp<hp);
  const after=m.hp;
  for(let i=0;i<15;i++) frame();
  assert.equal(m.hp,after);assert.equal(frame('second'),'heavenGate');
});

test('劍技升級、星律減秒下限與副本套裝依序套用，技能樹顯示實際秒數',()=>{
  const p=swordTrial(9,false,true).hero;
  p.swordplay.focus=0;p.look=makeLook('moon');
  assert.deepEqual(['swiftPierce','moonCut','drawCut','windCut','swiftForm','worldCut'].map(k=>recharge(p,k)),[1,1.5,2,3,2,7]);
  const q=raidTrial(9,'clock',true,true).hero;
  q.swordplay.focus=0;assert.equal(recharge(q,'swiftPierce'),.72);
  assert.equal(recharge(q,'moonCut'),1.08);
  assert.match(swordTreePage(q,1),/疾風連斬[^<]*<\/b><span>[^<]*0\.72 秒/);
  assert.match(swordTreePage(q,0),/挑月斬　1\.08 秒/);
  assert.equal(cooldownLabel(q,'moonCut',1.08),1.1);
  assert.equal(cooldownLabel(q,'moonCut',.001),.1);
  assert.equal(cooldownLabel(q,'moonCut',0),0);
  assert.equal(cooldownLabel(q,'stasis',1.08),2);
});

test('舊檔已起算的長冷卻走完後才改用新秒數',()=>{
  const s=swordTrial(9,false,true),store=trialStore(),db=storage(()=>store,assert.fail);
  s.hero.career.timers.worldCut=21.5;
  assert.ok(db.write(s));
  const p=db.read().hero;
  advanceArts(p,21);
  assert.equal(remaining(p,'worldCut'),.5);
  assert.equal(beginArt(p,3,quiet),undefined);
  assert.equal(p.swordplay.focus,100);
  advanceArts(p,.5);assert.equal(beginArt(p,3,quiet),'worldCut');
  assert.equal(remaining(p,'worldCut'),6.8);
});

test('第二層岑鋒、筆記和回顧教玩家接招，查看不改動任務',()=>{
  const s=swordTrial(0),old=structuredClone(s),lesson=floorCourses.find(d=>d.n===2).steps.find(d=>d.id==='keys');
  assert.match(errandStories[2].ask,/挑月斬.*拔刀斬.*三連劍/);
  assert.match(lesson.text,/挑月斬.*拔刀斬.*追斬.*劍心/);
  assert.match(noteAction(s,lesson).line,/拔刀斬.*三連劍/);
  assert.deepEqual(s,old);
});
