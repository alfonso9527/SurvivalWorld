import test from 'node:test';
import assert from 'node:assert/strict';
import { step, successor } from '../src/game.js';
import { STEP } from '../src/data.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { fieldTrial, outpostTrial } from '../src/disaster-trial.js';
import { fieldCommand, travelBenefits } from '../src/disaster.js';
import { orbitAccess, planDestination } from '../src/destinations.js';
import { roomTarget, roomAction, roomClock } from '../src/world-actions.js';
import { routePosition } from '../src/world-rooms.js';
import { voyageSpeed } from '../src/voyage.js';
import { campAction, campHonours, validOutpost, sighting } from '../src/outpost.js';
import { floorEcho, echoAction, stepEcho, echoSpot } from '../src/echo.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';
import { campHint } from '../src/outpost-hint.js';

const yes=()=>true,no=()=>false,silent=()=>{};
function roundTrip(s) {
  const store=trialStore(),db=storage(()=>store,assert.fail);
  assert.ok(db.write(s));
  const copy=db.read();
  assert.deepEqual(copy,s);return copy;
}
test('家園、天文台和星門由委託、筆記與教學同步引導',()=>{
  const t=floorCourses.flatMap(c=>c.steps).find(t=>t.id==='navigation');
  for(const line of [t.text,noteAction(outpostTrial(),t).line,errandStories[10].end]) assert.ok(line.includes(campHint));
});
test('收納換位、值班與領取同筆寫入，改派不增員，舊家園不用重建',()=>{
  const s=outpostTrial(),old=structuredClone(s.home);
  const doIt=(cmd,slot=0,write=yes)=>campAction(s,cmd,slot,write);
  assert.equal(doIt('place-bed',0,no),'');assert.deepEqual(s.home,old);
  assert.equal(doIt('store',1),'');assert.equal(doIt('store',3),'');
  assert.equal(doIt('duty-2-gear'),'');
  assert.ok(doIt('place-bed'));
  assert.ok(doIt('duty-2-gear'));assert.ok(doIt('duty-1-gear'));
  assert.equal(doIt('duty-3-gear'),'');assert.equal(doIt('duty-2-research'),'');
  assert.ok(doIt('store',3));assert.ok(doIt('place-stove',4));
  assert.equal(old.wood,s.home.wood);
  assert.equal(doIt('store',5),'');assert.equal(doIt('collect',0,no),'');
  const stock=s.home.outpost.stock;
  travelBenefits(s,'outbreak',false);assert.equal(stock.gear,0);
  travelBenefits(s,'outbreak',true);assert.equal(stock.gear,2);
  for(let i=0;i<35;i++) travelBenefits(s,'outbreak',true);
  assert.equal(stock.gear,60);
  const prior=s.home.gear;
  assert.ok(doIt('collect'));assert.equal(s.home.gear,prior+60);assert.equal(doIt('collect'),'');
  assert.ok(doIt('duty-1-rest'));assert.ok(doIt('store',1));
  assert.ok(validOutpost(s.home));roundTrip(s);
  delete s.home.outpost;
  assert.ok(validOutpost(s.home));assert.ok(doIt('place-bed'));
  assert.equal(s.home.residents,2);roundTrip(s);
});
test('四種回聲分別要求停步、折返、起落和背向燈塔。回艙二擇一，只能領一次',()=>{
  for(let kind=0;kind<4;kind++) {
    const s=outpostTrial(),p=s.hero;
    s.floor.started=true;
    s.home.outpost.echoes.push({n:12,kind,stage:0});
    const tick=(dt=STEP)=>stepEcho(s,dt,silent);
    p.x=kind===1?470:333;
    tick();assert.equal(floorEcho(s).stage,0);
    if(kind===0) {p.vx=1;tick(3);p.vx=0;tick(2);}
    if(kind===1) {assert.equal(echoSpot(s,floorEcho(s)).x,333);p.x=333;tick();}
    if(kind===2) {p.grounded=false;p.vy=-80;tick();p.grounded=true;p.vy=0;tick();}
    if(kind===3) {p.dir=1;tick(3);assert.equal(floorEcho(s).stage,0);p.dir=-1;tick(2);}
    assert.equal(floorEcho(s).stage,2);
    assert.equal(echoAction(s,'help',yes),'');
    p.x=140;
    assert.equal(echoAction(s,'help',no),'');
    assert.ok(echoAction(s,kind%2?'help':'study',yes));
    assert.equal(s.home.residents,kind%2?3:2);
    assert.equal(s.home.research,kind%2?2:5);
    assert.equal(echoAction(s,'study',yes),'');assert.equal(echoAction(roundTrip(s),'help',yes),'');
  }
});
test('實地發現、天賦干涉、付費改寫、讀檔與離開光柱的連續動作',()=>{
  const s=outpostTrial();
  assert.equal(floorEcho(s).stage,-1);stepEcho(s,1,silent);assert.equal(s.home.outpost.echoes.length,0);
  Object.assign(s.floor,{open:true,aperture:1,started:true});
  s.hero.x=echoSpot(s,floorEcho(s)).x;
  step(s,{},STEP);assert.equal(floorEcho(s).stage,0);
  const paid=structuredClone(s);paid.hero.traits=[];
  assert.equal(echoAction(paid,'bend',no),'');assert.equal(paid.home.research,2);
  assert.ok(echoAction(paid,'bend',yes));assert.equal(paid.home.research,1);
  assert.equal(echoAction(paid,'bend',yes),'');
  assert.ok(echoAction(s,'bend',yes));assert.equal(s.home.research,2);
  stepEcho(s,.8,silent);s.hero.x=140;stepEcho(s,1,silent);
  s.hero.x=333;stepEcho(s,.4,silent);assert.equal(floorEcho(s).stage,1);
  const next=roundTrip(s);stepEcho(next,.7,silent);assert.equal(floorEcho(next).stage,1);
  stepEcho(next,.4,silent);assert.equal(floorEcho(next).stage,2);
  for(const n of [1,10,11]) {s.floor.n=n;assert.equal(floorEcho(s),null);}
});
test('四種完成的殘頁換取新路線，保留安全層優先及原有導航消耗',()=>{
  const s=outpostTrial();s.floor.n=17;
  Object.assign(s.elevator,{radar:2,power:3});
  s.home.outpost.echoes=[0,1,2,3].map(kind=>({n:12+kind,kind,stage:kind===3?2:4}));
  assert.equal(orbitAccess(s.home),false);assert.equal(fieldCommand(s,'course-orbit'),'');
  s.home.outpost.echoes[3].stage=3;
  assert.equal(campHonours(s)[0][1],4);
  assert.ok(fieldCommand(s,'course-orbit'));
  assert.equal(planDestination(roundTrip(s),()=>.5).id,'orbit');
  assert.notEqual(planDestination(s,()=>.5,true).id,'orbit');
  const safe=structuredClone(s);safe.floor.n=20;assert.equal(planDestination(safe,()=>.5).id,'haven');
  const f=s.floor;f.started=true;f.stay.elapsed=f.stay.required;f.elapsed=f.stay.required;
  step(s,{next:true},STEP,silent,()=>.5);
  assert.equal(s.destination.id,'orbit');assert.equal(s.elevator.power,2);
  for(let i=0;i<80;i++) step(s,{},STEP);
  assert.equal(s.floor.world.id,'orbit');roundTrip(s);
});
test('星流換向、校準逾時與接收星圖。成功只點亮一次家園夜空',()=>{
  let s=fieldTrial('orbit',17,2,true);
  const use=()=>{s.hero.x=routePosition(s.floor);roomAction(s,roomTarget(s),silent);};
  const f={...s.floor,room:-1,elapsed:0};
  const wind=voyageSpeed(f,1);f.elapsed=6;assert.ok(wind>voyageSpeed(f,1));
  use();assert.equal(s.floor.exploration.timer,8);s=roundTrip(s);
  roomClock(s.floor,8,silent);assert.equal(s.floor.exploration.step,0);
  assert.equal(s.home.outpost,undefined);
  use();roomClock(s.floor,7,silent);use();
  assert.ok(s.home.outpost.observed);assert.equal(roomTarget(s),undefined);
  roundTrip(s);
});
test('崩塌陣亡保留居民、討伐與建設，不重複登記，異常欄位不能存入',()=>{
  const s=outpostTrial(),f=s.floor;
  for(let i=0;i<2;i++) sighting(s.home,{kind:'lynx'});
  assert.equal(s.home.outpost.species.length,1);
  s.hero.x=500;Object.assign(f,{started:true,elapsed:f.limit,open:true,aperture:1});
  step(s,{},STEP);
  assert.ok(s.dead);assert.equal(s.home.outpost.lives[0].n,12);
  const old=structuredClone(s.home.outpost);
  successor(s,()=>.5);assert.deepEqual(s.home.outpost,old);
  for(const patch of [{crew:[old.crew[0],old.crew[0]]},{lots:[]},{stars:[1,1]},{species:['<img>']},{stock:{...old.stock,food:61}},{echoes:[null]}]) {
    assert.equal(validOutpost({...s.home,outpost:{...old,...patch}}),false);
  }
});
