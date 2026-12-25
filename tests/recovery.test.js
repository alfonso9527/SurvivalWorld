import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step, successor } from '../src/game.js';
import { STEP, monster } from '../src/data.js';
import { storage } from '../src/save.js';
import { prepareRecreation, newArrival } from '../src/routes.js';
import { craft, salvage, pack, unpack } from '../src/workshop.js';
import { arrange, fieldCargo, putAway } from '../src/building.js';
import { fixtureJob, jobScreen } from './role-fixture.js';

const rng=()=>.51;
function run(s,input={},frames=1) {
  for(let i=0;i<frames;i++) step(s,input,STEP,()=>{},rng);
}
function reload(s) {
  let raw=null;
  const store=storage(()=>({getItem:()=>raw,setItem:(_,v)=>{raw=v;}}),assert.fail);
  assert.ok(store.write(s));
  return store.read();
}
function mechanic() {
  const s=jobScreen(start(rng));
  assert.equal(s.hero.talent.grades[7],1);
  assert.ok(fixtureJob(s,4));
  for(const cmd of ['route-2','start']) assert.ok(newArrival(s,cmd));
  assert.equal(s.hero.career.job,4);
  return s;
}
test('家產放到門外再拾回，手持回艙時陣亡或換人仍只保留一件，且不算交貨',()=>{
  for(const death of [true,false]) {
    let s=start(rng);
    s.elevator.items=[{type:'box',id:'原始箱',x:140,rise:0}];
    run(s,{moveItem:true});run(s,{door:true});run(s,{axis:1},79);
    run(s,{moveItem:true});run(s,{moveItem:true});run(s,{axis:-1},84);
    s=reload(s);
    assert.ok(s.hero.x<199 && s.hero.carry.fromHome);
    assert.ok(!fieldCargo(s.hero.carry));
    assert.equal(s.hero.career.stage,'haul');
    if(death) {
      s.floor.enemies.push(monster(s.hero.x));
      run(s,{},1000);assert.ok(s.dead);s=reload(s);successor(s,rng,true);
    } else s=prepareRecreation(s,rng);
    s=reload(s);
    assert.equal(s.hero.carry,null);
    assert.equal(s.home.packed.length,1);
    assert.equal([...s.elevator.items,...s.home.packed,...s.floor.objects].filter(o=>o.id==='原始箱').length,1);
    assert.equal(s.home.packed[0].id,'原始箱');
  }
});
test('拾荒加機巧師拆解工坊製品不增殖，野外家具保留原加成',()=>{
  const s=mechanic();
  s.home.wood=4;
  for(let n=0;n<3;n++) {
    assert.ok(craft(s,'box'));assert.ok(salvage(s));
  }
  assert.equal(s.home.wood,1);assert.equal(s.home.gear,0);
  assert.ok(!craft(s,'box'));
  s.hero.carry=s.floor.objects.shift();
  assert.ok(pack(s));assert.ok(unpack(s,0));assert.ok(salvage(s));
  assert.equal(s.home.wood,4);assert.equal(s.home.gear,1);
});
test('工坊品經過安置、編輯、收納、門外落地與讀檔後，仍不疊加回收獎勵',()=>{
  let s=mechanic();s.home.wood=2;
  assert.ok(craft(s,'box'));assert.ok(arrange(s,'hand',0,140,0));
  assert.ok(putAway(s,0));assert.ok(arrange(s,'packed',0,140,0));
  run(s,{moveItem:true});run(s,{door:true});run(s,{axis:1},52);
  run(s,{moveItem:true});run(s,{moveItem:true});
  s=reload(s);
  assert.equal(s.hero.carry.id,'工坊-1');
  const before=[s.hero.wood,s.hero.gear];
  assert.ok(salvage(s));
  assert.deepEqual([s.hero.wood,s.hero.gear],[before[0]+1,before[1]]);
});
