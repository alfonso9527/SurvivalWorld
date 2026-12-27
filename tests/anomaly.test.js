import test from 'node:test';
import assert from 'node:assert/strict';
import { signalTrial } from '../src/disaster-trial.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { step, successor, settleHealth } from '../src/game.js';
import { STEP } from '../src/data.js';
import { signalFiles, signalRoutes, signalLesson, signalJobs, signalPaths } from '../src/anomaly-data.js';
import { tuneRadio, currentSignal, signalAction, signalOptions, validRadio, newSignal, radioArrival, radioStep } from '../src/anomaly.js';
import { signalPanel } from '../src/anomaly-ui.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';

const silent=()=>{},yes=()=>true,no=()=>false;
function roundTrip(s) {
  const mem=trialStore(),db=storage(()=>mem,assert.fail);
  assert.ok(db.write(s));
  const t=db.read();
  assert.deepEqual(t,s);
  return t;
}
function move(s,count,input={}) {
  for(let i=0;i<count;i++) step(s,input,STEP,silent,()=>.35);
}
function next(s) {
  if(!s.floor.started) move(s,1,{door:true});
  if(s.floor.open) move(s,1,{door:true});
  move(s,25);
  s.floor.stay.elapsed=s.floor.stay.required;s.floor.elapsed=s.floor.stay.required;
  move(s,1,{next:true});
  assert.ok(s.travel);
  move(s,76);
  assert.ok(!s.travel);
}
test('八種隨機事件與三個後續章節均能存讀，選項失敗不改動正式狀態',()=>{
  assert.equal(Object.keys(signalFiles).length,11);
  for(const id of Object.keys(signalFiles)) {
    const s=roundTrip(signalTrial(id));
    const entries=signalOptions(s,currentSignal(s));
    for(const [key] of [...entries,['skip']]) {
      const before=structuredClone(s);
      assert.match(signalAction(s,key,no).message,/儲存失敗/);
      assert.deepEqual(s,before);
      const m=structuredClone(s);
      assert.ok(signalAction(m,key,yes));
      roundTrip(m);
    }
    assert.ok(signalAction(s,'skip',yes).done);
    assert.equal(signalAction(s,'skip',yes),null);
    assert.equal(signalAction(s,signalRoutes[id][0][0],yes),null);
  }
});
test('四種觸發時機沿用目的地種子，不佔用安全層，回訪及重讀不重抽',()=>{
  const s=signalTrial('rider'),phases=new Set(),ids=new Set();
  s.floor.n=11;
  for(let seed=0;seed<1200;seed++) {
    s.destination={seed};tuneRadio(s);
    const e=s.elevator.radio.live;
    if(!e) continue;
    const copy=structuredClone(e);tuneRadio(s);
    assert.deepEqual(s.elevator.radio.live,copy);
    phases.add(e.phase);ids.add(e.id);
  }
  assert.equal(phases.size,4);assert.equal(ids.size,8);
  s.floor.n=20;s.destination={seed:1};
  tuneRadio(s);assert.equal(s.elevator.radio.live,null);
  s.floor.n=12;s.destination={returnFloor:11};
  tuneRadio(s);assert.equal(s.elevator.radio.live,null);
  for(const phase of ['idle','away']) {
    const state=signalTrial('parcel');
    state.elevator.radio.live=newSignal(12,'parcel',phase);
    const ticks=phase==='idle'?720:480;
    if(phase==='away'){
      move(state,1,{door:true});move(state,22);
      state.hero.x=260;
    }
    move(state,ticks-1);assert.ok(!currentSignal(state));
    const resumed=roundTrip(state);
    move(resumed,1);
    assert.equal(currentSignal(resumed).id,'parcel');
  }
});
test('運行中途收訊，入站後才開放操作。第十層前沒有異變',()=>{
  let s=signalTrial('rider');
  s.floor.n=7;delete s.elevator.radio;
  next(s);assert.equal(s.elevator.radio,undefined);
  s=signalTrial('rider');
  move(s,1,{door:true});move(s,1,{door:true});move(s,26);
  s.floor.stay.elapsed=s.floor.stay.required;s.floor.elapsed=s.floor.stay.required;
  move(s,1,{next:true});
  assert.ok(s.travel);
  s.elevator.radio.live=newSignal(13,'heart','shaft');
  move(s,34);assert.equal(s.elevator.radio.live.state,'open');
  assert.equal(signalAction(s,'feed',yes),null);
  s=roundTrip(s);move(s,44);
  assert.equal(currentSignal(s).id,'heart');
});
test('餵食、拒絕、另行確認與跨代共生，回訪不修門、讀檔不重發',()=>{
  const s=signalTrial('heart');
  assert.equal(signalAction(s,'accept',yes),null);
  s.home.food=0;assert.match(signalAction(s,'feed',yes).message,/罐頭/);
  s.home.food=1;signalAction(s,'feed',yes);
  assert.equal(s.home.food,0);
  assert.equal(signalAction(s,'feed',yes),null);
  assert.equal(s.elevator.radio.heart,false);
  const t=roundTrip(s);
  signalAction(s,'skip',yes);assert.equal(s.elevator.radio.heart,false);
  assert.match(signalAction(t,'accept',no).message,/儲存失敗/);
  assert.equal(t.elevator.radio.heart,false);
  assert.ok(signalAction(t,'accept',yes).done);
  assert.equal(signalAction(t,'accept',yes),null);
  t.elevator.door=77;radioArrival(t,false,silent);assert.equal(t.elevator.door,77);
  next(t);assert.equal(t.elevator.door,85);
  t.hero.health.poison=1;assert.ok(settleHealth(t,2));
  successor(t,()=>.41);assert.ok(roundTrip(t).elevator.radio.heart);
});
test('空手落地依序接通，場外不可領取，無法提前或重複結算',()=>{
  for(const [id,path] of Object.entries(signalPaths)) {
    let s=signalTrial(id);
    s.hero.x=310;
    assert.equal(signalAction(s,'trace',yes),null);
    s.hero.x=140;assert.ok(signalAction(s,'trace',yes).resume);
    assert.equal(signalAction(s,'claim',yes),null);
    for(const x of path) {
      s.hero.x=x;s.hero.grounded=true;
      radioStep(s,STEP,silent);
      s=roundTrip(s);
    }
    assert.equal(currentSignal(s).state,'found');
    assert.ok(signalAction(s,'claim',yes).done);
    assert.equal(signalAction(s,'claim',yes),null);
    roundTrip(s);
  }
});
test('兩層後追兵、再三層後來信，救援故事可以真正換樓接續',()=>{
  let s=signalTrial('rescue');
  assert.ok(signalAction(s,'save',yes).done);
  next(s);s=roundTrip(s);next(s);
  assert.equal(currentSignal(s).id,'hunt');
  signalAction(s,'trace',yes);
  for(const x of signalPaths.hunt) {s.hero.x=x;s.hero.grounded=true;radioStep(s,STEP,silent);}
  assert.ok(signalAction(s,'claim',yes).done);
  next(s);next(s);next(s);
  assert.equal(currentSignal(s).id,'crown');
  const h=s.home.residents??0;
  assert.ok(signalAction(s,'welcome',yes).done);
  assert.equal(roundTrip(s).home.residents,h+1);
});
test('未來的錄音以首次開門為界，不能關門後重領，安全層順延',()=>{
  let s=signalTrial('future');
  s.floor.n=s.elevator.radio.live.n=20;
  signalAction(s,'trust',yes);
  next(s);assert.equal(s.floor.n,21);assert.ok(!currentSignal(s));
  next(s);assert.equal(currentSignal(s).id,'warning');
  const t=roundTrip(s);
  move(s,1,{door:true});move(s,1,{door:true});
  assert.equal(signalAction(s,'chip',yes),null);
  assert.ok(signalAction(t,'chip',yes).done);
  assert.equal(t.home.gem,s.home.gem+4);
});
test('入侵者由正式戰鬥結算，逃跑不能領獎，低血量玩家可能永久死亡',()=>{
  const s=signalTrial('rider');
  assert.ok(signalAction(s,'fight',yes).resume);
  assert.equal(signalAction(s,'claim',yes),null);
  const t=roundTrip(s);
  t.hero.hp=1;t.hero.x=64;
  move(t,270);
  assert.ok(t.dead);assert.equal(signalAction(t,'claim',yes),null);
  s.hero.dir=-1;
  move(s,160,{attack:true});
  assert.equal(currentSignal(s).state,'won');
  assert.ok(signalAction(s,'claim',yes).done);
  roundTrip(s);
});
test('短路耗損家電耐久，存檔失敗整筆回復，門耐久不會被打成負數',()=>{
  const s=signalTrial('surge');
  s.elevator.items.push({id:'試演家電',type:'bed',x:62,life:1});
  s.elevator.door=7;
  signalAction(s,'vent',no);
  assert.equal(s.elevator.items[0].life,1);
  signalAction(s,'vent',yes);
  assert.equal(s.elevator.door,1);
  assert.equal(s.elevator.items[0].life,0);
  roundTrip(s);
});
test('未發生事件的通訊頁不會顯示其他電梯正在接軌',()=>{
  const s=signalTrial('bridge');
  delete s.elevator.radio;
  const html=signalPanel(s,false,String);
  assert.ok(html.includes('等待訊號') && !html.includes('對艙 07'));
});

test('七職專屬選項、訊號紀錄跳脫及存檔邊界',()=>{
  for(const [id,[k]] of Object.entries(signalJobs)) {
    const s=signalTrial(id);
    assert.equal(s.hero.career.job,k);
    const other=signalTrial(id==='surge'?'rider':'surge');
    other.elevator.radio.live=newSignal(12,id,'leave');
    assert.equal(signalAction(other,'job',yes),null);
    assert.ok(signalAction(s,'job',yes).done);
    const r=s.elevator.radio;
    assert.equal(validRadio(r),true);
    r.log[0].text='<script>';
    assert.ok(!signalPanel(s,false,t=>t.replace('<','&lt;')).includes('<script>'));
    assert.equal(validRadio({...r,heart:7}),false);
    assert.equal(validRadio({...r,live:newSignal(12,'constructor','leave')}),false);
    assert.equal(validRadio({...r,live:{...newSignal(12,id,'idle'),state:'path',index:80}}),false);
  }
});
test('第八層筆記、回顧與第十層交件對話說明異常訊號',()=>{
  const t=floorCourses[7].steps.find(o=>o.id==='navigation');
  for(const v of [t.text,noteAction(signalTrial('future'),t).line,errandStories[10].end]) assert.ok(v.includes(signalLesson));
});
