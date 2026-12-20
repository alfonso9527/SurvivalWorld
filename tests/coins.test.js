import test from 'node:test';
import assert from 'node:assert/strict';
import { coinBalance, awardCoins, payCoins } from '../src/coins.js';
import { monster, STEP } from '../src/data.js';
import { step, successor } from '../src/game.js';
import { prepareRecreation } from '../src/routes.js';
import { fieldTrial } from '../src/disaster-trial.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { purchaseFashion, saveFashion } from '../src/fashion.js';
import { buySupply } from '../src/shop.js';
import { capacity, stored } from '../src/workshop.js';

const play=()=>fieldTrial('outbreak');
const rng=()=>.9;
const run=(s,input={})=>step(s,input,STEP,()=>{},rng);
const key='survivalworld:prototype:v1';

test('玩家擊倒普通怪及守衛各領一次，保留原掉落，讀檔後不再領取',()=>{
  const s=play(),db=trialStore();
  s.hero.x=500;s.hero.dir=1;
  Object.assign(s.floor,{started:true,open:true,aperture:1,loot:[],enemies:[
    {...monster(526),hp:1},{...monster(539,true),hp:1,kind:'king'}
  ]});
  run(s,{attack:true});
  assert.equal(s.hero.kills,2);assert.equal(coinBalance(s.home),6);
  assert.equal(s.floor.enemies.length,0);
  assert.deepEqual(s.floor.loot.map(o=>o.type).sort(),['food','gear','gem']);
  assert.ok(storage(()=>db,assert.fail).write(s));
  const copy=storage(()=>db,assert.fail).read();
  run(copy,{attack:true});assert.equal(coinBalance(copy.home),6);
});

test('舊檔餘額從零開始，零件及券不折算，幣不占材料倉也不因重創或接替清空',()=>{
  const a=play(),db=trialStore();
  a.home.gear=999;a.home.wood=capacity(a.home);
  delete a.home.elevatorCoins;
  assert.ok(storage(()=>db,assert.fail).write(a));
  const s=storage(()=>db,assert.fail).read();
  assert.equal(coinBalance(s.home),0);
  assert.equal(buySupply(s,'shop','food',assert.fail),false);
  awardCoins(s.home,{kind:'king'});
  assert.equal(stored(s.home),capacity(s.home));
  assert.equal(coinBalance(prepareRecreation(s,rng).home),5);
  s.dead='陣亡';successor(s,rng);
  assert.equal(coinBalance(s.home),5);assert.equal(s.home.gear,999);
  assert.equal(s.home.wardrobe.tickets,6);
});

test('時裝可選電梯幣或試玩券，幣不足不代扣，失敗不入櫃，已擁有不重複購買',()=>{
  const s=play();s.home.elevatorCoins=19;
  assert.equal(purchaseFashion(s,'fox','coins'),null);
  assert.equal(purchaseFashion(s,'moon','gear'),null);
  assert.equal(s.home.wardrobe.tickets,6);
  awardCoins(s.home,{kind:'cub'});
  const before=structuredClone(s);
  assert.equal(saveFashion(s,purchaseFashion(s,'fox','coins'),()=>false),false);
  assert.deepEqual(s,before);
  const db=trialStore(),save=storage(()=>db,assert.fail);
  assert.ok(saveFashion(s,purchaseFashion(s,'fox','coins'),save.write));
  assert.equal(coinBalance(s.home),0);assert.equal(s.home.wardrobe.tickets,6);
  assert.equal(purchaseFashion(s,'fox','ticket'),null);
  assert.ok(saveFashion(s,purchaseFashion(s,'moon','ticket'),save.write));
  assert.equal(coinBalance(s.home),0);assert.equal(s.home.wardrobe.tickets,5);
  assert.deepEqual(storage(()=>db,assert.fail).read(),s);
});

test('非法餘額或扣款拒絕交易，保留有問題的存檔，獎勵不溢位',()=>{
  const s=play(),db=trialStore();
  for(const n of [-1,null,1.2,'5',Number.MAX_SAFE_INTEGER+1]) {
    s.home.elevatorCoins=n;
    assert.equal(payCoins(s.home,1),null);
    const raw=JSON.stringify({version:14,state:s});
    db.setItem(key,raw);
    const save=storage(()=>db,()=>{});
    assert.equal(save.read(),null);assert.equal(save.write(play()),false);
    assert.equal(db.getItem(key),raw);
  }
  s.home.elevatorCoins=Number.MAX_SAFE_INTEGER-1;
  awardCoins(s.home,{kind:'king'});
  assert.equal(coinBalance(s.home),Number.MAX_SAFE_INTEGER);
  for(const price of [-5,0,.5,NaN,Infinity]) assert.equal(payCoins(s.home,price),null);
});
