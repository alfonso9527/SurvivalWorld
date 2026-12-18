// 執行：node tools/check-v11-migration.js /path/to/v0.10.3
// 只讀舊原始碼，全部快照及備份寫入隔離的記憶體。
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { storage } from '../src/save.js';
import { mapRandom, worldById } from '../src/destinations.js';
import { step, successor } from '../src/game.js';
import { STEP } from '../src/data.js';

const old=process.argv[2];
if(!old) throw Error('請提供未修改的 v0.10.3 目錄');
const load=file=>import(pathToFileURL(resolve(old,'src',file)));
const game=await load('game.js'),data=await load('data.js'),routes=await load('routes.js');
const {storage:legacy}=await load('save.js');
const {arriveForJob}=await load('progression.js');
assert.equal(data.VERSION,'0.10.3');
const rng=mapRandom(4326),key='survivalworld:prototype:v1';
for(let i=0;i<256;i++) {
  const phase=i%8, s=game.start(rng,true);
  s.floor=data.floorState(i%9+1,rng);
  s.home.gear=i;s.home.wood=i%7;s.elevator.door=i%80+19;
  s.elevator.items.push({type:'box',id:'原有家具',x:90,rise:0});
  if(phase>0) routes.newArrival(s,'birth',rng);
  if(phase>1) routes.newArrival(s,'start',rng);
  if(phase>2) {s.hero.career.stage='loaded';arriveForJob(s.hero);}
  if(phase>3) {
    for(const cmd of ['job-'+i%5,'route-'+i%3,'start']) assert.ok(routes.newArrival(s,cmd,rng));
    game.step(s,{door:true},STEP,undefined,rng);
    s.floor.elapsed=42+i%100;s.floor.stay.elapsed=30;
    if(phase===5) {
      s.floor.open=false;s.floor.aperture=0;
      game.step(s,{next:true},STEP,undefined,rng);
      assert.ok(s.travel);
    } else if(phase===6) {
      s.floor.room=1;s.floor.rooms[1].visited=true;
    } else if(phase===7) {
      if(s.floor.limit===null) s.floor=data.floorState(2,rng);
      s.floor.started=true;s.floor.elapsed=s.floor.limit-STEP/2;s.hero.x=500;
      game.step(s,{},STEP,undefined,rng);
      assert.ok(s.dead && s.deathFloor);
    }
  }
  const files=new Map(),get=()=>({getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)});
  const warn=m=>assert.fail('第 '+i+' 份快照：'+m);
  assert.ok(legacy(get,warn).write(s));const raw=files.get(key);
  assert.equal(JSON.parse(raw).version,11);
  const db=storage(get,warn),next=db.read();
  const before=structuredClone(next);
  delete before.floor.world.region;delete before.floor.world.visit;
  delete before.deathWorld;delete before.destination;
  assert.deepEqual(before,s);
  assert.ok(db.write(next));assert.equal(files.get(key+':backup-v11'),raw);
  assert.deepEqual(storage(get,warn).read(),next);
  if(s.travel) {
    assert.equal(worldById(next.destination.id).theme,s.floor.n%3);
    for(let j=0;j<85 && next.travel;j++) step(next,{},STEP,undefined,rng);
    assert.equal(next.floor.n,s.floor.n+1);
  }
  if(s.dead) {
    assert.equal(worldById(next.deathWorld.id).theme,(s.deathFloor-1)%3);
    successor(next,rng,true);
    assert.equal(next.floor.n,s.floor.n);
  }
  assert.ok(db.write(next));assert.deepEqual(storage(get,warn).read(),next);
}
console.log('256 份 v0.10.3 第 11 版快照：原始資料、備份、重讀、運行接續及陣亡接替通過。');
