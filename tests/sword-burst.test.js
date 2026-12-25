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

test('零階零劍意起手，兩輪挑月拔刀之間能穿插踏風，準時按鍵可接招',()=>{
  const {p,m,frame}=target();
  assert.deepEqual(swordKit.arts.map(k=>recharge(p,k)),[1.5,2,4,3,6]);
  const inputs={0:'skill',12:'second',24:'third',89:'skill',90:'skill',131:'second',132:'second'};
  const cast=[];
  for(let i=0;i<180;i++) {
    const key=frame(inputs[i]);
    if(key) cast.push([i,key,p.swordplay.intent]);
  }
  assert.deepEqual(cast,[[0,'moonCut',2],[12,'drawCut',0],[24,'windCut',0],[90,'moonCut',2],[132,'drawCut',0]]);
  assert.equal(1000-m.hp,16.25*attackPower(p));
});

test('打空仍需等挑月斬，拔刀斬缺劍意不進冷卻，滿劍意可選千鋒斬',()=>{
  const {p,m,frame}=target();
  m.x=850;frame('skill');frame('second');
  assert.equal(p.swordplay.intent,0);
  assert.equal(remaining(p,'drawCut'),0);
  assert.ok(remaining(p,'moonCut')>0);
  m.x=552;p.swordplay.intent=5;frame('fifth');
  assert.equal(1000-m.hp,10*attackPower(p));
  assert.equal(remaining(p,'thousandCuts'),6);
  assert.equal(p.swordplay.intent,0);
});

test('九階斷界後天門、圓月回滿，再接萬劍歸宗，各自計算冷卻',()=>{
  const {p,m,frame}=target(9);
  const keys=['worldCut','heavenGate','moonCut','myriadSwords'];
  assert.deepEqual(keys.map(k=>swordArts[k].scale),[20,6,2,13]);
  assert.deepEqual(keys.map(k=>recharge(p,k)),[8,4,1.5,7]);
  for(const [i,input] of ['second','fifth','skill','third'].entries()) {
    assert.equal(frame(input),keys[i]);
    assert.equal(p.swordplay.intent,[0,4,7,2][i]);
    assert.equal(remaining(p,keys[i]),recharge(p,keys[i]));
    for(let j=1;j<12;j++) frame();
  }
  assert.ok(Math.abs(1000-m.hp-64.562*attackPower(p))<1e-8);
});

test('劍技升級、星律減秒下限與副本套裝依序套用，技能樹顯示實際秒數',()=>{
  const p=swordTrial(9,false,true).hero;
  p.look=makeLook('moon');
  assert.deepEqual(['swiftPierce','moonCut','drawCut','windCut','swiftForm','worldCut'].map(k=>recharge(p,k)),[1,1.5,2,3,2,7]);
  const q=raidTrial(9,'clock',true,true).hero;
  assert.equal(recharge(q,'swiftPierce'),.72);
  assert.equal(recharge(q,'moonCut'),1.08);
  assert.match(swordTreePage(q),/追風刺[^<]*<\/b><span>[^<]*0\.72 秒/);
  assert.match(swordTreePage(q),/挑月斬　1\.08 秒/);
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
  assert.equal(beginArt(p,1,quiet),undefined);
  assert.equal(p.swordplay.intent,7);
  advanceArts(p,.5);assert.equal(beginArt(p,1,quiet),'worldCut');
  assert.equal(remaining(p,'worldCut'),8);
});

test('第二層岑鋒、筆記和回顧教玩家接招，查看不改動任務',()=>{
  const s=swordTrial(0),old=structuredClone(s),lesson=floorCourses.find(d=>d.n===2).steps.find(d=>d.id==='keys');
  assert.match(errandStories[2].ask,/挑月斬.*拔刀斬.*三連劍/);
  assert.match(lesson.text,/挑月斬.*拔刀斬.*1\.5 和 2 秒/);
  assert.match(noteAction(s,lesson).line,/拔刀斬.*三連劍/);
  assert.deepEqual(s,old);
});
