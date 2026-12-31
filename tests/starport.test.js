import test from 'node:test';
import assert from 'node:assert/strict';
import { starName, starRole, starPose, starDoll, starTracks, starSample } from '../src/starport-actors.js';
import { starDelay, starLink } from '../src/starport-link.js';
import { plazaTrial } from '../src/haven-trial.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';

const suit=[2,5,'moon','fox','','pilot','','sprout','tide','rabbit'];
const row=(x,number=1002)=>[number,6,100,suit,[x,264,1,1,0],true];
test('旅人編號、職業、等級及紙娃娃只採用可見資料',()=>{
  assert.equal(starName(1001),'旅人 1001');
  assert.equal(starRole(6,100),'刀客 · 1 階 1 級');
  assert.equal(starRole(11,333),'請神使 · 0 階 1 級');
  const doll=starDoll(6,100,suit);
  assert.equal(doll.look.hat,'moon');
  assert.equal(doll.look.suit,'fox');
  assert.equal(doll.look.weapon,'rabbit');
  assert.ok(doll.wear.blade && doll.wear.coat && !doll.wear.hammer);
  assert.deepEqual(starPose({x:1300.2,y:221.7,dir:-1,grounded:false,vx:50}),[1300,222,-1,0,1]);
  assert.equal(starDoll(7,1,[99,0,'constructor']).look.hat,'');
  for(let job=5;job<=11;job++)assert.equal(starDoll(job,1,suit).career.job,job);
});
test('同場不重畫自己或電梯內的旅人，走路內插、星軌直達、離場清除',()=>{
  const tracks=starTracks(new Map(),[row(1200),row(1210,1001),[1003,9,1,null,null,false],row(-1,1004)],1001,0);
  assert.equal(tracks.size,1);
  const moving=starTracks(tracks,[row(1250)],1001,300);
  const mid=starSample(moving.get(1002),450);
  assert.equal(mid.x,1225);assert.ok(mid.moving);
  assert.equal(starSample(moving.get(1002),650).moving,false);
  const jumped=starTracks(moving,[[1002,6,100,suit,[1300,190,-1,0,1],true]],1001,650);
  assert.equal(starSample(jumped.get(1002),800).grounded,false);
  const gate=starTracks(jumped,[row(4200)],1001,910);
  assert.equal(starSample(gate.get(1002),910).x,4200);
  assert.equal(starTracks(gate,[],1001,950).size,0);
});
test('獨處、有通知、多人停留與走動使用不同刷新間隔',()=>{
  assert.ok(starDelay(false,true,1)>starDelay(false,false,1));
  assert.ok(starDelay(true,true,2,false)>starDelay(true,true,2,true));
  assert.ok(starDelay(true,true,10,true)>starDelay(true,true,2,true));
});
test('第十層交件、筆記與回顧預告真人、人機與電梯聊天',()=>{
  const steps=floorCourses[9].steps;
  for(const text of [errandStories[10].end,steps.find(s=>s.id==='guild').text,noteAction(plazaTrial(true),steps.find(s=>s.id==='haven')).line]){
    assert.match(text,/單人世界、支線和副本都能聊/);
    assert.match(text,/追擊本輪在場累積傷害最高.*隨機點名其他人.*瞄準最遠/);
    assert.match(text,/斷線會自動重連.*每 1 點個人有效傷害獲得 1 EXP/);
    assert.match(text,/內測各安全層共用四樓.*旅人編號.*回到電梯.*人機才可詢價/);
  }
});
test('傳輸中的舊回覆不能讓離場的旅人重現，其他場景不連線',async t=>{
  globalThis.window=new EventTarget();globalThis.document=new EventTarget();
  t.after(()=>{delete globalThis.window;delete globalThis.document;});
  const p=plazaTrial().hero,actions=[],lines=[];
  let finish;
  const cloud={signal:()=>{},save:async()=>1,connected:()=>true,
    request:async action=>{
      actions.push(action);
      if(action==='port_join')return {result:'ok',people:[row(1200)],me:1001,since:1,lines:[],frame:'f'};
      if(action==='port_sync')return new Promise(done=>{finish=done;});
      return {result:'ok'};
    }};
  const link=starLink(cloud,()=>{},(...args)=>lines.push(args),assert.fail);
  const flush=()=>new Promise(done=>setImmediate(done));
  link.tick('',p);assert.equal(actions.length,0);
  link.tick('port',p);await flush();assert.equal(link.tracks.size,1);
  assert.ok(link.send('大家好'));assert.ok(!link.send('請勿連按'));
  link.tick('port',p);link.tick('',p);
  finish({result:'ok',me:1001,people:[row(1300)],lines:[[2,1002,'舊訊息']],since:2});await flush();
  assert.equal(link.tracks.size,0);assert.equal(lines.length,0);
  assert.deepEqual(actions,['port_join','port_sync','port_leave']);
});

function chatClients(t,request){
  globalThis.window=new EventTarget();globalThis.document=new EventTarget();
  t.after(()=>{delete globalThis.window;delete globalThis.document;});
  let now=1000;
  t.mock.method(performance,'now',()=>now);
  const lines=[],status=[],calls=[],hero=plazaTrial().hero;
  const cloud={signal(){},connected:()=>false,save:async()=>1,request:async(action,args)=>{
    calls.push({action,...args});
    return request(action,args,calls.length);
  }};
  const link=starLink(cloud,state=>status.push(state),(id,text)=>lines.push(text),assert.fail);
  async function tick(ms=0){
    now+=ms;link.tick('port',hero);
    await new Promise(done=>setImmediate(done));
  }
  return {tick,link,lines,status,calls};
}
const chatFrame=(since,lines=[])=>({result:'ok',people:[row(1300)],me:1001,since,lines,frame:'same'});
test('斷網跨過在線期限仍保留造訪與收件位置，重連後能繼續雙向聊天',async t=>{
  const {tick,link,lines,status,calls}=chatClients(t,async (op,args,n)=>
    op==='port_join'?chatFrame(8):n===3?chatFrame(9,[[9,1002,'等你']]):chatFrame(10,[[10,1001,args.text]]));
  await tick();window.dispatchEvent(new Event('offline'));
  assert.equal(status.at(-1),'重新連線');
  assert.equal(link.tracks.size,0);assert.ok(!link.send('未送出'));
  window.dispatchEvent(new Event('online'));await tick(26000);await tick();
  assert.equal(calls[1].since,8);
  assert.ok(link.send('回來了'));await tick();
  assert.deepEqual(lines,['等你','回來了']);
  assert.deepEqual(calls.map(v=>v.action),['port_join','port_join','port_sync','port_sync']);
  assert.equal(new Set(calls.map(v=>v.visit)).size,1);
});
test('送出回覆遺失、造訪逾時再入場，重送同一訊息識別碼且不重複顯示',async t=>{
  const {tick,link,lines,calls}=chatClients(t,async(op,args,n)=>{
    if(op==='port_join')return chatFrame(5);
    if(n===2)throw Error('中斷');
    if(n===4)return {result:'expired'};
    return chatFrame(6,[[6,1001,args.text]]);
  });
  await tick();assert.ok(link.send('集合'));await tick();
  link.reconnect();await tick();await tick();await tick(300);await tick();
  assert.deepEqual(lines,['集合']);
  const sent=calls.filter(v=>v.text);
  assert.equal(sent.length,3);assert.equal(new Set(sent.map(v=>v.messageId)).size,1);
  assert.ok(link.send('下一則'));
});
test('未收到上線事件或舊請求卡住時仍能恢復，遲到的舊名單與訊息不覆蓋新連線',async t=>{
  let complete;
  const {tick,link,lines,status}=chatClients(t,async(op,args,n)=>{
    if(n===1)return new Promise(done=>{complete=done;});
    return op==='port_join'?chatFrame(1):chatFrame(2,[[2,1002,'恢復']]);
  });
  await tick();await tick(23000);await tick();
  complete(chatFrame(1,[[1,1002,'過期']]));await tick();
  assert.deepEqual(lines,['恢復']);assert.equal(status.at(-1),'連線');
  window.dispatchEvent(new Event('offline'));await tick(8100);
  assert.ok(link.send('在線'));
});
