import test from 'node:test';
import assert from 'node:assert/strict';
import { bazaarTrial,returnTrial } from '../src/haven-trial.js';
import { havenAction,havenQuote } from '../src/haven.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { revisitFloor,step,successor } from '../src/game.js';
import { availableStops,canRevisit,nextFloorNumber } from '../src/floor-log.js';
import { planDestination } from '../src/destinations.js';
import { floorState,STEP,monster } from '../src/data.js';
import { guildDesk } from '../src/guild-data.js';
import { archiveScene,restoreScene } from '../src/stop-storage.js';
import { floorCourses } from '../src/course-data.js';

const ok=()=>true;
function reload(s) {
  const store=trialStore(),db=()=>storage(()=>store,assert.fail);
  assert.ok(db().write(s));
  const read=db().read();
  assert.deepEqual(read,s);
  return read;
}
function arrive(s) {
  assert.ok(s.travel);
  for(let i=0;i<90 && s.travel;i++) step(s,{},STEP);
  assert.equal(s.travel,0);
}
function back(s,n) {
  assert.ok(revisitFloor(s,n,ok));
  arrive(s);
  assert.equal(s.floor.n,n);
}
test('11、21、31、101 層都能整批購卡，按總價扣款，正式角色保有張數',()=>{
  for(const n of [11,21,31,101]) {
    const s=bazaarTrial('assassin');
    s.floor.n=n;s.home.elevatorCoins=1188;
    assert.equal(havenQuote(s,'raidCard',10).price,1000);
    let times=0;
    assert.ok(havenAction(s,'raidCard',()=>++times===1,10));
    assert.equal(times,1);assert.equal(s.home.elevatorCoins,188);
    assert.equal(reload(s).hero.raidCards,10);
  }
});
test('數量或餘額不合法、寫入失敗時，整筆購卡不扣幣、不增卡',()=>{
  const s=bazaarTrial('archer'),before=structuredClone(s);
  for(const n of [0,-1,1.1,'1',null,Infinity,NaN,3,Number.MAX_SAFE_INTEGER]) {
    assert.equal(havenAction(s,'raidCard',assert.fail,n),'');
  }
  assert.equal(havenAction(s,'raidCard',()=>false,2),'');
  assert.deepEqual(s,before);
  s.hero.raidCards=Number.MAX_SAFE_INTEGER-1;
  assert.equal(havenAction(s,'raidCard',assert.fail,2),'');
  assert.ok(havenAction(s,'raidCard',ok));
});
test('回訪保留家具、戰鬥、搜索和已領取成果。離開後不重生，運行中可讀檔',()=>{
  let s=returnTrial();
  back(s,19);
  const f=s.floor;
  f.objects.pop();f.objects[0].searched=true;f.loot.shift();
  f.enemies.shift();f.blocks[0].hp=1;f.mission.claimed=true;
  f.rooms[0].visited=true;f.rooms[0].loot.length=0;
  const before=structuredClone(f);
  s.hero.raidCards=4;s.home.wood+=37;
  assert.ok(revisitFloor(s,11,ok));
  s=reload(s);arrive(s);
  assert.equal(s.elevator.grid.reserve,4);
  assert.ok(revisitFloor(s,19,ok));s=reload(s);arrive(s);
  assert.deepEqual(s.floor,before);
  assert.equal(s.hero.raidCards,4);
  assert.equal(s.elevator.grid.reserve,3);
  assert.deepEqual(availableStops(s).map(o=>o.n),[21,20,11]);
  reload(s);
});
test('回訪套用一般換樓限制。拒絕同層、未抵達、未記錄、無電與未關門等情況',()=>{
  for(const adjust of [s=>s.floor.open=true,s=>s.floor.aperture=.1,s=>s.floor.started=false,
    s=>s.floor.stay.required=30,s=>s.hero.x=455,s=>s.hero.carry={type:'box'},
    s=>s.elevator.grid.reserve=0,s=>s.duel={},s=>s.dead=true]) {
    const s=returnTrial();adjust(s);
    assert.equal(revisitFloor(s,19,assert.fail),false);
  }
  const s=returnTrial(),before=structuredClone(s);
  for(const n of [21,22,7,0,19.1,'19']) assert.equal(revisitFloor(s,n,assert.fail),false);
  assert.equal(revisitFloor(s,19,()=>false),false);
  assert.deepEqual(s,before);
});
test('離場後限時世界繼續倒數，完全崩塌即移除。安全層和永不崩塌的世界仍能回去',()=>{
  const s=returnTrial(),f=s.itinerary.stops.find(o=>o.n===20);
  f.elapsed=f.limit-1;
  step(s,{},.5);
  assert.equal(f.elapsed,f.limit-.5);assert.equal(canRevisit(s,20),true);
  step(s,{},.5);
  assert.equal(revisitFloor(s,20,assert.fail),false);
  assert.deepEqual(availableStops(reload(s)).map(o=>o.n),[19,11]);
});
test('從舊樓層按 R 依最高進度安排下一層，不跳過固定安全層，不復原登記獎勵',()=>{
  let s=returnTrial();
  s.floor=floorState(30,()=>.2);s.floor.started=true;s.floor.elapsed=50;s.floor.stay.elapsed=30;
  s.itinerary.top=30;
  back(s,11);
  s.hero.guild={level:1};s.hero.x=guildDesk;
  assert.ok(havenAction(s,'register',ok));
  delete s.hero.guild;s.hero.x=140;
  back(s,19);back(s,11);
  assert.equal(s.floor.registered,true);
  assert.equal(nextFloorNumber(s),31);
  step(s,{next:true},STEP);
  assert.equal(s.destination.id,'haven');s=reload(s);
  arrive(s);assert.equal(s.floor.n,31);assert.equal(s.floor.world.id,'haven');
  assert.equal(nextFloorNumber(reload(s)),32);
});
test('舊存檔可回訪先前的固定商街，不額外發登記獎勵、不補造一般樓層',()=>{
  const s=bazaarTrial('summoner');
  s.floor.n=31;s.floor.open=false;s.floor.aperture=0;s.hero.x=140;
  assert.deepEqual(availableStops(s).map(o=>o.n),[21,11]);
  back(s,11);assert.equal(s.floor.registered,true);
  back(s,21);assert.equal(nextFloorNumber(s),32);
  back(s,31);assert.equal(s.floor.registered,undefined);
  assert.ok(!canRevisit(s,12));reload(s);
});
test('回訪不重複發放家園生產、不扣導航電力、不重複帶走闖入的敵人',()=>{
  const s=returnTrial();
  s.elevator.radar=2;s.elevator.power=3;s.home.residents=1;
  s.home.projects=['outbreak'];const {gear}=s.home,{kits}=s.hero;
  back(s,19);
  s.floor.enemies.push(monster(120));
  back(s,11);back(s,19);
  assert.equal(s.floor.enemies.some(m=>m.x===120),false);
  assert.equal(s.home.gear,gear);assert.equal(s.hero.kits,kits);assert.equal(s.elevator.power,3);
  reload(s);
});
test('回訪中遇到崩塌，角色在外永久死亡，接替者留在最高進度下一層',()=>{
  const s=returnTrial();back(s,20);
  s.floor.elapsed=s.floor.limit-.001;s.hero.x=335;
  step(s,{},STEP);
  assert.ok(s.dead);assert.equal(s.deathFloor,20);assert.equal(s.floor.n,22);
  const r=reload(s);successor(r,()=>.31,true);
  assert.ok(!canRevisit(r,20));assert.ok(canRevisit(r,21));reload(r);
});
test('拒絕重複樓層、偽造回訪及損壞的舊地圖，主存檔不被覆寫',()=>{
  for(const mutate of [s=>s.itinerary.stops.push(s.itinerary.stops[0]),s=>s.itinerary.top=19,
    s=>s.itinerary.stops[1].rooms[0].loot=[{type:'?',x:1,y:2}],s=>s.destination.returnFloor=10,
    s=>s.itinerary.stops[2].elapsed=s.itinerary.stops[2].limit]) {
    const s=returnTrial(),store=trialStore(),db=storage(()=>store,()=>{});
    assert.ok(revisitFloor(s,19,db.write));
    const before=structuredClone(s);
    mutate(s);assert.equal(db.write(s),false);
    assert.deepEqual(storage(()=>store,assert.fail).read(),before);
  }
});
test('教學說明回訪與跨安全層購卡，回訪後新航程仍可指定世界',()=>{
  const lesson=id=>floorCourses.flatMap(t=>t.steps).find(t=>t.id===id).text;
  assert.match(lesson('navigation'),/回訪樓層.*最高層/);
  assert.match(lesson('street'),/每座安全層.*一次買多張/);
  const s=returnTrial();back(s,11);
  Object.assign(s.elevator,{radar:2,power:2,logbook:['warehouse'],target:'warehouse'});
  assert.equal(planDestination(s,()=>.45).id,'warehouse');
});

test('永久場景壓縮後逐項還原。重讀遇到毀損資料或樓號不同時拒絕存檔',()=>{
  const s=returnTrial(),f=s.itinerary.stops[1];
  f.objects[1].id='搬運🚪箱，舊街道\ue000'.repeat(5);
  const a=archiveScene(f);assert.ok(a.packed.length<JSON.stringify(f).length);
  assert.deepEqual(restoreScene(a),f);
  s.itinerary.stops[1]=a;reload(s);
  const db=storage(()=>trialStore(),()=>{});
  a.n=18;assert.equal(db.write(s),false);a.n=19;
  a.packed=a.packed.slice(0,-3);
  assert.equal(storage(()=>trialStore(),()=>{}).write(s),false);
});
test('倒數中的場景保留剩餘時間，不在回訪時連續補發離場事件',()=>{
  const s=returnTrial(),f=s.itinerary.stops[2];
  f.events=[0,0,0];f.elapsed=90;
  step(s,{},STEP);
  back(s,20);
  assert.equal(s.floor.ev,2);
  assert.equal(s.floor.elapsed,90+STEP);
  const loot=s.floor.loot.length;
  step(s,{},STEP);
  assert.equal(s.floor.loot.length,loot);reload(s);
});
test('原角色在安全層死亡，接替者的行程保留舊商街，首趟期間不能回訪',()=>{
  const s=returnTrial();
  s.dead='中毒';s.hero.hp=0;s.floor.registered=true;
  successor(s,()=>.23,true);
  assert.equal(s.floor.n,22);
  assert.ok(canRevisit(s,21));
  assert.equal(revisitFloor(s,21,assert.fail),false);
  reload(s);
});
