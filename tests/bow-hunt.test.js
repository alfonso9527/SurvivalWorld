import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP, GATE, BASE, monster } from '../src/data.js';
import { bowTrial } from '../src/bow-trial.js';
import { bowScene, bowTarget, readBow, bowDefense, bowCost } from '../src/bow-state.js';
import { huntGroups, huntCue, huntHint } from '../src/bow-resonance.js';
import { bowTreePage } from '../src/bow-ui.js';
import { heroAttackPower } from '../src/attack-power.js';
import { step, fighterStep } from '../src/game.js';
import { equipArt, recharge } from '../src/careers.js';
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
  run({skill:true});assert.equal(p.bow.intent,10000);assert.ok(p.career.timers.allArrows>0);
  const lower=range(1,8);lower.run({attack:true},70);
  assert.equal(lower.m.targets.get(lower.enemies[0]).charged,undefined);
  const o=monster(480);o.hp=o.max=1e8;s.floor.enemies.push(o);
  lodge(m,o,99);run({fifth:true});run({},130);
  assert.equal(m.targets.get(o).charged,99);
  assert.ok(o.max-o.hp>0 && o.max-o.hp<1e6);
});
test('零箭意空場萬箭歸宗立即補滿，沒有實射、溢出回魔、護盾或新留矢',()=>{
  const {p,m,run,hits}=range(0);
  assert.equal(p.bow.intent,0);
  run({skill:true});
  assert.equal(p.bow.intent,10000);assert.equal(p.career.timers.allArrows,6);
  assert.ok(p.bow.mp>=88 && p.bow.mp<89);
  assert.equal(m.arrows.length+m.shield+m.credit+m.targets.size+hits.length,0);
  p.bow.intent=1;run({skill:true});assert.equal(p.bow.intent,1);
});
test('自己和敵人皆已滿或魔力不足時不扣費、不開冷卻，換鍵後仍可補滿',()=>{
  const {p,m,run,enemies:[o]}=range();
  const t=lodge(m,o,10000);
  p.bow.intent=10000;run({skill:true});
  assert.equal(p.bow.mp,100);assert.equal(m.gatherAt,undefined);
  assert.ok(!p.career.timers.allArrows);
  t.charged=2200;p.bow.intent=4387;p.bow.mp=11;run({skill:true});
  assert.equal(p.bow.intent,4387);assert.ok(!p.career.timers.allArrows);assert.equal(t.charged,2200);
  p.bow.mp=50;assert.ok(equipArt(p,1,'allArrows'));
  run({second:true});assert.equal(p.bow.intent,10000);assert.equal(t.charged,10000);
  assert.equal(p.career.timers.allArrows,recharge(p,'allArrows'));
});
test('萬箭歸宗逐敵補滿，不改鎖定或敵人生命。射日重疊不重複引爆同一批箭',()=>{
  const {m,p,enemies:[a,b],run,hits}=range(2);
  const x=lodge(m,a,3000),y=lodge(m,b,800);
  m.lock=a;p.bow.intent=152;
  assert.equal(huntCue(p,m,'allArrows'),'');assert.equal(huntCue(p,m,'sunShot'),'留矢 30%');
  run({skill:true});
  assert.equal(p.bow.intent,10000);assert.equal(m.lock,a);assert.deepEqual(hits,[]);
  assert.deepEqual([x.stuck,x.charged,y.stuck,y.charged],[10000,10000,10000,10000]);
  assert.equal(huntCue(p,m,'sunShot'),'留矢 100%');
  assert.equal(m.shield+m.chain+m.credit+m.arrows.length,0);
  assert.equal(a.hp,a.max);assert.equal(b.hp,b.max);
  run({fifth:true});assert.equal(p.bow.intent,0);
  assert.equal(m.sun.power,heroAttackPower(p)*10000);
  run({},130);
  for(const o of [a,b]) {
    const amounts=hits.filter(h=>h.source==='finish' && h.target===o).map(h=>h.amount);
    assert.deepEqual(amounts,[...Array(8).fill(12e6),4e6]);
  }
  assert.deepEqual([x.stuck,x.charged,y.stuck,y.charged],[10000,0,10000,0]);
});
test('低階回天箭仍能回收留矢，星矢再生保留兩成，不觸發引爆',()=>{
  const {m,p,enemies:[o],run,hits}=range();
  const t=lodge(m,o,3000);p.bow.intent=100;
  assert.ok(equipArt(p,0,'recallArrows'));run({skill:true});
  assert.equal(t.stuck,600);assert.equal(t.charged,600);
  assert.equal(p.bow.intent,100);assert.ok(o.hp<o.max);assert.ok(!hits.some(h=>h.source==='finish'));
});
test('射日九輪直傷與燃燒保留原倍率，太陽重疊仍只引爆原目標一次，途中按 K 不改射日快照',()=>{
  const {p,m,enemies:[a,b],run,hits}=range(2);
  p.bow.intent=2000;const power=2000*heroAttackPower(p);
  const x=lodge(m,a,4600),y=lodge(m,b,800);
  run({fifth:true});run({},68);
  assert.equal(m.sun.power,power);assert.equal(m.sun.impact,1);
  assert.equal(x.charged,3400);assert.equal(y.charged,0);
  assert.deepEqual(hits.filter(h=>h.source==='finish').map(h=>h.amount),[12e6,8e6]);
  assert.equal(m.burns.length,2);assert.equal(m.burns[0].damage,power*2*.05);
  run({skill:true});assert.equal(x.charged,10000);assert.equal(y.charged,10000);
  assert.equal(m.sun.power,power);assert.equal(p.bow.intent,10000);
  run({},70);assert.equal(m.sun.impact,9);
  assert.deepEqual(hits.filter(h=>h.source==='finish').map(h=>h.amount),[12e6,8e6,...Array(16).fill(12e6)]);
  assert.equal(p.bow.intent,10000);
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
test('深層星門破綻、反擊、冰凍和護盾不改變引爆百分比，鏡像遮蔽禁止射日',()=>{
  const {battle:s}=beginRaid(raidTrial(9,'fang','archer',true)),p=s.hero,d=s.duel,o=s.floor.enemies[0];
  d.deep=true;d.breach=200;d.open=2;d.room={mirrors:true,shield:true};o.ice=1;
  o.hp=o.max=1e8;
  const m=bowScene(p,s.floor),t=lodge(m,o,1200);
  const hit=raidDamage(d,quiet),cast=(i={})=>fighterStep(s,i,STEP,quiet,rng,hit);
  cast({skill:true});assert.equal(p.bow.intent,10000);
  cast({fifth:true});assert.equal(t.charged,1200);assert.equal(o.hp,o.max);assert.ok(!p.career.timers.sunShot);
  d.room.mirrors=false;cast({fifth:true});for(let i=0;i<68;i++) cast();
  assert.equal(d.sources.finish,12e6);assert.equal(t.charged,0);
});
test('萬箭歸宗補滿與冷卻可存檔，射日途中換場與重讀不會複製留矢或神影',()=>{
  const s=bowTrial(9),p=s.hero,m=bowScene(p,s.floor),o=s.floor.enemies[0];
  const t=bowTarget(m,o);
  fighterStep(s,{skill:true},STEP,quiet,rng);
  assert.equal(t.charged,10000);assert.equal(t.stuck,10000);
  const mem=trialStore(),db=storage(()=>mem,assert.fail);
  assert.ok(db.write(s));const saved=db.read().hero;
  assert.equal(saved.bow.intent,10000);assert.equal(saved.career.timers.allArrows,6);
  assert.equal(readBow(saved.bow),undefined);
  fighterStep(s,{fifth:true},STEP,quiet,rng);
  fighterStep(s,{third:true},STEP,quiet,rng);assert.equal(m.clones,12);
  assert.ok(db.write(s));const restored=db.read().hero;
  assert.deepEqual(restored.bow,p.bow);assert.equal(readBow(restored.bow),undefined);
  const next=bowScene(p,{enemies:[]});assert.equal(next.targets.size,0);assert.equal(next.clones,0);
});
test('第二層任務、筆記、回顧及九階技能頁共用追獵規則',()=>{
  const s=bowTrial(9);
  for(const text of [errandStories[2].ask,floorCourses.find(x=>x?.n===2).steps.find(x=>x.id==='keys').text,
    noteAction(s,{id:'keys'}).line,bowTreePage(s.hero,9)]) assert.ok(text.includes(huntHint));
});
for(const gather of [false,true]) test('零箭意挑戰 3 億生命亞當 · '+(gather?'先疊留矢再補滿箭意射日':'原本直接射日打法'),()=>{
  const s=metroTrial(new URLSearchParams({job:'archer',mode:'boss'})),p=s.hero,z=s.floor.rooms[0],b=s.elevator.metropolis;
  z.active=true;
  assert.equal(b.hp,3e8);assert.equal(p.bow.intent,0);
  let fired=false,prepared=false,t=0;
  for(;t<370 && !s.dead && b.hp;t++) {
    const input={third:t===0,fourth:t===9,attack:true,attackStart:t===0};
    if(gather && !prepared && p.bow.intent>=5000) {input.skill=true;prepared=true;}
    else if(!fired && (prepared || p.bow.intent>=6000)) {input.fifth=true;fired=true;}
    step(s,input,STEP,quiet,rng);
  }
  assert.ok(fired);assert.equal(b.hp,0);assert.ok(p.hp>0 && p.godSlayer);
  assert.equal(t,gather?272:297);
});

test('滿箭意仍可補敵人缺少的留矢，再次施放不溢出，也不跨越封閉艙門',()=>{
  const {s,p,m,enemies:[o],run}=range();
  p.bow.intent=10000;
  const t=lodge(m,o,10000);t.charged=8800;
  assert.equal(bowCost(p,'allArrows',[o]),'');
  run({skill:true});assert.equal(t.charged,10000);
  assert.equal(t.stuck,10000);assert.equal(m.lock,o);
  assert.equal(bowCost(p,'allArrows',[o]),'箭意已滿');
  run({},361);
  const outside=dummyEnemy(GATE+100);
  s.floor.enemies.push(outside);
  assert.ok(!m.targets.has(outside));
  s.floor.open=false;s.floor.aperture=0;p.x=GATE-80;
  run({skill:true});assert.equal(p.career.timers.allArrows,0);
  assert.ok(!m.targets.has(outside));
  s.floor.open=true;s.floor.aperture=1;
  run({skill:true});assert.equal(m.targets.get(outside).charged,10000);
  assert.equal(t.charged,10000);
});
function dummyEnemy(x) {return {...monster(x),y:BASE,max:1e8,hp:1e8};}
test('萬箭歸宗尊重神之留矢上限，範圍含遠敵，不掛給障礙、已死亡或稍後出生的敵人',()=>{
  const {s,p,m,enemies:[a,b],run}=range(2);
  delete p.bow.sp.godQuiver;
  a.x=2100;b.hp=0;
  const wall={x:650,w:24,h:30,hp:100,max:100};
  s.floor.blocks.push(wall);
  run({skill:true});
  assert.equal(p.bow.intent,10000);
  assert.equal(m.targets.size,1);assert.equal(m.targets.get(a).charged,5000);
  assert.equal(m.targets.get(a).stuck,5000);assert.equal(huntCue(p,m,'sunShot'),'留矢 50%');
  assert.equal(wall.hp,100);assert.ok(!m.targets.has(wall) && !m.targets.has(b));
  const next=dummyEnemy(510);s.floor.enemies.push(next);run();
  assert.ok(!m.targets.has(next));
});
test('亞當開場零箭意直接 K → O，無須普攻或神影即可在第九輪擊殺',()=>{
  const s=metroTrial(new URLSearchParams({job:'archer',mode:'boss'}));
  const p=s.hero,z=s.floor.rooms[0],o=z.enemies[0],b=s.elevator.metropolis;
  z.active=true;
  assert.equal(p.bow.intent,0);
  step(s,{skill:true},STEP,quiet,rng);
  const m=readBow(p.bow);
  assert.equal(b.hp,3e8);assert.equal(m.clones,0);
  assert.equal(p.bow.intent,10000);assert.equal(m.targets.get(o).charged,10000);
  step(s,{fifth:true},STEP,quiet,rng);
  assert.equal(p.bow.intent,0);
  for(let i=0;i<124;i++) step(s,{},STEP,quiet,rng);
  assert.equal(m.sun.impact,8);assert.ok(b.hp>0);
  step(s,{},STEP,quiet,rng);
  assert.equal(m.sun.impact,9);assert.equal(b.hp,0);assert.ok(p.godSlayer);
});
