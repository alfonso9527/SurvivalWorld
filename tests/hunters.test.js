import test from 'node:test';
import assert from 'node:assert/strict';
import { floorState, STEP, GATE } from '../src/data.js';
import { worldProfiles } from '../src/destinations.js';
import { hunters, hunterType } from '../src/enemy-types.js';
import { hunterTrial, resetHunterTrial } from '../src/hunter-trial.js';
import { trialStore } from '../src/contract-trial.js';
import { step } from '../src/game.js';
import { storage } from '../src/save.js';

const random=()=>.31;
function advance(s,n=1,input={}) {
  for(let i=0;i<n;i++) step(s,i?{}:input,STEP,()=>{},random);
}
function fight(kind,x=450,dist={boar:110,toad:150,mantis:65,bat:112,mole:100}[kind]) {
  const s=hunterTrial(kind),m=s.floor.enemies[0],p=s.hero;
  Object.assign(s.floor,{started:true,open:true,aperture:1});
  p.x=x;m.x=x+dist;
  return {s,m,p,hp:p.hp};
}
function reload(s) {
  const db=trialStore(),open=()=>storage(()=>db,assert.fail);
  assert.ok(open().write(s));
  const copy=open().read();
  assert.deepEqual(copy,s);
  return copy;
}

test('首趟不出怪，三種世界各區增加巡邏怪群並保留入口與守衛，街道和側室混編',()=>{
  const all=f=>[...f.enemies,...f.rooms.flatMap(r=>r.enemies)];
  assert.equal(all(floorState(1,random,{tutorial:true})).length,0);
  for(const {id} of worldProfiles) {
    const first=new Set();
    for(let region=1;region<=3;region++) {
      const f=floorState(2,random,{destination:{id,region,visit:1}});
      assert.equal(f.enemies.length,48);
      assert.equal(all(f).length,84);
      assert.equal(hunterType(f.enemies[0]),null);
      assert.equal(f.enemies.at(-1).kind,'king');
      assert.equal(f.enemies.filter(hunterType).length,18);
      assert.equal(f.rooms.flatMap(r=>r.enemies).filter(hunterType).length,8);
      assert.deepEqual(new Set(all(f).filter(hunterType).map(m=>m.kind)),new Set(Object.keys(hunters)));
      first.add(f.enemies[1].kind);
    }
    assert.equal(first.size,3);
  }
});

for(const [kind,type] of Object.entries(hunters)) {
  test(type.name+'蓄力時冰凍與讀檔保留進度，單次命中',()=>{
    const {s,m,hp}=fight(kind);
    advance(s);
    assert.equal(m.wind,type.wind);
    m.ice=.5;
    advance(s,10);
    assert.equal(m.wind,type.wind);
    const copy=reload(s);
    advance(copy,100);advance(s,100);
    assert.deepEqual(copy,s);
    assert.equal(s.hero.hp,hp-type.damage);
    assert.ok(m.rest>0);
  });
  test(type.name+'蓄力後關門不穿門傷人',()=>{
    const {s,m,hp}=fight(kind,190);
    advance(s);
    assert.equal(m.wind,type.wind);
    s.floor.open=false;
    advance(s,85);
    assert.equal(s.hero.hp,hp);
    assert.ok(m.x>GATE);
  });
  test(type.name+'擊倒一次只計一次',()=>{
    const {s,m,p}=fight(kind,450,30);
    m.hp=1;
    advance(s,40,{attack:true,attackStart:true});
    assert.equal(p.kills,1);
    assert.equal(s.floor.enemies.length,0);
  });
}
test('戰豬衝鋒中讀檔可接續，跳過後不回頭命中',()=>{
  const {s,m,hp}=fight('boar');
  advance(s,35);advance(s,13,{jump:true});
  assert.ok(m.dash>0 && m.x<560);
  const copy=reload(s);
  advance(copy,45);
  assert.ok(copy.floor.enemies[0].x<copy.hero.x);
  assert.equal(copy.hero.hp,hp);
});
test('毒液鎖定舊位置，鐮擊只打前方',()=>{
  for(const kind of ['toad','mantis']) {
    const {s,p,m,hp}=fight(kind);
    advance(s);
    assert.equal(m.aimX,p.x);
    p.x=kind==='toad'?p.x+60:m.x+20;
    advance(s,75);
    assert.equal(p.hp,hp);
  }
});
test('練習場死亡重試不保留上次戰況，未知種類回到戰豬',()=>{
  const {s,p}=fight('mantis');
  p.hp=1;advance(s,40);
  assert.ok(s.dead);
  resetHunterTrial(s,'toad');
  assert.deepEqual(s,hunterTrial('toad'));
  assert.deepEqual(hunterTrial('constructor'),hunterTrial('boar'));
});
test('損壞的怪物狀態不得覆蓋合法進度',()=>{
  const {s,m}=fight('toad');
  const db=trialStore(),save=storage(()=>db,()=>{});
  assert.ok(save.write(s));
  const original=m.aimX;
  delete m.aimX;
  assert.equal(save.write(s),false);
  assert.equal(storage(()=>db,assert.fail).read().floor.enemies[0].aimX,original);
});
test('赤鐵戰豬衝鋒遇到路障停止，護盾有效時毒液不扣血',()=>{
  const {s,m,hp}=fight('boar');
  advance(s,48);
  s.floor.blocks.push({x:500,w:32,h:150,hp:4,max:4});
  advance(s,24);
  assert.ok(m.x>=525 && !m.dash);
  assert.equal(s.hero.hp,hp);
  const other=fight('toad');
  other.p.career.ward=2;
  advance(other.s,75);
  assert.equal(other.p.hp,other.hp);
});
