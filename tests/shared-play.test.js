import test from 'node:test';
import assert from 'node:assert/strict';
import { sharedWorld, bindWorldFocus } from '../src/shared-play.js';
import { plazaTrial } from '../src/haven-trial.js';
import { metroTrial } from '../src/metro-trial.js';
import { chatLocation } from '../src/plaza-ui.js';
import { fieldTrial } from '../src/disaster-trial.js';
import { starLink } from '../src/starport-link.js';
import { connectAdam } from '../src/world-adam.js';
import { adamHP } from '../src/adam-data.js';
import { metroZone, metroLeave } from '../src/metro.js';
import { step } from '../src/game.js';
import { riftTrial } from '../src/rift-trial.js';
import { maskCommand } from '../src/divine-ui.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';
import { errandStories } from '../src/errand-data.js';

const trial=mode=>metroTrial(new URLSearchParams({mode,job:'reaper',march:'small'}));
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function tab(t){
  globalThis.document=new EventTarget();
  globalThis.window=new EventTarget();
  document.hidden=false;
  t.after(()=>{delete globalThis.document;delete globalThis.window;});
  return hidden=>{
    document.hidden=hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  };
}

test('只有內測星港和病毒原點維持多人運作，獨立試打與帶聊天回電梯仍能暫停',()=>{
  const cloud={starport:{}},hub=plazaTrial(),core=trial('boss');
  assert.ok(sharedWorld(hub,cloud));
  assert.ok(sharedWorld(core,cloud));
  assert.ok(!sharedWorld(hub,null) && !sharedWorld(core,null));
  assert.ok(!sharedWorld(plazaTrial(true),cloud));
  assert.ok(!sharedWorld(trial('city'),cloud));
  assert.ok(!sharedWorld(hub,cloud,{}));
  for(const flags of [{dead:true},{travel:1},{duel:{}}])assert.ok(!sharedWorld({...core,...flags},cloud));
  metroLeave(core);
  assert.ok(core.elevator.guildChat && !sharedWorld(core,cloud));
});

function background(t,active,advance){
  const hide=tab(t),timers=new Set(),jobs=new Set();
  let released=0,resumed=0,now=100;
  t.mock.method(performance,'now',()=>now);
  t.mock.method(globalThis,'setInterval',f=>{timers.add(f);return f;});
  t.mock.method(globalThis,'clearInterval',f=>timers.delete(f));
  t.mock.method(globalThis,'setTimeout',f=>{jobs.add(f);return f;});
  t.mock.method(globalThis,'clearTimeout',f=>jobs.delete(f));
  const busy=bindWorldFocus({active,release:()=>released++,advance,resume:()=>resumed++});
  return {hide,busy,timers,jobs,get released(){return released;},get resumed(){return resumed;},
    wait(ms){now+=ms;},pulse(){for(const f of timers)f();},
    flush(){while(jobs.size){const f=[...jobs][0];jobs.delete(f);f();}}};
}

test('切換分頁和失焦不觸發暫停，重複事件不加速，手動暫停與離頁不偷跑',t=>{
  let playing=true,dt=0;
  const b=background(t,()=>playing,n=>dt+=n);
  window.dispatchEvent(new Event('blur'));
  assert.ok(b.released && !b.timers.size && !b.busy());
  b.hide(true);b.wait(250);b.hide(true);assert.equal(b.timers.size,1);
  b.wait(250);b.pulse();assert.equal(dt,.5);
  b.wait(60000);b.hide(false);b.hide(false);
  assert.equal(dt,60.5);assert.ok(!b.timers.size && !b.busy() && b.resumed===1);
  playing=false;b.hide(true);assert.ok(!b.timers.size);
  b.wait(5000);b.hide(false);assert.equal(dt,60.5);
  playing=true;b.hide(true);
  window.dispatchEvent(new Event('pagehide'));
  assert.equal(b.timers.size,0);
  b.wait(10000);b.hide(false);assert.equal(b.resumed,2);
  window.dispatchEvent(Object.assign(new Event('pageshow'),{persisted:true}));
  assert.equal(b.resumed,3);assert.equal(dt,60.5);assert.ok(!b.busy());
});
test('節流時分批推進，返回不重算，結算、登出或停權時丟棄未執行時間',t=>{
  const updates=[];
  let playing=true;
  const b=background(t,()=>playing,dt=>{updates.push(dt);b.wait(13);});
  b.hide(true);b.wait(4250);b.hide(false);
  assert.ok(b.busy());assert.equal(b.jobs.size,1);
  b.flush();assert.ok(!b.busy());assert.deepEqual(updates,[1,1,1,1,.25]);
  b.hide(true);b.wait(4800);b.pulse();playing=false;b.flush();b.hide(false);
  assert.deepEqual(updates,[1,1,1,1,.25,1]);assert.equal(b.timers.size,0);
});
test('背景沿用實際遊戲步進，最低停留、崩塌與請神冷卻都推進',t=>{
  const s=riftTrial(new URLSearchParams('job=medium&start=incense')),p=s.hero;
  const f=s.floor;
  assert.equal(maskCommand(s,'form-3',false,()=>true),'');
  const elapsed=f.elapsed,stay=f.stay.elapsed;
  const b=background(t,()=>!s.dead,dt=>{
    for(let i=0;i<Math.round(dt*60);i++)step(s,{},1/60);
  });
  b.hide(true);b.wait(2600);b.pulse();b.wait(900);b.hide(false);
  assert.ok(Math.abs(f.elapsed-elapsed-3.5)<1e-6);
  assert.ok(Math.abs(f.stay.elapsed-stay-3.5)<1e-6);
  assert.ok(Math.abs(p.divine.rest-176.5)<1e-6 && Math.abs(p.divine.left-159)<1e-6);
  assert.equal(p.divine.incense,2900);
});
test('第一層交代切頁風險，第二層教學與回顧說明凡人燒香',()=>{
  const s=riftTrial(new URLSearchParams('job=medium&start=incense'));
  const lesson=(n,id)=>floorCourses[n-1].steps.find(o=>o.id===id);
  for(const text of [errandStories[1].ask,lesson(1,'departure').text,noteAction(s,lesson(1,'departure')).line])
    assert.match(text,/切換分頁不會暫停/);
  for(const text of [errandStories[2].ask,lesson(2,'role').text,noteAction(s,lesson(2,'keys')).line])
    assert.match(text,/凡人按 O「燒香拜佛」.*香火不足不扣/);
});

test('切換分頁保留星港與核心通訊，不重新入場或漏收訊息，真正離開才退場',async t=>{
  const hide=tab(t),hero=plazaTrial().hero,calls=[],lines=[];
  let now=100;
  t.mock.method(performance,'now',()=>now);
  const link=starLink({signal(){},save:async()=>true,connected:()=>true,
    async request(action,args){
      calls.push([action,args.visit]);
      return {result:'ok',me:1010,frame:'a',since:1,people:[],lines:args.text?[[1,1010,args.text,'白雲']]:[]};
    }},()=>{},(...args)=>lines.push(args),assert.fail);
  for(const room of ['port','radio']){
    calls.length=0;
    link.tick(room,hero);await settle();
    hide(true);now+=9000;link.tick(room,hero);await settle();
    assert.ok(link.send('測試'));
    now+=500;link.tick(room,hero);await settle();
    hide(false);link.tick(room,hero);await settle();
    assert.deepEqual(calls.map(v=>v[0]),['port_join','port_sync','port_sync','port_sync']);
    assert.equal(new Set(calls.map(v=>v[1])).size,1);
    assert.deepEqual(lines.pop(),[1010,'測試',true,'白雲']);
    window.dispatchEvent(new Event('pagehide'));
    assert.equal(calls.at(-1)[0],'port_leave');
  }
  link.tick('radio',hero);await settle();hide(true);
  assert.equal(calls.at(-1)[0],'port_join');
  now+=9000;link.tick('radio',hero);await settle();
  assert.equal(calls.at(-1)[0],'port_sync');
  link.tick('',hero);assert.equal(calls.at(-1)[0],'port_leave');
});

test('背景繼續接收亞當攻擊，同一招跨分頁只受傷一次',async t=>{
  const hide=tab(t),s=trial('boss'),p=s.hero,calls=[];
  // 只驗證跨頁受擊。固定這名測試角色的閃避擲骰，避免君王霧化隨機迴避。
  t.mock.method(Math,'random',()=>.9);
  p.x=970;
  const link=connectAdam(s,{save:async()=>true,async request(name,args){
    calls.push(name);
    return {result:'ok',seq:args.seq??0,now:1234000,cycle:4,hp:adamHP,last:0,until:0,
      board:[],me:1234,people:[],x:1030,combat:args.seq?1300:0,rate:100,active:true,
      move:[100,adamHP,0,1030,970,1280,false]};
  }},()=>{});
  const advance=async()=>{link.refresh();link.tick();await settle();step(s,{},1/60);};
  await advance();assert.ok(link.ready(metroZone(s.floor)));
  const start=p.hp;
  hide(true);await advance();const hit=p.hp;
  assert.ok(hit<start);
  p.hurt=0; // 排除受傷無敵時間遮蔽重複判定。
  hide(false);await advance();assert.equal(p.hp,hit);
  assert.deepEqual(calls,['adam_join','adam_sync','adam_sync']);
});

test('第十層公會交件、課程和回顧都有多人切頁風險',()=>{
  const lesson=floorCourses[9].steps.find(t=>t.id==='haven');
  for(const line of [lesson.text,errandStories[10].end,noteAction(plazaTrial(true),lesson).line]){
    assert.match(line,/星港和病毒原點.*切換分頁.*不會暫停.*仍會受傷/);
  }
});
test('切回病毒原點尚在等候全服戰況時，請神計時不會被凍結，也不會對亞當補打傷害',()=>{
  const s=metroTrial(new URLSearchParams('mode=boss&job=medium&god=yang&form=0'));
  const link=connectAdam(s,{request:assert.fail,save:assert.fail},()=>{});
  assert.equal(maskCommand(s,'form-3',false,()=>true),'');
  assert.equal(link.ready(metroZone(s.floor)),false);
  for(let i=0;i<300;i++)step(s,{attack:true},1/60);
  assert.ok(Math.abs(s.hero.divine.left-150)<1e-6);
  assert.equal(s.hero.divine.rest,175);
  assert.equal(s.elevator.metropolis.hp,adamHP);
});

test('解鎖後單人街道、支線、換樓及公會低樓層延用真人頻道，不改多人世界判定',()=>{
  const s=fieldTrial('outbreak',17,0),cloud={starport:{}};
  assert.equal(chatLocation(s,true),'');
  s.elevator.guildChat=true;
  assert.equal(chatLocation(s,true),'radio');
  s.hero.x=720;
  assert.equal(chatLocation(s,false),'');
  for(const state of [s,{...s,travel:1},{...s,floor:{...s.floor,room:0}},{...s,hero:{...s.hero,guild:{level:3}}}]){
    assert.equal(chatLocation(state,true),'radio');
    assert.ok(!sharedWorld(state,cloud));
  }
  assert.equal(chatLocation({...s,dead:true},true),'');
  assert.equal(chatLocation(plazaTrial(),true),'port');
});

test('離開星港續用同一頻道，保留待送訊息與游標，單人地圖不傳角色位置',async t=>{
  tab(t);
  const calls=[],lines=[],hero=plazaTrial().hero;
  const link=starLink({signal(){},save:async()=>true,connected:()=>true,
    async request(action,args){
      calls.push({action,...args});
      return {result:'ok',me:1001,frame:'a',since:args.text?10:9,people:[],lines:args.text?[[10,1001,args.text]]:[]};
    }},()=>{},(_,text)=>lines.push(text),assert.fail);
  link.tick('port',hero);await settle();assert.ok(link.send('離開四樓了'));
  delete hero.guild;
  link.tick('radio',hero);await settle();link.tick('radio',hero);await settle();
  assert.deepEqual(calls.map(v=>v.action),['port_join','port_join','port_sync']);
  assert.equal(new Set(calls.map(v=>v.visit)).size,1);
  assert.ok(calls[0].pose);assert.equal(calls[1].since,9);
  assert.ok(calls.slice(1).every(v=>v.pose===null));
  assert.deepEqual(lines,['離開四樓了']);
});
