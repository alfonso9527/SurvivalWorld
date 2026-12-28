import test from 'node:test';
import assert from 'node:assert/strict';
import { swordTrial } from '../src/sword-trial.js';
import { fighterStep, step } from '../src/game.js';
import { attackPower } from '../src/workshop.js';
import { BASE, STEP, GATE, monster } from '../src/data.js';
import { JOBS, recharge, equipArt } from '../src/careers.js';
import { bladeTempo, bladeCue } from '../src/sword-focus.js';
import { raidHit, advanceRaid, beginRaid } from '../src/raid.js';
import { raidTrial } from '../src/promotion-trial.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { swordTree } from '../src/sword-tree.js';
import { swordTreePage } from '../src/sword-tree-ui.js';
import { artsPage } from '../src/role-ui.js';

const quiet=()=>{},rng=()=>.71;
function duel(tier=0) {
  const s=swordTrial(tier,false,true),p=s.hero,a=p.swordplay;
  const m={...monster(555),hp:900,max:900};
  a.focus=5;
  Object.assign(p,{x:520,y:BASE,dir:1});
  Object.assign(s.floor,{open:true,started:true,aperture:1,blocks:[],ledges:[],objects:[],enemies:[m]});
  const press=(i={})=>fighterStep(s,i,STEP,quiet,rng);
  function wait(n,i) {for(let t=0;t<n;t++) press(i);}
  return {s,p,a,m,press,wait};
}
test('刀客 0～9 階保留職業編號與六十五項配點，九階練習裝入五套刀法與終焉',()=>{
  const s=swordTrial(9,false,true,true),p=s.hero;
  assert.deepEqual([p.career.job,JOBS[p.career.job].name,JOBS[p.career.job].mark],[6,'刀客','刀']);
  assert.equal(Object.keys(swordTree).length,65);
  assert.deepEqual([p.career.primary,...p.career.slots],['firstScroll','secondScroll','heavenGate','myriadSwords','worldCut','bladeEnd']);
  assert.equal(p.swordplay.focus,100);
  assert.ok(s.floor.started && s.floor.open);
  for(const page of [swordTreePage(p),artsPage(p)]) {
    assert.match(page,/刀客/);assert.match(page,/劍心/);
    assert.doesNotMatch(page,/劍士|劍意|飛劍|御劍|劍陣|萬劍歸宗|NaN|undefined/);
  }
});
test('劍心每 25 點強化一次，冷卻以出手當時為準，極意追擊和殘影分段蓄力',()=>{
  for(const focus of [5,24,25,49,50,74,75,99,100]) {
    const {p,m,a,press,wait}=duel();
    a.focus=focus;
    assert.equal(bladeTempo(a),focus>=25?1.15:1);
    const cd=focus>=50?1.275:1.5;
    assert.equal(recharge(p,'moonCut'),cd);
    press({skill:true});wait(25);
    assert.ok(Math.abs(900-m.hp-2*attackPower(p)*(1+(focus>=75?.25:0)+(focus===100?.5:0)))<1e-8);
    assert.equal(a.focus,Math.min(100,focus-5+16*(1+Number(focus>=75)+Number(focus===100))));
    assert.ok(Math.abs(p.career.timers.moonCut-(cd-25*STEP))<1e-8);
  }
});
test('完美拔刀限定原技能、按時追擊仍付魔力，零階不能無限連按',()=>{
  const {a,m,p,press,wait}=duel();
  press({second:true});wait(8);
  assert.equal(press({second:true}),undefined);wait(6);
  assert.equal(bladeCue(a),'追斬');
  assert.equal(press({second:true}),'drawCut');
  assert.ok(Math.abs(900-m.hp-12.5*attackPower(p))<1e-8);assert.equal(a.focus,35);
  assert.ok(a.mp>83 && a.mp<85);
  wait(18);assert.equal(press({second:true}),undefined);
  const q=duel();q.press({second:true});q.wait(36);
  assert.equal(q.press({second:true}),undefined);
  const last=duel();last.press({second:true});last.wait(16);last.a.mp=1;
  assert.equal(last.press({second:true}),undefined);
  assert.equal(last.a.focus,10);
});
test('居合點按、金光放開、過蓄與換鍵中止，J 自訂鍵沿用同一判定',()=>{
  function hit(frames) {
    const {p,a,m,press,wait}=duel(3);
    if(frames) {
      press({second:true,heldArts:2});wait(frames-1,{heldArts:2});
      assert.equal(a.mp,100);assert.equal(m.hp,900);
      if(frames===27) assert.equal(bladeCue(a),'放開');
    }
    assert.equal(press(frames?{}:{second:true}),'flyingBlade');
    assert.equal(p.swordplay.mp,92);
    return [900-m.hp,a.focus];
  }
  const [tap,gain]=hit(0),[perfect,focus]=hit(27),[late]=hit(48);
  assert.ok(Math.abs(perfect-tap*1.5)<1e-8);assert.equal(focus,gain+20);
  assert.ok(Math.abs(late-tap*1.25)<1e-8);
  const {p,a,press,wait}=duel(3);
  press({second:true,heldArts:2});assert.ok(equipArt(p,5,'flyingBlade'));
  press();assert.equal(a.mp,100);
  press({attack:true,attackStart:true,heldArts:32});wait(24,{attack:true,heldArts:32});
  assert.equal(press(),'flyingBlade');assert.equal(a.focus,32);
});
test('踏風斬精準閃避與格擋只接一擊，正面受擊扣劍心，定心能緩和',()=>{
  const {s,p,a,m}=duel(),hp=p.hp;
  Object.assign(m,{x:p.x+17,wind:.12,target:'hero'});
  step(s,{third:true},STEP,quiet,rng);
  assert.equal(a.focus,35);assert.equal(p.hp,hp);
  raidHit(p,m,9,false,quiet);assert.ok(p.hp<hp);assert.equal(a.focus,10);
  const q=duel(7);q.a.focus=100;
  raidHit(q.p,q.m,9,false,quiet);
  assert.equal(q.a.focus,85);
  const r=duel();r.press({third:true});r.wait(15);raidHit(r.p,r.m,9,false,quiet);
  assert.equal(r.a.focus,0);
});
test('瞬影與終式在牆前停止，不穿關閉的電梯門，未標記的後來者不受傷',()=>{
  for(const n of [2,9]) {
    const {s,p,m,a,press,wait}=duel(n);
    a.focus=n===9?20:10;
    if(n===9) equipArt(p,1,'worldCut');
    s.floor.blocks=[{x:542,w:10,h:100,hp:8,max:8}];
    press({second:true});assert.ok(p.x<=528);wait(48);
    assert.equal(a.focus,0);assert.equal(m.hp,900);
    const r=duel(n);r.a.focus=n===9?20:10;if(n===9) equipArt(r.p,1,'worldCut');r.p.x=GATE-45;r.s.floor.open=false;r.m.x=GATE+33;
    r.press({second:true});r.wait(48);
    assert.ok(r.p.x<=GATE-12);assert.equal(r.m.hp,900);
  }
  const q=duel(9);q.a.focus=20;q.press({fourth:true});q.wait(34);const prior=q.a.focus;
  const other=monster(q.m.x);q.s.floor.enemies=[other];q.wait(40);
  assert.equal(other.hp,other.max);assert.equal(q.a.focus,prior);
});
test('擊殺後停止後續連斬與回復，換樓後不帶出舊斬痕',()=>{
  const {p,a,m,press,wait}=duel(1);
  a.focus=75;const kills=p.kills;
  m.hp=.1;press({second:true});wait(25);
  assert.equal(p.kills,kills+1);assert.equal(a.focus,80);
  const q=duel(9);q.a.focus=20;q.press({fourth:true});q.wait(34);const hp=q.m.hp;
  q.s.floor={...q.s.floor};q.wait(45);assert.equal(q.m.hp,hp);
});
test('鏡像保護啟動後不吃殘影追擊的延遲斬傷',()=>{
  const match=beginRaid(raidTrial(3,'',true,true)),s=match.battle;
  const m=s.floor.enemies[0],p=s.hero,hp=m.hp;
  p.x=m.x-28;p.dir=1;p.swordplay.focus=75;
  advanceRaid(match,{skill:true},quiet,rng);
  assert.ok(m.hp<hp);
  const before=m.hp;
  s.duel.room.mirrors={index:1};
  for(let i=0;i<15;i++) advanceRaid(match,{},quiet,rng);
  assert.equal(m.hp,before);
});
test('舊五格和七格依比例換算、保留鍵位、資產和備份。損壞或混用欄位不覆蓋舊檔',()=>{
  const key='survivalworld:prototype:v1';
  for(const [t,n,expected] of [[0,0,0],[0,3,60],[0,5,100],[7,5,71],[9,7,100],[0,6,null],[9,-1,null],[9,8,null],[0,1.5,null],[0,1,null]]) {
    const s=swordTrial(t,false,true),p=s.hero,a=p.swordplay;
    delete a.focus;delete a.mp;a.intent=n;if(n===1)a.mp=50;
    p.career.timers.drawCut=3.7;
    const old=JSON.stringify({state:s,version:24}),file=trialStore();
    file.setItem(key,old);
    const save=storage(()=>file,quiet),next=save.read();
    if(expected===null) {
      assert.equal(next,null);assert.equal(save.write(swordTrial(0)),false);
      assert.equal(file.getItem(key),old);continue;
    }
    delete a.intent;a.focus=expected;a.mp=100;
    assert.deepEqual(next,s);
    assert.ok(save.write(next));assert.equal(file.getItem(key+':backup-v24'),old);
    assert.deepEqual(storage(()=>file,quiet).read(),s);
  }
});
test('隔離練習靶可重複試刀，不反擊、不產掉落或累積擊殺，普通試演仍會攻擊',()=>{
  const s=swordTrial(0,false,false,true),p=s.hero,f=s.floor,first=f.enemies[0];
  const hp=p.hp,kills=p.kills,home=structuredClone(s.home);
  assert.equal(f.limit,null);first.hp=1;p.swordplay.focus=5;
  step(s,{second:true},STEP,quiet,rng);
  assert.equal(first.hp,first.max);
  p.x=first.x-14;const x=first.x;
  for(let i=0;i<160;i++) step(s,{},STEP,quiet,rng);
  assert.equal(p.hp,hp);assert.equal(p.kills,kills);assert.equal(first.x,x);
  assert.equal(f.loot.length,0);assert.deepEqual(s.home,home);
  assert.ok(storage(trialStore,quiet).write(s));
  const other=duel();other.m.x=other.p.x+10;other.m.wind=STEP;other.m.target='hero';
  step(other.s,{},STEP,quiet,rng);assert.ok(other.p.hp<hp);
});
