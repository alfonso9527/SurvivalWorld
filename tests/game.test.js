import test from 'node:test';
import { employed } from './role-fixture.js';
import assert from 'node:assert/strict';
import { BASE, GATE, STEP, floorState, monster } from '../src/data.js';
import { start, step, successor, reinforce, placement, healing, edge } from '../src/game.js';
import { storage } from '../src/save.js';
import { inside } from '../src/physics.js';

const rng=()=>.3;
function fresh() { return start(rng); }
function run(s,i={},frames=1) {
  for(let n=0;n<frames;n++) step(s,i,STEP,()=>{},rng);
}
function open(s) { run(s,{door:true});run(s,{},20); }
function move(s,axis,goal) {
  for(let i=0;i<900 && (goal-s.hero.x)*axis>0 && !s.dead;i++) run(s,{axis});
  run(s,{},10);
  assert.ok(Math.abs(s.hero.x-goal)<18,'未抵達 '+goal+'，實際 '+s.hero.x);
}
test('關門與開門動畫期間都不能穿越，初始時間不流逝',()=>{
  const s=fresh();
  run(s,{axis:1},150);
  assert.equal(s.hero.x,GATE-12);assert.equal(s.floor.elapsed,0);
  run(s,{door:true});run(s,{axis:1},10);assert.equal(s.hero.x,GATE-12);
  run(s,{axis:1},12);assert.ok(s.hero.x>GATE);
});
test('跳上木箱，再向下穿過平台，角色落回地面',()=>{
  const s=fresh();open(s);s.floor.enemies=[];
  move(s,1,349);run(s,{jump:true});run(s,{},59);
  assert.equal(s.hero.y,BASE-34);run(s,{down:true},30);
  assert.equal(s.hero.y,BASE);assert.ok(s.hero.grounded);
});
test('實走超市、擊倒怪物、搬回冰箱、入庫與換樓',()=>{
  const s=fresh();s.floor=floorState(1,rng);open(s);
  move(s,1,338);run(s,{attack:true},110);
  assert.equal(s.hero.kills,1);assert.equal(s.floor.enemies.filter(m=>m.x<1610).length,7);
  move(s,1,542);assert.equal(s.hero.gear,1);assert.equal(s.hero.food,1);
  run(s,{moveItem:true});assert.equal(s.hero.carry.type,'fridge');
  move(s,-1,128);run(s,{moveItem:true});
  assert.equal(s.elevator.items[0].type,'fridge');assert.equal(healing(s),50);
  assert.equal(s.home.food,1);assert.equal(s.hero.food,0);assert.equal(s.home.gear,1);
  run(s,{next:true});assert.equal(s.travel,0);
  run(s,{door:true});run(s,{},20);s.floor.stay.elapsed=s.floor.stay.required;run(s,{next:true});run(s,{},85);
  assert.equal(s.floor.n,2);assert.equal(s.home.gear,1);assert.equal(s.elevator.items.length,1);
  assert.equal(s.hero.career.stage,'job');employed(s);
  s.hero.hp=5;run(s,{eat:true});assert.equal(s.hero.hp,55);assert.equal(s.home.food,0);
});
test('路障阻止前進，拆除一次後可過並掉落一份零件',()=>{
  const s=fresh();s.floor.enemies=[];open(s);
  run(s,{axis:1},260);assert.equal(s.hero.x,679);
  const before=s.hero.gear;
  run(s,{attack:true},104);assert.equal(s.floor.blocks[0].hp,0);
  run(s,{axis:1},35);assert.ok(s.hero.x>704);assert.equal(s.hero.gear,before+1);
});
test('卡在門縫內不能關門，也不能在外面呼叫下一層',()=>{
  const s=fresh();open(s);
  s.hero.x=GATE;run(s,{door:true});assert.equal(s.floor.open,true);
  s.hero.x=400;run(s,{next:true});assert.equal(s.travel,0);
  s.hero.x=145;s.floor.enemies=[monster(GATE)];run(s,{door:true});assert.equal(s.floor.open,true);
});
test('怪物不穿過關上的門或隔門攻擊，巨獸可以破門',()=>{
  const s=fresh();open(s);s.floor.enemies=[monster(274)];
  run(s,{door:true});run(s,{},400);
  assert.equal(s.floor.enemies[0].x,GATE+12);assert.equal(s.hero.hp,s.hero.max);assert.equal(s.elevator.door,100);
  s.floor.enemies=[monster(250,true)];run(s,{},402);
  assert.equal(s.elevator.door,0);assert.ok(s.floor.open);assert.ok(inside(s.floor.enemies[0]));
  s.floor.enemies=[];run(s,{},200);run(s,{door:true});
  assert.equal(s.elevator.door,100);assert.equal(s.floor.open,false);
});
test('怪物衝入電梯後隨玩家換樓',()=>{
  const s=employed(fresh());open(s);s.floor.enemies=[monster(253)];
  run(s,{},70);assert.ok(inside(s.floor.enemies[0]));
  run(s,{door:true});run(s,{},20);s.floor.stay.elapsed=s.floor.stay.required;run(s,{next:true});run(s,{},85);
  assert.equal(s.floor.n,2);assert.equal(s.floor.enemies.filter(inside).length,1);
});
test('放置不能重疊或堵住門，搬運時不能攻擊與換樓',()=>{
  const s=fresh();s.elevator.items=[{type:'box',x:140,id:'a'},{type:'shelf',x:66,id:'b'}];
  run(s,{moveItem:true});run(s,{attack:true,next:true});assert.equal(s.hero.swing,0);assert.equal(s.travel,0);
  s.hero.x=66;assert.equal(placement(s),null);
  run(s,{moveItem:true});assert.ok(s.hero.carry);
  s.hero.x=198;const o=placement(s);assert.ok(o.x+18<GATE-12);
});
test('樓層從右邊崩塌，死亡只結算一次，不能復活或重抽',()=>{
  const s=fresh();open(s);
  s.hero.x=900;s.hero.gear=8;s.home.gear=4;s.home.food=1;
  s.elevator.items=[{type:'fridge',x:100,id:'old'}];s.floor.elapsed=s.floor.limit-12;
  assert.ok(edge(s.floor)<900);run(s,{},5);assert.ok(s.dead);
  assert.equal(s.hero.gear,0);assert.equal(s.home.gear,4);
  const snapshot=JSON.stringify(s);run(s,{next:true},300);assert.equal(JSON.stringify(s),snapshot);
  const rolls=[...Array(7).fill(0),.48,0,0,0,0,0];
  successor(s,()=>rolls.shift()??.3);successor(s,()=>.1);
  assert.equal(s.hero.id,2);assert.equal(s.elevator.items.length,1);
  assert.equal(s.hero.traits.length,3);assert.equal(new Set(s.hero.traits).size,3);
  assert.ok(s.hero.traits.includes(6));assert.equal(s.home.food,1);
});
test('陣亡時恢復正在搬動的家園家具，外出物資不繼承',()=>{
  const s=fresh();s.elevator.items=[{type:'box',x:140,id:'x'}];
  run(s,{moveItem:true});s.hero.hp=1;s.floor.enemies=[monster(150)];
  run(s,{},80);assert.ok(s.dead);assert.equal(s.elevator.items.length,1);assert.equal(s.hero.carry,null);
});
test('電梯內等到倒數結束只換一次樓，倉庫保留',()=>{
  const s=fresh();open(s);s.home.gear=3;s.floor.elapsed=s.floor.limit-.05;
  run(s,{},150);assert.equal(s.floor.n,2);assert.equal(s.home.gear,3);
  assert.equal(s.floor.elapsed,0);
});
test('存檔能還原搬運、已抽天賦與樓層，舊分頁不覆寫新進度',()=>{
  let value=null;const messages=[];
  const openStore=()=>storage(()=>({getItem:()=>value,setItem:(k,v)=>{value=v;}}),m=>messages.push(m));
  const a=openStore();assert.equal(a.read(),null);
  const s=fresh();open(s);s.hero.x=352;run(s,{moveItem:true});a.write(s);
  const b=openStore();const restored=b.read();assert.deepEqual(restored,s);
  restored.home.gear++;b.write(restored);a.write(s);
  assert.equal(messages.length,1);assert.equal(openStore().read().home.gear,1);
});
test('未知版本及損壞資料保留原值，禁止儲存時仍可試玩',()=>{
  for(const original of ['{','{"version":2}', '{"version":1,"state":{}}',false]) {
    let writes=0,warnings=0;
    const db=storage(()=>{if(!original) throw Error();return {getItem:()=>original,setItem:()=>writes++};},()=>warnings++);
    assert.equal(db.read(),null);db.write(fresh());assert.equal(writes,0);assert.equal(warnings,1);
  }
});
test('多樓層重播時角色座標與生命值均保持有效',()=>{
  let seed=27;
  const r=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let n=1;n<=9;n++) {
    const s=start(r);s.floor=floorState(n,r);open(s);
    for(let j=0;j<2000 && !s.dead;j++) {
      step(s,{axis:j%800<480?1:-1,jump:r()<.03,attack:r()<.35,moveItem:r()<.01},STEP,()=>{},r);
      assert.ok(s.hero.y<=BASE && s.hero.y>=60 && s.hero.x>=22 && s.hero.hp>=0);
    }
  }
});
test('門板強化只扣除倉庫零件，出門、材料不足或達上限時不扣款',()=>{
  const s=employed(fresh());s.home.gear=2;s.hero.gear=10;
  assert.equal(reinforce(s),false);assert.equal(s.home.gear,2);
  s.home.gear=12;s.hero.x=300;assert.equal(reinforce(s),false);
  s.hero.x=140;
  for(let i=0;i<3;i++) assert.ok(reinforce(s));
  assert.equal(reinforce(s),false);assert.equal(s.home.gear,3);
  open(s);s.floor.enemies=[monster(242,true)];run(s,{door:true});run(s,{},60);
  assert.equal(s.elevator.door,90);
});
