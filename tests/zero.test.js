import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldTrial, zeroTrial, signalTrial } from '../src/disaster-trial.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { STEP, floorState } from '../src/data.js';
import { step, successor } from '../src/game.js';
import { zeroJobs, zeroCores, zeroHint, zeroTier } from '../src/zero-data.js';
import { zeroBlock, zeroTrust, zeroReady, zeroAction, zeroArrival, zeroEnd, validZero, zeroAffinity, zeroFailure } from '../src/zero.js';
import { zeroStart, zeroStep, zeroTarget, hotRail } from '../src/zero-field.js';
import { zeroPanel } from '../src/zero-ui.js';
import { voyageRules, canWeave, publicRules, liveRules, voyageSpeed } from '../src/voyage.js';
import { exchangeFloor } from '../src/floor-log.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';

const yes=()=>true,no=()=>false,silent=()=>{};
function reload(s) {
  const mem=trialStore(),db=storage(()=>mem,assert.fail);
  assert.ok(db.write(s));
  const t=db.read();
  assert.deepEqual(t,s);
  return t;
}
function play(s) {
  const r=zeroStart(s);
  assert.ok(r);
  for(let i=0;i<2100 && !r.lost && zeroTarget(r);i++) {
    const [x]=zeroTarget(r);
    zeroStep(r,{left:r.x>x+6,right:r.x<x-6,jump:true,hit:true,use:true},1/60);
  }
  assert.equal(r.lost,'');
  assert.equal(r.step,3);
  return r;
}
test('航線看歷史最高樓層，未選職、斷電、艙外和攜帶時禁止出發',()=>{
  const s=zeroTrial();
  s.floor.n=10;
  assert.match(zeroAction(s,'core-leaf',yes),/11/);
  assert.ok(!s.elevator.zero);
  s.itinerary={top:11,legacy:0,stops:[]};
  assert.match(zeroAction(s,'core-leaf',yes),/溫室/);
  for(const change of [t=>t.hero.career.stage='job',t=>t.hero.x=620,t=>t.elevator.grid.reserve=0,t=>t.hero.carry={},t=>t.travel=1]) {
    const t=structuredClone(s);change(t);
    assert.ok(zeroBlock(t));
    assert.equal(zeroStart(t),null);
  }
  assert.ok(zeroAction(s,'dock',yes,play(s)));
  assert.ok(zeroAction(s,'reply-0',yes));
  assert.equal(zeroReady(s),false);
  s.itinerary.top=14;
  assert.ok(zeroReady(s));
});
for(const k of Object.keys(zeroCores)) test('六站可用分身完成，重讀保留交涉與核心進化 · '+zeroCores[k][0],()=>{
  let s=zeroTrial();
  assert.ok(zeroAction(s,'core-'+k,yes));
  const floor=structuredClone(s.floor),hero=structuredClone(s.hero);
  for(const [i,j] of zeroJobs.entries()) {
    const r=play(s);
    assert.equal(r.index,i);
    if(i===5) assert.equal(r.enemies.length,0);
    assert.ok(zeroAction(s,'dock',yes,r));
    s=reload(s);
    assert.match(zeroPanel(s,false),new RegExp(j.person));
    assert.equal(zeroStart(s),null);
    assert.ok(zeroAction(s,'reply-0',yes));
    assert.equal(zeroAction(s,'reply-0',yes),'');
    assert.equal(zeroAction(s,'dock',yes,r),'');
    s=reload(s);
    assert.equal(zeroTier(s.elevator.zero),i>=4?3:i>=1?2:1);
  }
  assert.equal(zeroEnd(s.elevator.zero),'七號與零號');
  assert.equal(s.home.research,12+3+4+8+10+5);
  assert.deepEqual(s.floor,floor);assert.deepEqual(s.hero,hero);
  assert.equal(zeroStart(s),null);
  assert.match(zeroPanel(s,false),/七號與零號/);
});
test('救援、交換與掠奪決定援護和追兵，最後一站有三種結局',()=>{
  for(const [i,t] of [2,1,-2].entries()) {
    const s=zeroTrial(1);zeroAction(s,'dock',yes,play(s));
    zeroAction(s,'reply-'+i,yes);
    const r=zeroStart(s);
    assert.equal(zeroTrust(s.elevator.zero),t);
    assert.equal(r.allied,t>=2);assert.equal(r.enemies.length,2+Number(t<0));
  }
  for(const [end,n] of [['孤獨的廣播',0],['守燈人的家',1]]) {
    const s=zeroTrial(6,'fold');s.elevator.zero.log=[2,1,1,1,1];
    zeroAction(s,'dock',yes,play(s));
    zeroAction(s,'reply-'+n,yes);
    assert.equal(zeroEnd(reload(s).elevator.zero),end);
    assert.equal(s.home.research,n?12:22);
  }
});
test('安全層更換消耗兩份研究，進度繼承，失敗或餘額不足不扣款',()=>{
  const s=zeroTrial(3);
  assert.match(zeroAction(s,'core-fold',yes),/安全層/);
  s.floor=floorState(21);s.home.research=1;
  assert.match(zeroAction(s,'core-fold',yes),/研究/);
  s.home.research=2;
  assert.equal(zeroAction(s,'core-fold',no),zeroFailure);
  assert.equal(s.elevator.zero.kind,'forge');assert.equal(s.home.research,2);
  assert.ok(zeroAction(s,'core-fold',yes));
  assert.equal(s.home.research,0);assert.equal(zeroTier(s.elevator.zero),2);
  const before=structuredClone(s.elevator.zero);
  s.dead=true;successor(s,()=>.49);
  assert.deepEqual(s.elevator.zero,before);
});
test('世界規則新增、替換、移除只寫一次，保留暗規時段、原種子及回訪狀態',()=>{
  for(const [op,list] of [['add-spring',['homewind','spring']],['swap-spring',['spring']],['erase',[]]]) {
    const s=zeroTrial(1),v=structuredClone(s.floor.exploration);
    for(const k of ['add-aid','swap-homewind','swap-nope','add-anchor','swap-ore']) assert.ok(!canWeave(s.floor,k));
    assert.equal(zeroAction(s,'world-'+op,no),zeroFailure);
    assert.equal(s.home.research,12);assert.equal(s.floor.weave,undefined);
    assert.ok(zeroAction(s,'world-'+op,yes));
    assert.equal(s.home.research,11);
    assert.equal(zeroAction(s,'world-erase',yes),'');
    assert.deepEqual(publicRules(s.floor),list);
    assert.equal(voyageSpeed(s.floor,-1),op==='add-spring'?1.2:1);
    assert.deepEqual(s.floor.exploration,v);
    for(const [elapsed,extra] of [[30,['aid']],[75,['ore']],[120,[]]]) {
      const f={...s.floor,elapsed};assert.deepEqual(liveRules(f),list.concat(extra));
    }
    s.floor.started=true;
    s.floor=exchangeFloor(s,floorState(33),[]);
    const t=reload(s);
    t.floor=exchangeFloor(t,null,[],32);
    assert.deepEqual(publicRules(reload(t).floor),list);
    assert.equal(zeroAction(t,'world-erase',yes),'');
  }
});
test('悟性、專屬天賦與觀測之眼可免費干涉，解除禁令跨重試與重讀',()=>{
  const s=zeroTrial(1);
  assert.equal(zeroAffinity(s),'巧手');assert.ok(zeroAction(s,'bend',yes));assert.equal(s.home.research,12);
  assert.ok(zeroStart(reload(s)).bent);
  assert.equal(zeroAction(s,'bend',yes),'');
  s.hero.traits=[9];assert.equal(zeroAffinity(s,true),'悟性');
  zeroAction(s,'world-erase',yes);assert.equal(s.home.research,12);
  const eye=zeroTrial(3,'eye');eye.home.research=0;
  assert.ok(zeroAction(eye,'bend',yes));assert.ok(zeroAction(eye,'world-erase',yes));
  assert.equal(eye.home.research,0);
  const t=zeroTrial(4);
  assert.equal(zeroAction(t,'bend',no),zeroFailure);
  assert.ok(zeroAction(t,'bend',yes));assert.equal(t.home.research,11);
  const r=zeroStart(reload(t));r.age=36;zeroStep(r,{jump:true},1/60);assert.ok(!r.lost);
});
test('逾時、禁聲、逆流、間歇電弧和撤回不發獎，不影響本體',()=>{
  const s=zeroTrial(4),before=structuredClone(s),r=zeroStart(s);
  zeroStep(r,{},1/60);assert.equal(r.age,0);
  r.age=34.999;zeroStep(r,{left:true},1/60);
  assert.match(r.lost,/洪水/);assert.equal(zeroAction(s,'dock',yes,r),'');
  assert.deepEqual(s,before);
  const quiet=zeroStart(zeroTrial(2));
  for(let i=0;i<95;i++) zeroStep(quiet,{right:true},1/60);
  assert.equal(quiet.hearts,quiet.max-1);
  const drift=zeroStart(zeroTrial(3));
  zeroStep(drift,{hit:true},1/60);assert.ok(drift.x<69);
  const gate=zeroStart(zeroTrial(5));
  gate.age=.8;assert.ok(hotRail(gate,440));gate.age=2.6;assert.ok(!hotRail(gate,440));
});
test('核心只在主動抵達新樓生產，生命和魔法遵守耐久與儲電上限',()=>{
  for(const [k,key] of [['forge','gear'],['eye','research'],['fold','gem'],['leaf','herb'],['rune',null]]) {
    const s=zeroTrial(6,k),h=s.home,c=s.elevator;
    c.grid.reserve=5;c.door=95;
    const before=structuredClone(s);
    zeroArrival(s,false,silent);assert.deepEqual(s,before);
    zeroArrival(s,true,silent);
    if(key) assert.equal(h[key],(before.home[key]??0)+(key==='herb'?1:3));
    if(k==='leaf') assert.equal(c.door,100);
    if(k==='rune') {zeroArrival(s,true,silent);assert.equal(c.grid.reserve,6);}
  }
  // 開門也可能有既有補給。用同一張票和相同亂數比對有無核心。
  function travel(stage) {
    const s=zeroTrial(stage);
    const move=(frames,keys={})=>{for(let i=0;i<frames;i++) step(s,keys,STEP,silent,()=>.35);};
    move(1,{door:true});move(1,{door:true});move(25);
    s.floor.stay.elapsed=s.floor.elapsed=s.floor.stay.required;
    move(1,{next:true});move(76);
    assert.equal(s.floor.n,33);return reload(s).home.gear;
  }
  assert.equal(travel(1),travel(0)+1);
});
test('未完成、重複交涉與存檔失敗不發物資，拒收非法進度',()=>{
  const s=zeroTrial(1),r=zeroStart(s),before=structuredClone(s);
  assert.equal(zeroAction(s,'dock',yes,r),'');
  assert.equal(zeroAction(s,'dock',no,play(s)),zeroFailure);
  assert.deepEqual(s,before);
  zeroAction(s,'dock',yes,play(s));
  const z=structuredClone(s);
  assert.equal(zeroAction(s,'reply-0',no),zeroFailure);
  assert.deepEqual(s,z);
  for(const v of [{kind:'constructor'},{log:[1,2]},{charge:3},{bent:true},{log:Array(6).fill(0)}])
    assert.ok(!validZero({...s.elevator.zero,...v}));
});
test('航線操作寫入八樓導覽、筆記和十樓對話',()=>{
  const t=floorCourses[7].steps.find(o=>o.id==='navigation');
  for(const line of [t.text,noteAction(signalTrial('future'),t).line,errandStories[10].end]) assert.ok(line.includes(zeroHint));
});
test('高階世界能點選第二條規則，並防止重複、無效或暗規目標',()=>{
  const s=fieldTrial('twilight',17,6);
  s.floor.n=22;
  assert.match(zeroAction(s,'core-eye',yes),/觀測/);
  const [a,b,c]=publicRules(s.floor),k=Object.keys(voyageRules).find(id=>canWeave(s.floor,'add-'+id));
  assert.ok(k && b && c);
  assert.match(zeroPanel(s,false),/zeroOld/);
  const copy=structuredClone(s);
  assert.ok(!canWeave(s.floor,'add-'+k+'-'+b));
  assert.ok(!canWeave(s.floor,'erase-'+s.floor.exploration.hidden[0]));
  assert.ok(!canWeave(s.floor,'swap-'+b+'-'+a));
  zeroAction(s,'world-swap-'+k+'-'+b,yes);
  assert.deepEqual(publicRules(reload(s).floor),[a,k,c]);
  zeroAction(copy,'world-erase-'+b,yes);
  assert.deepEqual(publicRules(reload(copy).floor),[a,c]);
});
test('正式十一樓可接第一站，交涉完畢需再前進三層',()=>{
  const s=zeroTrial();s.floor=floorState(11);delete s.home.research;
  assert.ok(zeroAction(s,'core-rune',yes));
  const r=play(s);
  assert.ok(zeroAction(s,'dock',yes,r));
  assert.ok(zeroAction(s,'reply-1',yes));
  assert.equal(zeroReady(s),false);
  assert.match(zeroPanel(reload(s),false),/14F/);
});
