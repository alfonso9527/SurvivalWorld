import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, GATE, STEP, monster } from '../src/data.js';
import { swordTrial } from '../src/sword-trial.js';
import { fighterStep, step } from '../src/game.js';
import { readMotion } from '../src/sword-focus.js';
import { timeStop } from '../src/blade-end.js';
import { bladeGrowth } from '../src/attack-power.js';
import { swordArts } from '../src/sword-data.js';
import { bladeBooks } from '../src/blade-routes.js';
import { raidDamage, raidHit } from '../src/raid.js';
import { metroTrial } from '../src/metro-trial.js';
import { dimensionOf, dimensionState, dimensionHidden, scarCount, scarBoost, etchBlade,
  openDimension, exchangeTarget } from '../src/blade-dimension.js';
import { advanceDimension, dimensionMove } from '../src/blade-echo.js';

const quiet=()=>{},random=()=>.99;
const dummy=(x=555,max=1e9)=>({...monster(x),hp:max,max,y:BASE});
function trial(enemies=[dummy()]) {
  const s=swordTrial(9,false,true),p=s.hero;
  Object.assign(p,{x:500,y:BASE,dir:1});
  Object.assign(s.floor,{blocks:[],open:true,started:true,aperture:1,ledges:[],enemies});
  const d=dimensionState(p,s.floor),a=p.swordplay,hits=[],messages=[];
  const emit=(k,text,x,y,cue,hit)=>{if(hit) hits.push(hit);if(text) messages.push(text);};
  const run=(input={})=>fighterStep(s,input,STEP,emit,random);
  const wait=n=>{for(let i=0;i<n;i++) run();};
  const hit=(o,amount,cue,source,critical,authority)=>{
    o.hp-=amount;hits.push({target:o,amount,source,critical,authority});
  };
  return {s,p,d,a,hits,messages,emit,random,hit,run,wait};
}
test('九階被動隨階級啟用，舊角色的臨時刀痕會續時、到期和隨戰場清空',()=>{
  const old=swordTrial(8,false,true);
  assert.equal(dimensionState(old.hero,old.floor),null);
  const o=dummy(),ctx=trial([o]),{p,d}=ctx;
  assert.ok(bladeGrowth(p)>bladeGrowth(old.hero));
  assert.deepEqual(bladeBooks.map(b=>swordArts[b.key].seconds),[1,8,5,8,10]);
  etchBlade(d,o,3250);
  advanceDimension(ctx,7.9);
  etchBlade(d,o,750);
  assert.equal(scarBoost(d,o),5);
  advanceDimension(ctx,7);
  assert.equal(scarCount(d,o),4000);
  advanceDimension(ctx,1.01);
  assert.equal(scarCount(d,o),0);
  etchBlade(d,o,1);
  assert.equal(scarCount(dimensionState(p,{enemies:[o]}),o),0);
  assert.ok(!dimensionOf(structuredClone(p)));
});
test('疾風連牙瞬移到近敵，每段本體加三刀各刻五痕，七影同步只複製一輪',()=>{
  for(const copies of [0,7]) {
    const far=dummy(1350),near=dummy(900),ctx=trial([far,near]),{p,s,d,run}=ctx;
    if(copies) openDimension(s,d,'secondScroll');
    assert.equal(run({attack:true,attackStart:true}),'firstScroll');
    assert.ok(Math.abs(p.x-near.x)<45);
    assert.equal(scarCount(d,near)+scarCount(d,far),20*(1+copies));
    assert.equal(scarCount(d,far),copies?60:0);
    assert.equal(d.units.length,copies);
  }
});
test('流影裂空再按交換位置，不重扣魔力或重設冷卻。七影持續自主攻擊五秒',()=>{
  const o=dummy(),{s,p,d,a,run,wait,hits,messages}=trial([o]);
  run({skill:true});
  const x=p.x,u=exchangeTarget(s,d),to=u.x,mp=a.mp,cd=p.career.timers.secondScroll;
  assert.equal(d.units.length,7);
  run({skill:true});
  assert.equal(p.x,to);assert.equal(u.x,x);
  assert.equal(messages.filter(x=>x==='移形換影').length,1);
  assert.ok(a.mp>=mp && p.career.timers.secondScroll<cd);
  run({skill:true});assert.equal(p.x,to);
  wait(147);assert.ok(!readMotion(a).auto);
  const before=hits.length;
  wait(150);assert.equal(d.units.length,7);
  assert.ok(hits.slice(before).length>=5);
  assert.ok(hits.slice(before).every(h=>h.source==='spirit'));
  wait(1);assert.equal(d.units.length,0);
  const hp=o.hp;wait(60);assert.equal(o.hp,hp);
});
test('關閉艙門與實牆隔絕瞬移、追擊、換位與寂滅',()=>{
  for(const door of [true,false]) {
    const o=dummy(GATE+340),{s,d,p,run,wait}=trial([o]);
    if(door) {
      s.floor.open=false;s.floor.aperture=0;p.x=GATE-50;
    } else {
      p.x=GATE+80;
      s.floor.blocks=[{x:GATE+195,w:40,h:90,hp:1e6}];
    }
    etchBlade(d,o,100);
    run({skill:true});wait(60);run({skill:true});wait(3);
    run({attack:true,attackStart:true});wait(60);run({fourth:true});wait(105);
    assert.ok(p.x<(door?GATE:GATE+195));
    assert.equal(o.hp,o.max);
  }
});
test('破曉實際九道居合追蹤最高生命上限，刀刀翻倍，最後一擊必暴擊',()=>{
  const big=dummy(1100,2e9),ctx=trial([dummy(),big]);
  ctx.run({second:true});
  assert.ok(ctx.d.slow>0);
  ctx.wait(65);
  const cuts=ctx.hits.filter(h=>h.target===big);
  assert.equal(cuts.length,9);assert.equal(ctx.d.slow,0);
  cuts.forEach(({critical,amount},i)=>{
    assert.equal(critical,i===8);
    const ratio=amount/(1+i*.001)/cuts[0].amount;
    assert.ok(Math.abs(ratio-2**i*(critical?2:1))<1e-7);
  });
});
test('百影斬單體集中，群體分攤，七影共八百刀。低於四成血雙倍且隱身期間免受攻擊',()=>{
  for(const n of [1,3]) for(const copies of [0,7]) {
    const list=Array.from({length:n},(_,i)=>dummy(600+i*60)),ctx=trial(list),{d,s,p}=ctx;
    if(copies) {openDimension(s,d,'secondScroll');d.next=10;}
    dimensionMove(ctx,{key:'myriadSwords'},'myriadSwords',{});
    assert.ok(dimensionHidden(p));
    const before=p.hp;raidHit(p,list[0],100,false,quiet);assert.equal(p.hp,before);
    for(let i=0;i<32;i++) advanceDimension(ctx,STEP);
    assert.ok(!dimensionHidden(p));
    assert.equal(list.reduce((a,o)=>a+scarCount(d,o),0),100*(1+copies));
    assert.ok(list.every(o=>scarCount(d,o)>=Math.floor(100/n)*(1+copies)));
  }
  const first=hp=>{
    const o=dummy(),ctx=trial([o]);o.hp=o.max*hp;
    dimensionMove(ctx,{key:'myriadSwords'},'myriadSwords',{});
    return ctx.hits[0].amount;
  };
  assert.equal(first(.39),first(.4)*2);
});
test('寂滅依兩個目標各自生命上限引爆刀痕，七影、星甲、反擊和冰凍都不再乘算',()=>{
  const u=dummy(),v=dummy(820,2e9),ctx=trial([u,v]),{s,d,hits}=ctx;
  openDimension(s,d,'secondScroll');d.next=10;
  etchBlade(d,u,12);etchBlade(d,v,30);
  dimensionMove(ctx,{key:'worldCut'},'worldCut',{});
  advanceDimension(ctx,.59);assert.equal(hits.length,0);
  advanceDimension(ctx,.02);
  assert.deepEqual(hits.map(x=>[x.amount,x.authority]),[[12e6,'percent'],[60e6,'percent']]);
  assert.equal(scarCount(d,u)+scarCount(d,v),0);
  const state={deep:true,breach:200,ticks:2,open:10,tier:0,sources:{finish:0}};
  const hit=raidDamage(state,quiet);
  u.ice=1;
  hit(u,100,null,'finish',false,'percent');
  assert.equal(state.sources.finish,100);
  assert.equal(hit.mitigate.final(u,100,33),198);
});
test('終焉無須先召影，已有七影也不會疊成十四道。時停期間保留原殘影秒數',()=>{
  const totals=[];
  for(const existing of [false,true]) for(const focus of [25,100]) {
    const o=dummy(),{s,p,d,a,run,wait}=trial([o]);
    if(existing) openDimension(s,d,'secondScroll');
    a.focus=focus;
    run({fifth:true});
    const q=timeStop(p),left=d.left;
    assert.equal(q.echoes,7);assert.equal(q.focus,focus);
    assert.equal(a.focus,0);assert.equal(a.mp,0);
    wait(335);assert.equal(o.hp,o.max);
    wait(1);assert.equal(d.left,left);
    assert.equal(q.targets[0].fixed,o.max*focus/100);
    assert.equal(o.hp,Math.max(0,o.max-(q.total+q.total*100+o.max*focus/100)));
    totals.push(q.total);
  }
  assert.equal(new Set(totals).size,1);
});
test('滿心終焉可在亞當試打收刀，退場前保留世界王 3 億生命與原招式',()=>{
  const s=metroTrial(new URLSearchParams({mode:'boss',job:'blade'})),z=s.floor.rooms[0],b=s.elevator.metropolis;
  z.active=true;
  step(s,{fifth:true},STEP,quiet,random);
  const q=timeStop(s.hero);assert.equal(q.focus,100);
  for(let i=0;i<335;i++) step(s,{},STEP,quiet,random);
  assert.equal(b.hp,3e8);
  step(s,{},STEP,quiet,random);
  assert.equal(b.hp,0);assert.ok(q.burst>0);
});

test('末日都市破曉只減慢亞當，回程信標和友軍攻擊仍走正常時間',()=>{
  const s=metroTrial(new URLSearchParams({mode:'boss',job:'blade'})),z=s.floor.rooms[0],o=z.enemies[0];
  z.active=true;z.volley=1;z.signal=2;o.rest=1;
  step(s,{second:true},STEP,quiet,random);
  assert.ok(Math.abs(o.rest-(1-STEP/4))<1e-8);
  assert.ok(Math.abs(z.volley-(1-STEP))<1e-8);
  assert.ok(Math.abs(z.signal-(2-STEP))<1e-8);
});
test('亞當實戰可串接流影裂空、疾風連牙與寂滅，消耗刀痕只結算一次',()=>{
  const s=metroTrial(new URLSearchParams({mode:'boss',job:'blade'})),z=s.floor.rooms[0];
  const p=s.hero,b=s.elevator.metropolis,keys=[{skill:true},{attack:true,attackStart:true},{fourth:true}];
  let detonations=0;
  z.active=true;
  for(let i=0;i<185 && b.hp;i++) {
    const key=!readMotion(p.swordplay)?.auto && keys.length?keys.shift():{};
    step(s,key,STEP,(kind,text)=>{if(text?.startsWith('寂滅 · 引爆')) detonations++;},random);
  }
  assert.equal(keys.length,0);assert.ok(p.hp>0);
  assert.equal(b.hp,0);assert.equal(detonations,1);
});
