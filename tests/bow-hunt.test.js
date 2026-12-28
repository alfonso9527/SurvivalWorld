import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP, GATE, BASE, monster } from '../src/data.js';
import { bowTrial } from '../src/bow-trial.js';
import { bowScene, bowTarget, readBow, bowDefense } from '../src/bow-state.js';
import { huntGroups, huntCue, huntHint } from '../src/bow-resonance.js';
import { bowTreePage } from '../src/bow-ui.js';
import { heroAttackPower } from '../src/attack-power.js';
import { step, fighterStep } from '../src/game.js';
import { raidDamage, beginRaid } from '../src/raid.js';
import { raidTrial } from '../src/promotion-trial.js';
import { metroTrial } from '../src/metro-trial.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';

const rng=()=>.99,quiet=()=>{};
function range(n=1,tier=9) {
  const s=bowTrial(tier),p=s.hero,m=bowScene(p,s.floor);
  const enemies=Array.from({length:n},(_,i)=>({...monster(500+i*45),y:BASE,hp:1e8,max:1e8}));
  s.floor.enemies=enemies;
  const hits=[],emit=(k,text,x,y,c,h)=>{if(h) hits.push(h);};
  const run=(i={},frames=1)=>{for(let j=0;j<frames;j++) fighterStep(s,i,STEP,emit,rng);};
  return {s,p,m,enemies,hits,run};
}
function lodge(m,o,n) {
  const t=bowTarget(m,o);t.stuck=n;t.charged=n;return t;
}

test('十二神影無須長按即可追射，繼承一半、每影六箭，代死後剩十一影',()=>{
  const {p,m,run,enemies:[o]}=range();
  p.bow.sp={twelveBows:1};
  run({third:true});run({},11);assert.equal(p.bow.intent,0);
  run();assert.equal(p.bow.intent,72);assert.equal(m.targets.get(o).charged,72);
  assert.equal(o.max-o.hp,heroAttackPower(p)*.25*.5*72);
  p.bow.sp.mirrorLife=1;bowDefense(p,1e7,quiet);
  assert.equal(m.clones,11);
  run({},12);assert.equal(p.bow.intent,72+66);
  m.buff.clones=STEP;run({},24);assert.equal(p.bow.intent,138);
  assert.equal(m.clones,0);
});
test('神影遵守指定目標、死亡換敵與實牆，隔著封閉艙門也不發射',()=>{
  const {s,p,m,run,enemies:[a,b]}=range(2);
  p.bow.sp={twelveBows:1};m.pinned=b;
  run({third:true});run({},12);assert.equal(a.hp,a.max);assert.ok(b.hp<b.max);
  b.hp=0;run({},12);assert.ok(a.hp<a.max);assert.equal(m.lock,a);
  const n=p.bow.intent;
  s.floor.blocks=[{x:465,w:18,h:90,hp:1e6}];
  run({},24);assert.equal(p.bow.intent,n);
  s.floor.blocks=[];s.floor.open=false;s.floor.aperture=0;p.x=GATE-70;
  run({},24);assert.equal(p.bow.intent,n);
  s.floor.open=true;s.floor.aperture=1;p.carry={type:'chair'};
  run({},24);assert.equal(p.bow.intent,n);
});
test('空射只回箭意，低階不獲得引爆，九階未滿百支不結算比例',()=>{
  const {s,p,m,run}=range(0);
  run({attack:true},120);assert.ok(p.bow.intent>0);assert.equal(m.targets.size,0);
  run({skill:true});assert.ok(!p.career.timers.allArrows);
  const lower=range(1,8);lower.run({attack:true},70);
  assert.equal(lower.m.targets.get(lower.enemies[0]).charged,undefined);
  const o=monster(480);o.hp=o.max=1e8;s.floor.enemies.push(o);
  lodge(m,o,99);run({skill:true});
  assert.ok(o.max-o.hp>0 && o.max-o.hp<1e6);
});
test('萬箭歸宗按各敵上限引爆，星矢再生留下的箭不重複引爆',()=>{
  const {m,p,enemies:[a,b],run,hits}=range(2);
  b.max=b.hp=2e8;
  const x=lodge(m,a,3000),y=lodge(m,b,800);
  m.lock=a;assert.equal(huntCue(p,m,'allArrows'),'引爆 30%');
  const original=p.bow.intent;
  run({skill:true});
  assert.deepEqual(hits.filter(h=>h.source==='finish').map(h=>h.amount),[30e6,16e6]);
  assert.equal(x.stuck,600);assert.equal(y.stuck,160);assert.equal(x.charged+y.charged,0);
  assert.equal(p.bow.intent,original);
  run({},370);run({skill:true});assert.equal(hits.filter(h=>h.source==='finish').length,2);
  assert.equal(x.stuck,120);assert.equal(y.stuck,32);
});
test('射日九輪直傷與燃燒保留原倍率，太陽重疊仍只引爆原目標一次，K 可收掉餘量',()=>{
  const {p,m,enemies:[a,b],run,hits}=range(2);
  p.bow.intent=2000;const power=2000*heroAttackPower(p);
  const x=lodge(m,a,4600),y=lodge(m,b,800);
  run({fifth:true});run({},68);
  assert.equal(m.sun.power,power);assert.equal(m.sun.impact,1);
  assert.equal(x.charged,3400);assert.equal(y.charged,0);
  assert.deepEqual(hits.filter(h=>h.source==='finish').map(h=>h.amount),[12e6,8e6]);
  assert.equal(m.burns.length,2);assert.equal(m.burns[0].damage,power*2*.05);
  run({skill:true});assert.equal(x.charged,0);
  run({},70);assert.equal(m.sun.impact,9);
  assert.deepEqual(hits.filter(h=>h.source==='finish').map(h=>h.amount),[12e6,8e6,34e6]);
  assert.equal(p.bow.intent,18);
});
test('射日可逐輪使用新命中的留矢，已爆箭身不佔用新箭的引爆額度',()=>{
  const {p,m,enemies:[o],run}=range();
  const t=lodge(m,o,10000);
  p.bow.intent=1;run({fifth:true});run({},68);
  assert.equal(t.stuck,10000);assert.equal(huntGroups(t),88);
  run({attack:true});
  assert.ok(t.charged>8800 && t.stuck===10000);
  run({},70);
  assert.ok(t.charged<100);assert.equal(t.stuck,10000);
});
test('深層星門破綻、反擊、冰凍和護盾不改變引爆百分比，鏡像遮蔽禁止拔箭',()=>{
  const {battle:s}=beginRaid(raidTrial(9,'fang','archer',true)),p=s.hero,d=s.duel,o=s.floor.enemies[0];
  d.deep=true;d.breach=200;d.open=2;d.room={mirrors:true,shield:true};o.ice=1;
  o.hp=o.max=1e8;
  const m=bowScene(p,s.floor),t=lodge(m,o,1200);
  const cast=()=>fighterStep(s,{skill:true},STEP,quiet,rng,raidDamage(d,quiet));
  cast();assert.equal(t.charged,1200);assert.equal(o.hp,o.max);assert.ok(!p.career.timers.allArrows);
  d.room.mirrors=false;cast();
  assert.equal(d.sources.finish,12e6);assert.equal(t.charged,0);
});
test('九階練習靶復原仍會消耗引爆機會，換場與重讀不會複製留矢或神影',()=>{
  const s=bowTrial(9),p=s.hero,m=bowScene(p,s.floor),o=s.floor.enemies[0];
  const t=lodge(m,o,10000);
  fighterStep(s,{skill:true},STEP,quiet,rng);
  assert.equal(t.charged,0);assert.equal(t.stuck,2000);
  fighterStep(s,{third:true},STEP,quiet,rng);assert.equal(m.clones,12);
  const mem=trialStore(),db=storage(()=>mem,assert.fail);
  assert.ok(db.write(s));const restored=db.read().hero;
  assert.deepEqual(restored.bow,p.bow);assert.equal(readBow(restored.bow),undefined);
  const next=bowScene(p,{enemies:[]});assert.equal(next.targets.size,0);assert.equal(next.clones,0);
});
test('第二層任務、筆記、回顧及九階技能頁共用追獵規則',()=>{
  const s=bowTrial(9);
  for(const text of [errandStories[2].ask,floorCourses.find(x=>x?.n===2).steps.find(x=>x.id==='keys').text,
    noteAction(s,{id:'keys'}).line,bowTreePage(s.hero,9)]) assert.ok(text.includes(huntHint));
});
for(const solar of [false,true]) test('零箭意挑戰 3 億生命亞當 · '+(solar?'射日持續追擊':'萬箭歸宗滿額引爆'),()=>{
  const s=metroTrial(new URLSearchParams({job:'archer',mode:'boss'})),p=s.hero,z=s.floor.rooms[0],b=s.elevator.metropolis;
  z.active=true;
  assert.equal(b.hp,3e8);assert.equal(p.bow.intent,0);
  let fired=false,t=0;
  for(;t<370 && !s.dead && b.hp;t++) {
    const input={third:t===0,fourth:t===9,attack:true,attackStart:t===0};
    if(!fired && p.bow.intent>=(solar?6000:10000)) {input[solar?'fifth':'skill']=true;fired=true;}
    step(s,input,STEP,quiet,rng);
  }
  assert.ok(fired);assert.equal(b.hp,0);assert.ok(p.hp>0 && p.godSlayer);
  assert.equal(t,solar?297:272);
});
