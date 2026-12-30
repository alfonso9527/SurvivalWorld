import test from 'node:test';
import assert from 'node:assert/strict';
import { sharedWorld, bindWorldFocus } from '../src/shared-play.js';
import { plazaTrial } from '../src/haven-trial.js';
import { metroTrial } from '../src/metro-trial.js';
import { starLink } from '../src/starport-link.js';
import { connectAdam } from '../src/world-adam.js';
import { adamHP } from '../src/adam-data.js';
import { metroZone, metroLeave } from '../src/metro.js';
import { step } from '../src/game.js';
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

test('失焦放開操作，切頁只啟動一次背景更新，返回校時，離頁停止',t=>{
  const hide=tab(t),pulses=[],timers=new Set();
  let live=true,released=0,paused=0,resumed=0,now=100;
  t.mock.method(performance,'now',()=>now);
  t.mock.method(globalThis,'setInterval',f=>{timers.add(f);return f;});
  t.mock.method(globalThis,'clearInterval',f=>timers.delete(f));
  bindWorldFocus({live:()=>live,release:()=>released++,pause:()=>paused++,advance:dt=>pulses.push(dt),resume:()=>resumed++});
  window.dispatchEvent(new Event('blur'));
  assert.ok(released && !paused && !timers.size);
  hide(true);hide(true);assert.equal(timers.size,1);
  now+=500;for(const pulse of timers)pulse();
  now+=60000;hide(false);
  assert.deepEqual(pulses,[.5,1]);
  assert.ok(!timers.size && !paused && resumed===1);
  live=false;hide(true);assert.ok(paused && !timers.size);
  hide(false);live=true;hide(true);
  window.dispatchEvent(new Event('pagehide'));
  assert.equal(timers.size,0);
  hide(false);assert.equal(resumed,1);
  window.dispatchEvent(Object.assign(new Event('pageshow'),{persisted:true}));
  assert.equal(resumed,2);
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
    link.tick(room,hero,true);await settle();
    hide(true);now+=9000;link.tick(room,hero,true);await settle();
    assert.ok(link.send('測試'));
    now+=500;link.tick(room,hero,true);await settle();
    hide(false);link.tick(room,hero,true);await settle();
    assert.deepEqual(calls.map(v=>v[0]),['port_join','port_sync','port_sync','port_sync']);
    assert.equal(new Set(calls.map(v=>v[1])).size,1);
    assert.deepEqual(lines.pop(),[1010,'測試',true,'白雲']);
    window.dispatchEvent(new Event('pagehide'));
    assert.equal(calls.at(-1)[0],'port_leave');
  }
  link.tick('radio',hero,false);await settle();hide(true);
  assert.equal(calls.at(-1)[0],'port_leave');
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
