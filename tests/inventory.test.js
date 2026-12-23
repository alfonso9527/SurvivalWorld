import test from 'node:test';
import assert from 'node:assert/strict';
import { chestAction, commitChest } from '../src/inventory.js';
import { bagPanel } from '../src/inventory-ui.js';
import { bagTrial } from '../src/living-trial.js';
import { capacity, deposit, RESOURCES, transferAmount } from '../src/workshop.js';
import { start, settleHealth, successor } from '../src/game.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { GATE } from '../src/data.js';
import { provisionAction } from '../src/kitchen.js';

const key='survivalworld:prototype:v1';
const total=s=>RESOURCES.map(k=>s.hero[k]+s.home[k]);
test('正式新角色預設手動存放，散裝物資回艙保留，半組向上取整',()=>{
  assert.equal(start(Math.random,true).home.manualStorage,true);
  const s=bagTrial(),before=total(s);
  deposit(s);
  assert.equal(s.hero.wood,5);
  assert.equal(chestAction(s,'in-wood-half'),'已存入木材 × 3');
  assert.equal(chestAction(s,'in-wood'),'已存入木材 × 1');
  assert.equal(s.hero.wood,1);
  assert.ok(chestAction(s,'out-wood-all'));
  deposit(s);
  assert.equal(s.home.wood,0);
  assert.deepEqual(total(s),before);
});
test('全部存入只移動放得下的物資，材料滿仍可放食物與零件',()=>{
  const s=bagTrial(),before=total(s);
  s.home.wood=capacity(s.home)-s.home.herb-1;
  before[RESOURCES.indexOf('wood')]=s.home.wood+s.hero.wood;
  assert.match(chestAction(s,'bag-store'),/空間不足/);
  assert.equal(s.hero.wood,4);assert.equal(s.hero.gem,1);
  assert.equal(s.hero.gear,0);assert.equal(s.hero.burger,0);
  assert.equal(chestAction(s,'bag-store'),'');
  assert.deepEqual(total(s),before);
});
test('切換回艙自動存入保留口糧，出艙再回來才存，關閉後不再自動存入',()=>{
  const s=bagTrial();
  assert.ok(chestAction(s,'bag-auto'));deposit(s);
  assert.equal(s.hero.juice,1);
  s.hero.x=GATE+40;deposit(s);s.hero.x=140;deposit(s);
  assert.equal(s.hero.juice,0);
  assert.ok(chestAction(s,'bag-auto'));
  assert.ok(chestAction(s,'out-juice'));
  s.hero.x=GATE+40;deposit(s);s.hero.x=140;deposit(s);
  assert.equal(s.hero.juice,1);
});
test('整組轉移與吃喝沿用先到期先用，讀回後不會重算期限',()=>{
  const s=bagTrial(),db=trialStore(),file=storage(()=>db,assert.fail);
  s.hero.dated={sandwich:[1,0,0,1,0,1]};
  assert.ok(commitChest(s,'in-sandwich-half',file.write));
  assert.deepEqual(s.home.dated.sandwich,[1,0,0,1,0,0]);
  assert.ok(commitChest(s,'out-sandwich-all',file.write));
  const loaded=storage(()=>db,assert.fail).read();
  assert.deepEqual(loaded.hero.dated.sandwich,[1,0,0,1,0,1]);
  loaded.hero.x=GATE+60;
  assert.match(bagPanel(loaded,()=>''),/meal-use-sandwich/);
  assert.ok(provisionAction(loaded,'use-sandwich',()=>true));
  assert.deepEqual(loaded.hero.dated.sandwich,[0,0,0,1,0,1]);
});
test('存檔失敗時保留雙方物資、保鮮批次與自動存入設定',()=>{
  const s=bagTrial();
  s.hero.dated={burger:[1,0,1,0,0,0]};
  const original=structuredClone(s);
  for(const cmd of ['bag-store','in-burger','out-wood-half','bag-auto']) {
    assert.equal(commitChest(s,cmd,()=>false),'');assert.deepEqual(s,original);
  }
});
test('外出、支線、行駛、死亡與神域都不能隔空存取，拒絕未知指令',()=>{
  for(const patch of [s=>s.hero.x=GATE+20,s=>s.floor.room=0,s=>s.travel=1,s=>s.dead='測試',s=>s.duel=true]) {
    const s=bagTrial();patch(s);
    for(const cmd of ['out-wood','bag-auto','bag-store','in-juice-all']) assert.equal(commitChest(s,cmd,assert.fail),'');
    assert.equal(transferAmount(s,'water',true),0);
  }
  for(const cmd of ['in-gear-0','out-gem-all-all','out-kits','in-keep','in-__proto__']) assert.equal(commitChest(bagTrial(),cmd,assert.fail),'');
});
test('第 21 版原庫存自動對應電梯箱，保留自動存入與完整備份',()=>{
  const db=trialStore(),s=bagTrial();
  delete s.home.manualStorage;
  const raw=JSON.stringify({version:21,state:s});db.setItem(key,raw);
  const file=storage(()=>db,assert.fail),old=file.read();
  assert.equal(old.home.manualStorage,false);
  assert.deepEqual(total(old),total(s));
  assert.ok(commitChest(old,'bag-auto',file.write));
  assert.equal(db.getItem(key+':backup-v21'),raw);
  assert.equal(storage(()=>db,assert.fail).read().home.manualStorage,true);
});
test('死亡只失去未存入的物資，繼承仍可使用原電梯箱',()=>{
  const s=bagTrial();
  assert.ok(chestAction(s,'in-juice'));
  s.hero.health.poison=Date.now();
  assert.ok(settleHealth(s));
  assert.equal(s.hero.burger,0);assert.equal(s.home.burger,0);
  successor(s);
  assert.equal(s.home.juice,1);assert.equal(s.home.manualStorage,true);
});
