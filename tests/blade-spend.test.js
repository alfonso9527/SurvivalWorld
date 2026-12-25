import test from 'node:test';
import assert from 'node:assert/strict';
import { swordTrial } from '../src/sword-trial.js';
import { equipArt, beginArt, equippedArt } from '../src/careers.js';
import { swordArts } from '../src/sword-data.js';
import { focusCost, readMotion } from '../src/sword-focus.js';
import { bookFor, finalBlade } from '../src/blade-routes.js';
import { makeLook } from '../src/fashion.js';
import { artsPage } from '../src/role-ui.js';
import { fighterStep } from '../src/game.js';
import { STEP } from '../src/data.js';
import { raidTrial } from '../src/promotion-trial.js';
import { beginRaid, advanceRaid } from '../src/raid.js';

const quiet=()=>{},rng=()=>.71;
function practice(tier,focus) {
  const s=swordTrial(tier,false,true,true),p=s.hero,a=p.swordplay;
  a.focus=focus;
  const hit=(i={})=>fighterStep(s,i,STEP,quiet,rng);
  const wait=(n,i)=>{for(let t=0;t<n;t++) hit(i);};
  return {s,p,a,hit,wait};
}
test('刀客每個主動鍵都要劍心，含開關、藏鋒、防禦與合招。不足不扣款或改狀態',()=>{
  assert.equal(focusCost(null),0);
  for(const [key,art] of Object.entries(swordArts)) {
    const cost=key===finalBlade?1:bookFor(key)?20:art.mp>=10?10:5;
    assert.equal(focusCost(key),cost,key);
    const {s,p,a}=practice(9,cost-1);
    if(key==='storedEdge') a.mp=10;
    if(equippedArt(p,0)!==key) assert.ok(equipArt(p,0,key));
    const ctx={marks:s.floor.enemies},prior=structuredClone(p);
    assert.equal(beginArt(p,0,quiet,ctx),undefined,key);
    assert.deepEqual(p,prior,key);
    a.focus=cost+3;
    assert.equal(beginArt(p,0,quiet,ctx),key);
    assert.equal(a.focus,key===finalBlade?0:3,key);
    const paid=a.focus;
    assert.equal(beginArt(p,0,quiet,ctx),undefined);
    assert.equal(a.focus,paid);
  }
});
test('零階由普攻起手，挑月、拔刀、千鋒按段回復，連招只獎勵一次',()=>{
  const {p,a,hit}=practice(0,0);
  assert.equal(hit({skill:true}),undefined);
  assert.equal(a.mp,100);assert.equal(p.career.timers.moonCut,undefined);
  hit({attack:true});assert.equal(a.focus,6);
  hit({skill:true});assert.equal(a.focus,17);
  hit({second:true});assert.equal(a.focus,22);
  hit({fifth:true});assert.equal(a.focus,32);
  assert.match(artsPage(p),/消耗 10 劍心 · 18 MP/);
});
test('疾風五段逐次蓄心，裂空每段掃中多敵也只回一次，延遲段不能重複收費',()=>{
  const q=practice(1,5);
  assert.equal(q.hit({skill:true}),'swiftPierce');
  assert.equal(q.a.focus,10);
  for(const [n,value] of [[4,20],[3,30],[3,40],[4,50]]) {
    q.wait(n);assert.equal(q.a.focus,value);
  }
  q.wait(20);assert.equal(q.a.focus,50);
  const r=practice(5,10);
  assert.equal(r.hit({second:true}),'rainBlades');
  assert.equal(r.a.focus,10);
  assert.equal(r.s.floor.enemies.filter(m=>m.hp<m.max).length,2);
  r.wait(25);assert.equal(r.a.focus,40);
});
test('拔刀追斬再次扣款，蓄力放開時重新檢查，沒命中或只拆牆也照付',()=>{
  const q=practice(0,5);
  q.hit({second:true});q.wait(14);
  assert.equal(q.a.focus,10);q.p.dir=-1;
  assert.equal(q.hit({second:true}),'drawCut');
  assert.equal(q.a.focus,5);
  const r=practice(3,5);
  r.hit({skill:true,heldArts:1});assert.ok(readMotion(r.a).hold);
  assert.equal(r.a.focus,5);r.a.focus=4;
  assert.equal(r.hit(),undefined);assert.equal(r.a.mp,100);
  assert.equal(r.p.career.timers.flyingBlade,undefined);
  const t=practice(0,10);
  t.s.floor.blocks=[{x:t.p.x+21,w:10,h:100,hp:20,max:20}];
  t.hit({second:true});t.wait(24);
  assert.ok(t.s.floor.blocks[0].hp<20);assert.equal(t.a.focus,5);
});
test('J 裝合招入副本，零劍心點按不誤出招，長按普攻蓄滿再放開施放',()=>{
  const match=beginRaid(raidTrial(9,'',true,true)),s=match.battle,p=s.hero,a=p.swordplay,m=s.floor.enemies[0];
  p.x=m.x-25;p.dir=1;
  const press=i=>advanceRaid(match,i,quiet,rng);
  const start={attack:true,attackStart:true};
  assert.equal(equippedArt(p,5),'firstScroll');assert.equal(a.focus,0);
  const hp=m.hp;
  press(start);press({});assert.equal(m.hp,hp);
  press(start);
  for(let n=0;n<90;n++) press({attack:true});
  assert.ok(a.focus>=20);assert.equal(p.career.timers.firstScroll,undefined);
  press({});press(start);assert.ok(p.career.timers.firstScroll>0);
  assert.equal(equippedArt(p,5),'firstScroll');
});
test('九階一鍵合招只扣一次，首領鏡像擋下後續段落時不回劍心',()=>{
  const q=practice(9,20);
  q.s.floor.enemies=[];
  q.hit({attack:true,attackStart:true});assert.equal(q.a.focus,0);
  q.wait(130);assert.equal(q.a.focus,0);assert.equal(readMotion(q.a).auto,null);
  const match=beginRaid(raidTrial(3,'',true,true)),s=match.battle,p=s.hero;
  equipArt(p,0,'swiftPierce');p.x=s.floor.enemies[0].x-25;p.swordplay.focus=5;
  advanceRaid(match,{skill:true},quiet,rng);
  const first=p.swordplay.focus;assert.ok(first>0);
  s.duel.room.mirrors={index:1};
  for(let n=0;n<25;n++) advanceRaid(match,{},quiet,rng);
  assert.equal(p.swordplay.focus,first);
});
test('刀客的天賦、時裝主動技同樣要蓄心，無傷害的增益不回心',()=>{
  for(const key of ['sprint','echo','foxfire']) {
    const {p,a,hit}=practice(0,4);
    p.traits=[0,11];p.talent.grades={0:0,11:3};p.look=makeLook('fox');
    assert.ok(equipArt(p,0,key));assert.equal(hit({skill:true}),undefined);
    assert.equal(a.focus,4);a.focus=5;
    assert.equal(hit({skill:true}),key);assert.equal(a.focus,key==='sprint'?0:10);
  }
});
