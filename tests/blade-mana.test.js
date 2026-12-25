import test from 'node:test';
import assert from 'node:assert/strict';
import { monster, BASE, STEP } from '../src/data.js';
import { fighterStep } from '../src/game.js';
import { bladeRegen, focusManaHint } from '../src/sword-data.js';
import { breakFocus, readMotion } from '../src/sword-focus.js';
import { swordTrial } from '../src/sword-trial.js';
import { JOBS, equipArt } from '../src/careers.js';
import { beginRaid, advanceRaid } from '../src/raid.js';
import { raidTrial } from '../src/promotion-trial.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';
import { artsPage } from '../src/role-ui.js';
import { swordTreePage } from '../src/sword-tree-ui.js';
import { updateVitals } from '../src/vitals.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';

const quiet=()=>{},rng=()=>.81,close=(n,x)=>assert.ok(Math.abs(n-x)<1e-7,n+' ≠ '+x);
function practice(tier=0,count=1) {
  const s=swordTrial(tier,false,true),p=s.hero,a=p.swordplay;
  Object.assign(p,{x:520,y:BASE,dir:1});
  Object.assign(a,{focus:100,mp:40});
  Object.assign(s.floor,{started:true,open:true,aperture:1,blocks:[],ledges:[],
    enemies:Array.from({length:count},(_,i)=>({...monster(551+10*i),hp:500,max:500}))});
  let elapsed=0;
  const frame=(keys={})=>{elapsed+=STEP;return fighterStep(s,keys,STEP,quiet,rng);};
  const wait=n=>{for(let j=0;j<n;j++) frame();};
  return {s,p,a,frame,wait,net:()=>a.mp-40-bladeRegen*elapsed};
}
test('零階天生極意按敵人數回魔，普攻每次出手的 4 MP 另計，殘影再各補一次',()=>{
  const {s,p,a,frame,wait,net}=practice(0,3);
  assert.equal(a.sp,undefined);
  frame({attack:true});close(net(),4+3);
  wait(12);close(net(),4+3+3);
  assert.equal(a.chain,1);assert.equal(a.focus,100);
  const file=trialStore(),db=storage(()=>file,assert.fail);
  assert.ok(db.write(s));const next=db.read();
  assert.deepEqual(next.hero.swordplay,a);
  assert.equal(readMotion(next.hero.swordplay),undefined);
  assert.ok(readMotion(p.swordplay).refund);
});
test('跨過 100 的首擊不追溯回魔，後續命中才生效，受擊跌出極意即停止',()=>{
  const q=practice(0,2);
  q.a.focus=99;q.frame({skill:true});close(q.net(),-5);
  assert.equal(q.a.focus,100);q.wait(12);close(q.net(),-5+2);
  const r=practice();
  r.frame({skill:true});close(r.net(),-5);
  breakFocus(r.p,5);r.wait(25);
  assert.equal(r.a.focus,100);close(r.net(),-5);
});
test('五連斬每段實際扣血才回魔，換至 J 也生效，目標倒下、換圖及隔門取消後續回魔',()=>{
  for(const mode of ['全部','擊殺','換圖','關門']) {
    const {s,p,frame,wait,net}=practice(1);
    equipArt(p,5,'swiftPierce');
    if(mode==='擊殺') s.floor.enemies[0].hp=.1;
    frame({attack:true,attackStart:true});close(net(),-6);
    if(mode==='換圖') s.floor={...s.floor};
    if(mode==='關門') {p.x=90;s.floor.open=false;}
    wait(21);close(net(),-6+(mode==='全部'?5:0));
  }
});
test('滿心挑月首段補回劍心，殘影及極意斬逐敵回魔，連招完成的原 8 MP 不重複',()=>{
  const {frame,net,wait}=practice(0,2);
  frame({skill:true});wait(20);close(net(),-5+4);
  frame({second:true});frame({fifth:true});wait(20);
  close(net(),-5-9-18+4*3+8);
});
test('打空、拆障及格擋不回命中 MP，接近滿魔時不溢出',()=>{
  const q=practice(0,0);q.frame({skill:true});close(q.net(),-5);
  const r=practice();
  r.s.floor.blocks=[{x:541,w:8,h:86,hp:8,max:8}];
  r.frame({second:true});r.wait(22);close(r.net(),-9);
  assert.ok(r.s.floor.blocks[0].hp<8);
  r.frame({fourth:true});close(r.net(),-9-5);
  const full=practice(0,3);
  full.a.mp=99.3;full.frame({attack:true});full.wait(25);assert.equal(full.a.mp,100);
});
test('副本只按實際受傷回魔，鏡像擋下的首擊與延遲段都不算',()=>{
  for(const phase of ['命中','首擊前','首擊後']) {
    const match=beginRaid(raidTrial(3,'',true,true)),s=match.battle,a=s.hero.swordplay;
    s.hero.x=s.floor.enemies[0].x-25;a.focus=100;a.mp=20;
    const mirror=()=>s.duel.room.mirrors={index:1};
    if(phase==='首擊前') mirror();
    advanceRaid(match,{skill:true},quiet,rng);
    if(phase==='首擊後') mirror();
    for(let n=0;n<22;n++) advanceRaid(match,{},quiet,rng);
    close(a.mp,20+23*STEP*bladeRegen-5+({'命中':2,'首擊前':0,'首擊後':0}[phase]));
  }
});
test('技能頁、初始被動與教學顯示命中回魔，短暫顯示實收 MP 後還原自然回復',()=>{
  const {s,p,frame,wait}=practice(0,2),texts={},nodes={};
  const lesson=floorCourses.find(d=>d.n===2).steps.find(d=>d.id==='keys');
  for(const line of [JOBS[6].passive,artsPage(p),swordTreePage(p),lesson.text]) assert.ok(line.includes(focusManaHint));
  assert.match(noteAction(s,lesson).line,/滿劍心後.*額外回魔/);
  const render=()=>updateVitals(p,k=>nodes[k]??={style:{}},(k,v)=>texts[k]=v);
  frame({skill:true});render();assert.equal(texts.manaRate,'+7/秒');
  wait(12);render();assert.equal(texts.manaRate,'命中+2');
  wait(9);render();assert.equal(texts.manaRate,'命中+4');
  wait(42);render();assert.equal(texts.manaRate,'+7/秒');
});
