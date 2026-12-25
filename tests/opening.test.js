import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step } from '../src/game.js';
import { openingGuide, guidedInput, guideMenu } from '../src/guide.js';
import { newArrival, prepareRecreation } from '../src/routes.js';
import { STEP } from '../src/data.js';
import { storage } from '../src/save.js';
import { menuCommand } from '../src/menus.js';
import { input } from '../src/controls.js';

const rng=()=>.51;
const all={door:true,next:true,eat:true,axis:1,jump:true,down:true,attack:true,moveItem:true,skill:true};
function tick(s,keys={},n=1) {
  for(let i=0;i<n;i++) step(s,guidedInput(openingGuide(s),keys),STEP,undefined,rng);
}
function reload(s) {
  let raw;
  const db=()=>storage(()=>({getItem:()=>raw??null,setItem:(_,v)=>{raw=v;}}),assert.fail);
  assert.ok(db().write(s));
  return db().read();
}
test('首趟每步只接受目標動作，關門後免等且不中斷計時，選好分支才恢復自由操作',()=>{
  let s=start(rng);
  const check=key=>assert.equal(openingGuide(s).control,key);
  check('door');
  assert.deepEqual(guidedInput(openingGuide(s),all),{door:true});
  tick(s,all);check(null);
  tick(s,all,18);check('right');
  tick(s,{axis:-1,jump:true,door:true},5);
  assert.equal(s.hero.x,140);
  assert.ok(s.floor.open && s.hero.grounded);
  tick(s,all,60);check('moveItem');
  tick(s,{axis:1,attack:true,jump:true},5);check('moveItem');
  assert.ok(!s.hero.swing && !s.hero.carry);
  tick(s,all);check('left');
  tick(s,all,3);assert.ok(s.hero.carry);
  s=reload(s);check('left');
  tick(s,{axis:-1},85);check('moveItem');
  tick(s,all);check('attack');
  assert.equal(s.hero.career.stage,'loaded');
  tick(s,{door:true,next:true},8);check('attack');
  tick(s,{attack:true},84);check('door');
  tick(s,all);check(null);
  tick(s,{},20);check('next');
  s=reload(s);check('next');
  const x=s.hero.x,time=s.floor.elapsed;
  tick(s,{...all,next:false},80);
  assert.equal(s.hero.x,x);assert.ok(!s.floor.open && !s.travel && s.floor.elapsed>time);
  assert.ok(s.floor.stay.elapsed<s.floor.stay.required);
  check('next');tick(s,all);assert.ok(s.travel>0);
  tick(s,{},85);assert.equal(s.hero.career.stage,'job');
  assert.ok(!newArrival(s,'start'));
  for(const c of ['job-6','route-1','start']) assert.ok(newArrival(s,c));
  assert.equal(openingGuide(s),null);assert.equal(guidedInput(null,all),all);
  assert.ok(guideMenu(null,'build'));
  const next=prepareRecreation(s,rng);
  newArrival(next,'birth',rng);newArrival(next,'start');
  assert.equal(openingGuide(next).control,'door');
});
test('空手即使已滿停留時間也不能跳過交貨，舊角色讀檔後接續引導',()=>{
  const s=start(rng);
  Object.assign(s.floor,{started:true,rich:false,elapsed:60});
  s.floor.stay.elapsed=30;
  const loaded=reload(s);
  tick(loaded,{next:true,attack:true,axis:1},20);
  assert.equal(loaded.travel,0);assert.equal(loaded.hero.x,140);
  assert.equal(openingGuide(loaded).control,'door');
  loaded.floor.objects=[];
  assert.equal(openingGuide(loaded).control,'next');
  tick(loaded,{next:true});tick(loaded,{},80);
  assert.equal(loaded.hero.career.stage,'haul');
});
test('禁止非目標選單及指令，艙內沒有空位只准收納，收納後立即鎖回背包',()=>{
  const s=start(rng);
  for(const name of ['inventory','character','map','build','gear','talents','home','arts']) assert.ok(!guideMenu(openingGuide(s),name));
  assert.ok(guideMenu(openingGuide(s),'pause'));
  tick(s,{door:true});tick(s,{},21);
  s.elevator.items=[{type:'box',id:'舊箱',x:140}];
  s.hero.carry=s.floor.objects.shift();
  const g=openingGuide(s);assert.equal(g.control,'inventory');
  assert.ok(guideMenu(g,'inventory'));
  const prev=structuredClone(s);
  for(const cmd of ['salvage','make-tier','take-0','in-gear','recall']) assert.equal(menuCommand(s,cmd),'');
  assert.deepEqual(s,prev);
  assert.ok(menuCommand(s,'pack'));assert.equal(s.home.packed.length,1);
  assert.equal(menuCommand(s,'pack'),'');assert.equal(openingGuide(s).control,'attack');
  tick(s,{attack:true},110);assert.equal(openingGuide(s).control,'door');
  assert.ok(!guideMenu(openingGuide(s),'inventory'));
});
test('支線只許走向出口，破門時指引修門，崩塌撤離與永久死亡照常結算',()=>{
  for(const outside of [true,false]) {
    const s=start(rng),f=s.floor;
    tick(s,{door:true});tick(s,{},21);
    f.room=0;s.hero.x=f.rooms[0].center-100;
    assert.equal(openingGuide(s).control,'right');
    s.hero.x=f.rooms[0].center;
    assert.equal(openingGuide(s).control,'door');
    tick(s,{door:true});assert.equal(f.room,-1);
    s.hero.x=140;s.elevator.door=0;f.repair=.3;
    assert.equal(openingGuide(s).control,null);tick(s,{},20);
    assert.equal(openingGuide(s).control,'door');tick(s,{door:true});
    assert.equal(s.elevator.door,100);
    if(outside) s.hero.x=360;
    f.elapsed=f.limit-STEP/2;
    assert.equal(openingGuide(s).step,0);
    tick(s,{next:true});
    assert.equal(!!s.dead,outside);assert.equal(s.floor.n,2);
  }
});
test('舊檔搬運途中遇路障能放下、轉身破壞、再搬回艙內',()=>{
  const s=start(rng);tick(s,{door:true});tick(s,{},22);
  s.floor.enemies=[];s.hero.x=750;s.hero.dir=1;s.hero.carry=s.floor.objects.shift();
  assert.equal(openingGuide(s).control,'moveItem');tick(s,{moveItem:true});
  assert.equal(openingGuide(s).control,'attack');tick(s,{attack:true},105);
  assert.equal(s.floor.blocks[0].hp,0);assert.equal(openingGuide(s).control,'moveItem');
  tick(s,{moveItem:true});assert.equal(openingGuide(s).control,'left');
});
test('鍵盤、觸控及頭頂提示共用同一限制，舊的長按不能跨步驟觸發',t=>{
  const handlers={},pad={dataset:{key:'right'},addEventListener:(name,fn)=>handlers[name]=fn,
    classList:{add(){},remove(){}},setPointerCapture(){}};
  globalThis.document={querySelectorAll:()=>[pad]};
  globalThis.window={addEventListener:(name,fn)=>handlers[name]=fn};
  t.after(()=>{delete globalThis.window;delete globalThis.document;});
  let key='door';
  const c=input(assert.fail,k=>k===key,{unlock(){}});
  const press=code=>handlers.keydown({code,preventDefault(){}});
  const touch=()=>handlers.pointerdown({button:0,pointerId:4,preventDefault(){}});
  press('KeyD');touch();c.tap('next');press('KeyE');
  const result=c.poll();assert.ok(result.door && !result.next && !result.axis);
  key='right';touch();assert.equal(c.poll().axis,1);
  key='moveItem';assert.equal(c.poll().axis,0);
  key='right';assert.equal(c.poll().axis,0);
});

test('觸控換樓不需指標捕捉，關門期間不預約，點一次只送出一次換樓',t=>{
  const handlers={};
  const button={dataset:{key:'next'},disabled:true,addEventListener:(name,fn)=>handlers[name]=fn};
  globalThis.document={querySelectorAll:()=>[button]};
  globalThis.window={addEventListener(){}};
  t.after(()=>{delete globalThis.window;delete globalThis.document;});
  const s=start(rng);
  s.hero.career.stage='loaded';
  Object.assign(s.floor,{started:true,open:false,aperture:1,elapsed:6});
  s.floor.stay.elapsed=6;
  const c=input(assert.fail,k=>openingGuide(s)?.control===k,{unlock(){}});
  handlers.click();
  tick(s,{},40);
  assert.equal(openingGuide(s).control,'next');
  button.disabled=false;
  tick(s,c.poll());
  assert.equal(s.travel,0);
  handlers.click();
  tick(s,c.poll());
  assert.ok(s.travel>0);
  assert.ok(!c.poll().next);
  tick(s,{},90);
  assert.equal(s.floor.n,2);
  assert.equal(s.hero.career.stage,'job');
});

test('舊檔剩 19 秒時首趟直接解鎖，仍須手動出發，下一層恢復最低停留',()=>{
  const s=start(rng);
  s.hero.career.stage='loaded';
  const f=s.floor;
  Object.assign(f,{started:true,open:false,aperture:0,elapsed:11});
  f.stay.elapsed=11;
  const saved=reload(s);
  assert.equal(openingGuide(saved).control,'next');
  assert.equal(saved.floor.stay.elapsed,11);
  tick(saved,{},60);
  assert.equal(saved.travel,0);
  tick(saved,{next:true});
  assert.ok(saved.travel>0);
  tick(saved,{},90);
  assert.equal(saved.hero.career.stage,'job');
  for(const cmd of ['job-6','route-1','start']) assert.ok(newArrival(saved,cmd));
  // 排除隨機巨獸破門，單獨驗證下一層的停留限制。
  saved.floor.enemies=[];
  tick(saved,{door:true});tick(saved,{},24);
  tick(saved,{door:true});tick(saved,{},24);
  tick(saved,{next:true});
  assert.equal(saved.travel,0);
  assert.equal(saved.floor.n,2);
  assert.ok(saved.floor.started && !saved.floor.open && saved.floor.aperture===0);
  assert.ok(saved.floor.stay.elapsed<2);
  tick(saved,{},1800);
  tick(saved,{next:true});
  assert.ok(saved.travel>0);
});
