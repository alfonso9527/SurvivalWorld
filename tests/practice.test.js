import { isSupplyCase } from '../src/supplies.js';
import { coinBalance } from '../src/coins.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step, successor } from '../src/game.js';
import { floorState, STEP } from '../src/data.js';
import { openingGuide } from '../src/guide.js';
import { newArrival, prepareRecreation } from '../src/routes.js';
import { practiceTarget, resumePractice } from '../src/practice.js';
import { storage } from '../src/save.js';
import { pack } from '../src/workshop.js';
import { employed } from './role-fixture.js';

const rng=()=>.51;
function run(s,keys={},frames=1) {
  for(let n=0;n<frames;n++) step(s,keys,STEP,()=>{},rng);
}
function reload(s) {
  let raw=null;
  const db=()=>storage(()=>({getItem:()=>raw,setItem:(_,v)=>{raw=v;}}),assert.fail);
  assert.ok(db().write(s));
  const next=db().read();
  resumePractice(next);
  return next;
}
function quiet(s) {
  assert.equal(s.floor.enemies.length,0);
  assert.ok(s.floor.rooms.every(r=>r.enemies.length===0));
}
function opening() {
  const s=start(rng,true);
  quiet(s);
  for(const cmd of ['birth','start']) assert.ok(newArrival(s,cmd,rng));
  run(s,{door:true});run(s,{},24);
  return s;
}
test('首次開門後等到獸群事件仍無怪，主街與支線保留原地圖與物資',()=>{
  const s=opening(),f=s.floor;
  const normal=floorState(1,rng);
  for(const k of ['zones','blocks','ledges']) assert.deepEqual(f[k],normal[k]);
  assert.deepEqual(f.objects,normal.objects.filter(o=>!isSupplyCase(o)));
  assert.ok(!f.rooms.some(r=>r.objects.some(isSupplyCase)));
  f.events=[1,1,1];
  for(const t of [45,90,135]) {
    f.elapsed=t;run(s);quiet(s);quiet(reload(s));
    assert.equal(s.hero.hp,s.hero.max);
  }
  assert.equal(f.ev,3);
  assert.equal(s.elevator.door,100);
});
test('放下和收納均只生成一隻練習怪，不反擊、不重生、不提供戰利品，換樓後恢復正常敵人',()=>{
  for(const viaPack of [true,false]) {
    let s=opening();
    s.hero.carry=s.floor.objects.shift();quiet(s);
    if(viaPack) {
      s.elevator.tier=3;
      s.hero.x=-350;
      assert.ok(pack(s));
    } else run(s,{moveItem:true});
    assert.equal(s.floor.enemies.length,1);
    assert.equal(openingGuide(s).control,'attack');
    s.floor.events=[1];s.floor.elapsed=45;
    run(s,{door:true,next:true},420);
    assert.ok(s.floor.open && s.travel===0);
    assert.equal(s.hero.hp,s.hero.max);
    assert.equal(s.floor.enemies.length,1);
    const enemy=practiceTarget(s.floor);
    run(s,{attack:true});
    assert.ok(enemy.hp>0 && enemy.hp<enemy.max);
    s=reload(s);
    assert.deepEqual(practiceTarget(s.floor),enemy);
    const before=structuredClone(s.floor.loot);
    run(s,{attack:true},100);quiet(s);
    assert.deepEqual(s.floor.loot,before);
    assert.equal(s.hero.kills,0);
    assert.equal(coinBalance(s.home),0);
    s=reload(s);quiet(s);
    assert.equal(openingGuide(s).control,'door');
    run(s,{door:true});run(s,{},20);run(s,{next:true});assert.ok(s.travel>0);
    run(s,{},80);
    assert.equal(s.hero.career.stage,'job');
    assert.ok(s.floor.enemies.some(m=>m.kind==='king'));
    assert.ok(s.floor.rooms.every(r=>r.enemies.length>0));
    assert.ok(!practiceTarget(s.floor));
  }
});
test('重新創角與舊檔未交貨時轉為安全教學，保留原敵人資料與時間，已就職角色不變',()=>{
  const s=employed(start(rng));
  s.floor=floorState(1,rng);
  run(s,{door:true});run(s,{},28);
  const before=structuredClone(s);
  assert.deepEqual(reload(s),before);
  const next=prepareRecreation(s,rng);
  quiet(next);assert.deepEqual(s,before);
  const old=start(rng);old.floor=structuredClone(before.floor);
  for(const adapted of [reload(old),reload(next)]) {
    quiet(adapted);
    assert.deepEqual(adapted.floor.resting,before.floor.enemies);
    assert.deepEqual(adapted.floor.rooms[0].resting,before.floor.rooms[0].enemies);
    assert.deepEqual(adapted.floor.stay,before.floor.stay);
    assert.equal(adapted.floor.elapsed,before.floor.elapsed);
  }
});
test('攻擊教學不攔截崩塌撤離，未交貨撤離及陣亡接替仍從無怪搬運開始',()=>{
  for(const mode of ['交貨','撤離','陣亡']) {
    const s=opening();
    if(mode==='交貨') {
      s.hero.carry=s.floor.objects.shift();
      assert.ok(pack(s));assert.ok(practiceTarget(s.floor));
    } else if(mode==='陣亡') s.hero.x=420;
    s.floor.elapsed=s.floor.limit-STEP/2;
    run(s);
    assert.equal(s.floor.n,2);
    assert.ok(!s.floor.enemies.some(m=>m.practice));
    if(mode==='陣亡') {assert.ok(s.dead);successor(s,rng,true);}
    if(mode!=='交貨') quiet(s);
    else assert.equal(s.hero.career.stage,'job');
  }
});
