import { firstAid } from '../src/first-aid.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step, successor } from '../src/game.js';
import { STEP } from '../src/data.js';
import { storage } from '../src/save.js';
import { prepareRecreation, newArrival } from '../src/routes.js';
import { planDestination, stopName, worldProfiles, worldById } from '../src/destinations.js';

const key='survivalworld:prototype:v1';
const rng=()=>.45;
function store(raw=null) {
  const data=new Map([[key,raw]]), warnings=[];
  const db=()=>storage(()=>({getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}),m=>warnings.push(m));
  return {data,db,warnings};
}
function reload(s) {
  const {db,warnings}=store();
  assert.ok(db().write(s));
  const loaded=db().read();
  assert.deepEqual(loaded,s);
  assert.deepEqual(warnings,[]);
  return loaded;
}
function leave(s,roll) {
  Object.assign(s.floor,{started:true,rich:false,elapsed:30,open:false,aperture:0});
  s.floor.stay.elapsed=s.floor.stay.required;
  step(s,{next:true},STEP,undefined,()=>roll);
  assert.ok(s.travel>0);
}
function finish(s) {
  for(let i=0;i<90 && s.travel;i++) step(s,{},STEP,undefined,()=>assert.fail('運行中不應再抽目的地或地圖'));
  assert.equal(s.travel,0);
  assert.equal(s.destination,undefined);
}
test('首層固定教學，第二層可抽到三個世界，規則及時限跟隨目的地',()=>{
  for(const [i,profile] of worldProfiles.entries()) {
    const s=start(rng);
    assert.equal(s.floor.world.id,'market');
    assert.equal(s.floor.objects[0].x,352);
    leave(s,(i+.5)/3);
    finish(s);
    assert.equal(s.floor.n,2);
    assert.equal(s.floor.world.id,profile.id);
    assert.equal(s.floor.theme,profile.theme);
    assert.equal(s.floor.limit,profile.limit);
    assert.equal(s.floor.world.collapse.inner,profile.inner);
    assert.equal(s.hero.career.stage,'haul');
    assert.equal(s.floor.started,false);
    assert.equal(s.floor.stay.elapsed,0);
    assert.equal(s.floor.rich,null);
    reload(s);
  }
});
test('關門等待與拒絕出發不預抽目的地，運行中重讀完整保留地圖及事件',()=>{
  const s=start(rng);
  step(s,{next:true},STEP,undefined,()=>assert.fail('尚未出發'));
  assert.equal(s.destination,undefined);
  leave(s,.93);
  const d=structuredClone(s.destination);
  for(let i=0;i<22;i++) step(s,{next:true},STEP,undefined,rng);
  const loaded=reload(s);
  assert.deepEqual(loaded.destination,d);
  finish(s);finish(loaded);
  assert.deepEqual(loaded,s);
  assert.equal(stopName(s.floor.world),'暮光賣場 · 霓虹廣場');
  s.floor.rooms[2].visited=true;
  s.floor.sites.at(-1).done=true;
  s.floor.loot.pop();
  reload(s);
});
test('同世界連續三區有不同入口，保留家園與職業門檻，換世界從第一區開始',()=>{
  const s=start(rng),positions=new Set();
  s.home.wood=7;
  s.hero.career.stage='loaded';
  for(let region=1;region<=3;region++) {
    const f=s.floor;
    assert.equal(f.world.id,'market');
    assert.equal(f.world.visit,1);
    assert.equal(f.world.region,region);
    positions.add(f.ledges[1].x);
    assert.equal(s.home.wood,7);
    if(region===2) {
      assert.equal(s.hero.career.stage,'job');
      for(const cmd of ['job-0','route-1','start']) assert.ok(newArrival(s,cmd));
      const replacement=prepareRecreation(s,rng);
      assert.deepEqual(replacement.floor.world,f.world);
      reload(replacement);
    }
    leave(s,0);finish(s);
  }
  assert.equal(positions.size,3);
  assert.equal(s.floor.world.id,'warehouse');
  assert.equal(s.floor.world.visit,2);
  assert.equal(s.floor.world.region,1);
  leave(s,0);finish(s);
  assert.equal(s.floor.world.id,'market');
  assert.equal(s.floor.world.visit,3);
  assert.equal(s.floor.world.region,1);
});
test('完全崩塌不會續行，原陣亡世界與電梯新位置分開保存，接替不再穿越',()=>{
  for(const outside of [true,false]) {
    let s=start(rng);
    leave(s,0);finish(s);
    s.floor.started=true;
    s.floor.elapsed=s.floor.limit-STEP/2;
    s.hero.x=outside?450:140;
    step(s,{next:true},STEP,undefined,()=>0);
    assert.equal(s.floor.n,3);
    assert.equal(s.floor.world.id,'warehouse');
    assert.equal(!!s.dead,outside);
    s=reload(s);
    if(outside) {
      assert.equal(s.deathFloor,2);
      assert.equal(stopName(s.deathWorld),'廢棄超市 · 生鮮專區');
      const floor=structuredClone(s.floor);
      successor(s,rng,true);
      assert.equal(s.deathWorld,undefined);
      assert.deepEqual(s.floor,floor);
      reload(s);
    }
  }
});
test('舊版運行中與死亡紀錄按原輪替遷移，保留原檔及未探索樓層的資料',()=>{
  for(const dead of [true,false]) {
    const s=start(rng);
    delete s.floor.world.visit;delete s.floor.world.region;
    if(dead) {
      s.floor.n=4;s.dead='世界完全崩塌';s.deathFloor=3;s.hero.hp=0;
    } else {
      s.travel=.8;s.floor.started=true;s.floor.rich=false;
      s.floor.elapsed=77;s.floor.stay.elapsed=30;
    }
    const raw=JSON.stringify({version:11,state:s});
    const {db,data}=store(raw),file=db(),loaded=file.read();
    assert.deepEqual(loaded.hero,s.hero);
    assert.deepEqual(loaded.floor.rooms,s.floor.rooms);
    assert.deepEqual(loaded.floor.stay,s.floor.stay);
    assert.equal(loaded.floor.elapsed,s.floor.elapsed);
    assert.ok(file.write(loaded));assert.equal(data.get(key+':backup-v11'),raw);
    assert.deepEqual(db().read(),loaded);
    if(dead) assert.equal(loaded.deathWorld.id,'twilight');
    else {finish(loaded);assert.equal(loaded.floor.world.id,'warehouse');}
  }
});
test('目的地策略可取得角色、電梯與前一世界，尚未開放玩家指定穿越',()=>{
  const s=start(rng);
  const plan=planDestination(s,rng,false,ctx=>{
    assert.equal(ctx.previousWorld,s.floor.world);
    assert.equal(ctx.hero,s.hero);
    assert.equal(ctx.elevator,s.elevator);
    return worldById('twilight');
  });
  assert.equal(plan.id,'twilight');assert.equal(plan.region,1);
});
test('運行快照缺失目的地、未知世界、越區或種子異常時不覆寫',()=>{
  for(const mutate of [
    s=>delete s.destination,s=>s.destination.id='?',s=>s.destination.region=3,
    s=>s.destination.visit=99,s=>s.destination.seed=-1,s=>s.destination.seed=4294967296,
    s=>s.floor.world.id='warehouse',s=>s.floor.world.region=0,s=>s.travel=0,
    s=>s.deathWorld={id:'market',visit:1,region:1},
  ]) {
    const s=start(rng);leave(s,0);mutate(s);
    const raw=JSON.stringify({version:12,state:s}),{db,data}=store(raw),file=db();
    assert.equal(file.read(),null);assert.ok(!file.write(start(rng)));
    assert.equal(data.get(key),raw);
  }
});
test('讀回目的地時，世界規則只取自已知設定，連續多次穿越無每日上限',()=>{
  let s=start(rng);
  for(let i=0;i<36;i++) {
    if(!s.elevator.grid.reserve) assert.ok(firstAid(s,'crank',()=>true));
    leave(s,(i%3+.5)/3);
    Object.assign(s.destination,{limit:1,theme:99,stay:0});
    s=reload(s);
    const profile=worldById(s.destination.id);
    finish(s);
    assert.equal(s.floor.n,i+2);
    assert.equal(s.floor.limit,profile.limit);
    assert.equal(s.floor.theme,profile.theme);
    assert.equal(s.floor.stay.required,[11,21,31].includes(i+2)?0:30);
    assert.equal(s.floor.stay.elapsed,0);
  }
});
