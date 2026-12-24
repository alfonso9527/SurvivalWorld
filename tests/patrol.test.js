import test from 'node:test';
import assert from 'node:assert/strict';
import { floorState, STEP, GATE } from '../src/data.js';
import { mapRandom, travelWorlds } from '../src/destinations.js';
import { fieldTrial } from '../src/disaster-trial.js';
import { trialStore } from '../src/contract-trial.js';
import { step } from '../src/game.js';
import { storage } from '../src/save.js';
import { makeEnemyMotion } from '../src/enemy-motion.js';

function run(s,n=1,input={}) {
  for(let i=0;i<n;i++) step(s,i?{}:input,STEP,()=>{},()=>.53);
}
function reload(s) {
  const db=trialStore(),open=()=>storage(()=>db,assert.fail);
  assert.ok(open().write(s));
  const copy=open().read();
  assert.deepEqual(copy,s);
  return copy;
}

test('八世界各區混編、巡邏分段不穿柱，既有物資與亂數順序不變',()=>{
  for(const {id} of travelWorlds) for(let region=1;region<=3;region++) for(let seed=0;seed<10;seed++) {
    const a=mapRandom(seed*4751),b=mapRandom(seed*4751),destination={id,region,visit:1};
    const f=floorState(2,a,{destination}),old=floorState(2,b,{destination,legacyPacks:true});
    assert.equal(a(),b());
    assert.deepEqual(f.loot,old.loot);
    assert.deepEqual(f.sites,old.sites);
    assert.equal(f.enemies.length,48);
    assert.equal(f.enemies.at(-1).kind,'king');
    for(const z of f.zones) assert.equal(f.enemies.filter(m=>m.x>=z.left && m.x<z.right).length,5);
    for(const room of [f,...f.rooms]) {
      if(room!==f) assert.equal(room.enemies.length,room.right-room.left===640?2:4);
      let end=room===f?GATE:room.left;
      for(const m of [...room.enemies].sort((a,b)=>a.x-b.x)) {
        if(m.kind==='king') {assert.equal(m.patrol,undefined);end=m.x;continue;}
        const {left,right}=m.patrol;
        assert.ok(left>end && left<m.x && right>m.x && right<(room.right??f.end));
        if(room!==f) assert.ok(right<=room.center-202 || left>=room.center+202);
        for(const b of room.blocks) assert.ok(right<=b.x-b.w/2-9 || left>=b.x+b.w/2+9);
        end=right;
      }
    }
  }
});

test('整備時遠近怪物來回走動並踏步，守衛留守，電梯與兩個計時器不受影響',()=>{
  const s=fieldTrial('outbreak'),f=s.floor,motion=makeEnemyMotion(),boss=f.enemies.at(-1);
  const before=structuredClone(boss),hp=s.hero.hp,turns=new Set(),walk=new Set();
  motion.sync(s);
  for(let i=0;i<720;i++) {
    run(s);motion.advance(s);
    for(const m of f.enemies) if(m!==boss) {
      assert.ok(!m.alert && m.x>=m.patrol.left && m.x<=m.patrol.right);
      if(m.x===m.patrol.left || m.x===m.patrol.right) turns.add(m);
      if(motion.frame(m)>=0) walk.add(m);
    }
  }
  assert.equal(walk.size,47);assert.equal(turns.size,47);
  assert.deepEqual(boss,before);
  assert.equal(s.hero.hp,hp);assert.equal(s.elevator.door,100);
  assert.equal(f.started,false);assert.equal(f.elapsed,0);assert.equal(f.stay.elapsed,0);
});

test('近距離追擊、冰凍停步、拉開後折返，路障阻隔警戒',()=>{
  const s=fieldTrial('outbreak'),f=s.floor,m=f.enemies[0];
  f.enemies=[m];
  run(s,24,{door:true});s.hero.x=m.x-120;
  run(s,45);assert.ok(m.alert && m.x<m.patrol.left);
  const x=m.x;m.ice=.3;run(s,15);assert.equal(m.x,x);
  s.hero.x=980;run(s,12);
  assert.ok(!m.alert && m.x>x && m.x<m.patrol.left);
  run(s,120);assert.ok(m.x>=m.patrol.left && m.x<=m.patrol.right);
  const b=f.blocks[0];
  m.x=b.x-34;s.hero.x=b.x+34;
  run(s);assert.ok(!m.alert && m.vx<0);
  b.hp=0;run(s);assert.ok(m.alert && m.vx>0);
});

test('側室獨立巡邏，清怪及讀檔不重生，接續原朝向與步伐',()=>{
  const s=fieldTrial('outbreak'),f=s.floor,r=f.rooms[0];
  run(s,22,{door:true});s.hero.x=r.center;run(s,1,{door:true});
  assert.equal(f.room,0);
  const street=structuredClone(f.enemies);
  r.enemies.pop();
  const before=r.enemies.map(m=>m.x);run(s,20);
  assert.ok(r.enemies.every((m,i)=>m.x!==before[i]));
  assert.deepEqual(f.enemies,street);
  const copy=reload(s);
  run(s,60);run(copy,60);assert.deepEqual(s,copy);
  run(s,1,{door:true});assert.equal(f.room,-1);
  run(s,1,{door:true});assert.equal(f.room,0);
  assert.equal(r.enemies.length,3);
});

test('舊行程不補怪，新行程讀檔後按相同布局抵達，拒絕錯誤路線與未知版本',()=>{
  const s=fieldTrial('outbreak'),f=s.floor;
  Object.assign(f,{started:true,elapsed:31});f.stay.elapsed=30;
  run(s,1,{next:true});assert.equal(s.destination.packVersion,1);
  // 此處比較的是分階生成以前的新舊巡邏版，兩份在途存檔都沒有世界票。
  delete s.destination.ticket;
  const current=reload(s),old=structuredClone(s);
  delete old.destination.packVersion;
  const legacy=reload(old);
  const invalid=structuredClone(s);invalid.destination.packVersion=9;
  const reject=o=>assert.equal(storage(()=>trialStore(),()=>{}).write(o),false);
  reject(invalid);
  run(s,80);run(current,80);run(legacy,80);
  assert.deepEqual(current,s);
  assert.equal(s.floor.enemies.length,48);assert.equal(legacy.floor.enemies.length,21);
  assert.deepEqual(s.floor.loot,legacy.floor.loot);
  s.floor.enemies[0].patrol={left:450,right:410};
  reject(s);
});

test('一般怪遇關門折返，巨猿仍能破門，入侵者跨樓後不走回舊路段',()=>{
  const s=fieldTrial('outbreak'),f=s.floor;
  const cub=f.enemies[0],ape=f.enemies.find(m=>m.kind==='ape');
  f.enemies=[cub,ape];
  Object.assign(f,{started:true,elapsed:31});f.stay.elapsed=30;
  cub.x=GATE+48;ape.x=GATE+15;
  run(s,40);
  assert.ok(!cub.alert && cub.vx>0);
  assert.ok(ape.alert && s.elevator.door<100);
  cub.x=GATE-25;cub.alert=true;
  run(s,80,{next:true});
  assert.equal(s.floor.n,3);
  assert.ok(s.floor.enemies.includes(cub) && cub.alert);
  assert.equal(cub.patrol,undefined);
});
