import { firstAid } from '../src/first-aid.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step, successor, edge } from '../src/game.js';
import { floorState, STEP, GATE, LENGTH, monster } from '../src/data.js';
import { worldById } from '../src/destinations.js';
import { stayReady, stayRemaining } from '../src/elevator.js';
import { collapseRemaining, collapsing, TRIAL_STAY } from '../src/world.js';
import { passageClosed, exitWarning, portal, interact } from '../src/expedition.js';
import { CABIN_RIGHT } from '../src/physics.js';
import { storage } from '../src/save.js';
import { prepareRecreation } from '../src/routes.js';
import { canJoin } from '../src/talent-events.js';
import { employed } from './role-fixture.js';

const rng=()=>.3;
const key='survivalworld:prototype:v1';
const run=(s,i={},n=1,emit=()=>{})=>{for(let j=0;j<n;j++) step(s,i,STEP,emit,rng);};
const quiet=s=>{s.floor.enemies=[];s.floor.events=[];return s;};
function db(raw=null) {
  const files=new Map([[key,raw]]),alerts=[];
  const open=()=>storage(()=>({getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)}),m=>alerts.push(m));
  return {files,alerts,open};
}
function reload(s) {
  const {open,alerts}=db();
  assert.ok(open().write(s));const next=open().read();
  assert.deepEqual(next,s);assert.deepEqual(alerts,[]);
  return next;
}
function close(s) {run(s,{door:true});run(s,{},21);}
test('整備不限時，操作失敗未起算，首次開門才起算且未滿不能換樓',()=>{
  const s=quiet(start(rng)),f=s.floor;
  const notes=[];
  run(s,{next:true},1,(_,text)=>notes.push(text));
  assert.match(notes.at(-1),/首次開門/);
  run(s,{},2400);
  assert.equal(f.elapsed,0);assert.equal(f.stay.elapsed,0);
  s.elevator.door=0;f.repair=2;
  run(s,{door:true});assert.equal(f.started,false);
  s.elevator.door=100;f.repair=0;
  run(s,{door:true});assert.ok(f.started);
  assert.equal(f.stay.elapsed,STEP);assert.equal(f.elapsed,STEP);
  run(s,{},30);close(s);
  run(s,{next:true},1,(_,text)=>notes.push(text));
  assert.match(notes.at(-1),/最低停留/);assert.equal(s.travel,0);
});
test('關門、重新開門、讀檔與換角均延續最低停留；到期不自動換樓',()=>{
  let s=quiet(start(rng));run(s,{door:true});run(s,{},240);
  close(s);const before=s.floor.stay.elapsed;
  s=reload(s);run(s,{door:true});run(s,{},21);
  assert.ok(s.floor.stay.elapsed>before);
  const next=prepareRecreation(s,rng);
  assert.deepEqual(next.floor.stay,s.floor.stay);
  run(s,{},Math.ceil((TRIAL_STAY-s.floor.stay.elapsed)/STEP)+5);
  assert.ok(stayReady(s.floor));assert.equal(s.floor.n,1);assert.ok(s.floor.open);
  assert.equal(s.floor.stay.elapsed,TRIAL_STAY);
  assert.ok(collapseRemaining(s.floor)>200);
  run(s,{next:true});assert.equal(s.travel,0);
  close(s);run(s,{next:true});assert.ok(s.travel);
  s=reload(s);run(s,{},90);assert.equal(s.floor.n,2);
  assert.equal(s.floor.stay.elapsed,0);assert.equal(s.floor.elapsed,0);assert.equal(s.floor.started,false);
});
test('各世界崩塌規則與速度不同，永不崩塌世界可長期探索、報名試煉及離開',()=>{
  const s=quiet(employed(start(rng)));
  const a=floorState(1,rng),b=floorState(2,rng,{},()=>worldById('warehouse')),c=floorState(3,rng,{},()=>worldById('twilight'));
  assert.notEqual(a.world.id,b.world.id);
  assert.notEqual(a.limit,b.limit);
  assert.notEqual(a.world.collapse.inner,b.world.collapse.inner);
  for(const f of [a,b]) {f.started=true;f.elapsed=f.limit-f.world.collapse.inner;assert.equal(edge(f),LENGTH);}
  s.floor=c;quiet(s);run(s,{door:true});
  assert.equal(c.limit,null);assert.equal(collapseRemaining(c),Infinity);
  run(s,{},24000);assert.ok(c.elapsed>399);assert.ok(!collapsing(c));
  assert.equal(edge(c),c.end);assert.ok(stayReady(c));assert.ok(canJoin(s));
  const loaded=reload(s);close(loaded);run(loaded,{next:true});run(loaded,{},90);
  assert.equal(loaded.floor.n,4);
});
test('完全崩塌可越過最低停留，艙內強制撤離，門未關且同幀按 R 也只結算一次',()=>{
  const s=quiet(start(rng));
  s.floor=floorState(1,rng,{},()=>({id:'short-test',theme:0,limit:4,outer:1,inner:1,stay:30}));
  quiet(s);s.floor.started=true;s.floor.elapsed=4-STEP/2;
  s.floor.stay.elapsed=3;s.floor.open=true;s.floor.aperture=1;
  s.hero.carry=s.floor.objects.shift();s.home.gear=4;s.hero.gear=2;s.elevator.door=0;
  const events=[];run(s,{next:true},1,k=>events.push(k));
  assert.equal(s.floor.n,2);assert.equal(s.hero.career.stage,'job');
  assert.equal(s.home.gear,6);assert.equal(s.elevator.items.length,1);
  assert.ok(s.elevator.door>0);assert.deepEqual(events.filter(k=>k==='arrive'),['arrive']);
  assert.equal(s.travel,0);run(s,{next:true},100);assert.equal(s.floor.n,2);
  reload(s);
});
test('完全崩塌時主街、門縫及室內的角色永久死亡，電梯只離開一次，讀檔後接替不跳樓',()=>{
  for(const [room,x] of [[-1,400],[-1,GATE], [0,900]]) {
    let s=quiet(start(rng));const f=s.floor;
    f.started=true;f.open=true;f.aperture=1;f.elapsed=f.limit-STEP/2;f.room=room;
    s.hero.x=x;s.hero.gear=7;s.home.gear=9;s.elevator.items=[{type:'box',x:90,id:'safe'}];
    const events=[];run(s,{door:true,next:true},1,k=>events.push(k));
    assert.match(s.dead,/完全崩塌/);assert.equal(s.hero.hp,0);assert.equal(s.hero.gear,0);
    assert.equal(s.floor.n,2);assert.equal(s.deathFloor,1);assert.equal(s.home.gear,9);
    assert.deepEqual(events.filter(k=>k==='arrive'||k==='dead'),['dead','arrive']);
    s=reload(s);run(s,{next:true},100);assert.equal(s.floor.n,2);
    successor(s,rng,true);assert.equal(s.hero.id,2);assert.equal(s.floor.n,2);
    assert.equal(s.hero.traits.length,0);assert.equal(s.elevator.items[0].id,'safe');
    assert.equal(s.dead,false);assert.equal(s.deathFloor,undefined);reload(s);
  }
});
test('無每日穿越限制：連續十二次符合條件的主動換樓',()=>{
  const s=quiet(start(rng));
  for(let n=1;n<=12;n++) {
    if(!s.elevator.grid.reserve) assert.ok(firstAid(s,'crank',()=>true));
    quiet(s);run(s,{door:true});run(s,{},Math.ceil(TRIAL_STAY/STEP)+2);
    close(s);run(s,{next:true});run(s,{},85);
    assert.equal(s.floor.n,n+1);assert.equal(s.floor.started,false);
  }
});
test('第十版舊檔拆分艙體並按已開門秒數補停留，不變更舊崩塌規則或角色家園',()=>{
  for(const [started,elapsed] of [[false,0],[true,17],[true,88]]) {
    const s=employed(start(rng));s.floor.started=started;s.floor.elapsed=elapsed;
    s.elevator.door=62;s.elevator.tier=1;s.elevator.items=[{type:'fridge',x:95,id:'old'}];
    s.home.food=12;s.hero.food=3;s.hero.career.timers.heal=4;
    const old=structuredClone(s);Object.assign(old.home,old.elevator);
    delete old.elevator;delete old.floor.world;delete old.floor.stay;
    const raw=JSON.stringify({version:10,state:old}),{open,files,alerts}=db(raw),file=open();
    const read=file.read();assert.ok(read);
    assert.equal(read.floor.stay.elapsed,Math.min(TRIAL_STAY,elapsed));
    assert.equal(read.floor.limit,300);assert.equal(read.floor.elapsed,elapsed);
    assert.deepEqual(read.elevator,s.elevator);assert.deepEqual(read.home,s.home);assert.deepEqual(read.hero,s.hero);
    assert.ok(file.write(read));assert.equal(files.get(key+':backup-v10'),raw);
    assert.deepEqual(open().read(),read);assert.deepEqual(alerts,[]);
  }
});
test('損壞的新計時、世界政策及物件重複歸屬不覆寫原檔',()=>{
  for(const mutate of [
    s=>s.floor.stay.elapsed=-1,s=>s.floor.stay.elapsed=31,s=>s.floor.world.collapse.kind='unknown',
    s=>s.floor.limit=null,s=>s.home.items=[],s=>s.deathFloor=1,
  ]) {
    const s=start(rng);mutate(s);
    const raw=JSON.stringify({version:11,state:s}),{open,files}=db(raw),file=open();
    assert.equal(file.read(),null);assert.ok(!file.write(start(rng)));assert.equal(files.get(key),raw);
  }
});

test('最低停留不能比已經過的世界時間長，異常舊內容保留，同步快照照常讀入',()=>{
  const s=start(rng);run(s,{door:true});run(s,{},194);
  reload(s);
  s.floor.stay.elapsed=30;
  const raw=JSON.stringify({version:11,state:s}),{open,files}=db(raw),file=open();
  assert.equal(file.read(),null);assert.ok(!file.write(start(rng)));
  assert.equal(files.get(key),raw);
});
test('崩塌紅線抵達門縫後停在艙內安全端，角色中心位於線上可生還，線外會死亡',()=>{
  for(const x of [CABIN_RIGHT,200,211,212]) {
    const s=quiet(start(rng)),f=s.floor;
    run(s,{door:true});f.aperture=1;f.elapsed=295;f.stay.elapsed=30;s.hero.x=x;
    assert.equal(edge(f),CABIN_RIGHT);
    run(s);
    assert.equal(!!s.dead,x>CABIN_RIGHT);
    if(!s.dead) {run(s,{},305);assert.equal(s.floor.n,2);assert.equal(s.dead,false);}
  }
});
test('內外兩段崩塌都依出口位置預警，消失後不再導向該出口，僅能用有效信標',()=>{
  for(const index of [0,1]) {
    const s=start(rng),f=s.floor;
    run(s,{door:true});f.aperture=1;f.room=index;f.gifts.trial='active';
    const x=f.rooms[index].center;
    const left=index===0?45*x/LENGTH:45+100*(x-LENGTH)/(f.end-LENGTH);
    s.hero.x=x-31;f.elapsed=f.limit-left-.5;
    const site=portal(s);
    assert.equal(site.type,'exit');
    assert.ok(!passageClosed(f,site));
    assert.match(exitWarning(s),/中央出口約 1 秒後封閉/);
    f.elapsed+=.75;
    assert.ok(edge(f)>s.hero.x && passageClosed(f,site));
    assert.match(exitWarning(s),/出口已崩塌 · 無可用信標/);
    const notes=[];
    interact(s,site,(_,msg)=>notes.push(msg));
    assert.equal(f.room,index);assert.deepEqual(notes,['通道已崩塌']);
    s.elevator.items=[{type:'generator',x:55},{type:'beacon',x:121}];
    assert.match(exitWarning(s),/從背包使用回程信標/);
    f.recalled=true;assert.match(exitWarning(s),/無可用信標/);
    f.recalled=false;f.open=false;assert.match(exitWarning(s),/無可用信標/);
  }
  const s=start(rng);s.floor=floorState(3,rng,{},()=>worldById('twilight'));s.floor.room=0;s.floor.started=true;
  assert.equal(exitWarning(s),'');
});
