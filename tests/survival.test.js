import { legacyTrial } from './role-fixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step, successor, healing } from '../src/game.js';
import { STEP, BASE } from '../src/data.js';
import { advanceNeeds } from '../src/survival.js';
import { freshNeeds, woodHeat } from '../src/provision-data.js';
import { provisionAction, provisionReason } from '../src/kitchen.js';
import { kitchenTrial } from '../src/kitchen-trial.js';
import { buySupply } from '../src/shop.js';
import { deposit, capacity, transferAmount, stored } from '../src/workshop.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';

const key='survivalworld:prototype:v1';
const act=(s,cmd)=>provisionAction(s,cmd,()=>true);
function outside() {
  const s=kitchenTrial();
  step(s,{door:true},STEP);
  s.hero.x=310;
  return s;
}

test('首趟與整備不扣值，出艙後飽足水分分開計時，回艙與運行暫停',()=>{
  const first=start(()=>.5);
  first.floor.started=true;first.hero.x=350;
  advanceNeeds(first,120,assert.fail);
  assert.deepEqual(first.hero.needs,freshNeeds());
  const s=kitchenTrial(),p=s.hero,n=p.needs;
  advanceNeeds(s,120,assert.fail);
  assert.equal(n.drink,18);
  step(s,{door:true},STEP);
  p.x=300;
  for(let i=0;i<240;i++) advanceNeeds(s,STEP,assert.fail);
  assert.equal(n.drink,17);assert.equal(n.full,22);
  p.x=140;
  const before=structuredClone(n);
  advanceNeeds(s,60,assert.fail);
  s.travel=1;p.x=350;
  advanceNeeds(s,60,assert.fail);
  assert.deepEqual(n,before);
  s.travel=0;s.floor.room=0;
  advanceNeeds(s,2,assert.fail);
  assert.equal(n.full,21);
});

test('歸零才開始計失血時間，兩項空值不疊加，最低保留 1 點生命',()=>{
  const s=outside(),p=s.hero;
  p.needs.full=p.needs.drink=1;
  const msgs=[];
  advanceNeeds(s,8,(k,m)=>msgs.push(m));
  assert.equal(msgs.length,1);assert.equal(p.hp,p.max);
  advanceNeeds(s,1,assert.fail);assert.equal(p.hp,p.max-1);
  p.hp=3;advanceNeeds(s,60,assert.fail);
  assert.equal(p.hp,1);assert.equal(s.dead,false);
  p.stew=1;assert.ok(act(s,'use-stew'));
  assert.equal(p.needs.exposure,0);
  advanceNeeds(s,10,assert.fail);assert.equal(p.hp,1);
});

test('街上可拾水，離艙不能隔空飲用庫存。無空格但同類未滿仍可存水',()=>{
  const s=outside(),p=s.hero,h=s.home;
  assert.equal(act(s,'use-water'),'');
  const water=s.floor.loot.find(o=>o.type==='water');
  p.x=water.x;p.y=BASE;
  step(s,{},STEP);
  assert.equal(p.water,1);
  h.wood=(capacity(h)-stored(h)+1)*99;p.x=140;deposit(s);
  assert.equal(h.water,2);assert.equal(stored(h),capacity(h));
  assert.ok(act(s,'take-water'));deposit(s);
  assert.equal(p.water,1);
  assert.ok(act(s,'use-water'));assert.equal(p.keep.water,0);
  assert.equal(p.needs.drink,63);assert.equal(s.home.water,1);
  assert.ok(act(s,'use-water'));assert.equal(p.needs.drink,100);
  s.home.water=1;assert.equal(act(s,'use-water'),'');assert.equal(s.home.water,1);
  assert.equal(transferAmount(s,'water',true),1);
});

test('吃罐頭可在滿血時補飽足，補血鍵沿用原公式並同步補飽足，藥包不充飢',()=>{
  const s=kitchenTrial(),p=s.hero;
  assert.ok(act(s,'use-food'));assert.equal(p.needs.full,52);
  p.hp=1;const gain=healing(s);
  step(s,{eat:true},STEP);
  assert.equal(p.needs.full,82);assert.equal(p.hp,1+gain);
  step(s,{eat:true},STEP);
  assert.equal(p.needs.full,82);assert.equal(s.home.food,0);
});

test('商店用電梯幣購買水與罐頭，存檔失敗不扣，不能跨頁、透支或溢位',()=>{
  const s=kitchenTrial();
  s.home.elevatorCoins=3;
  assert.equal(buySupply(s,'materials','water',assert.fail),false);
  assert.equal(buySupply(s,'shop','water',()=>false),false);
  for(const id of ['water','food']) assert.ok(buySupply(s,'shop',id,()=>true));
  assert.equal(s.home.elevatorCoins,0);
  assert.equal(s.home.water,1);assert.equal(s.home.food,2);
  assert.equal(s.hero.water,1);assert.equal(s.hero.food,1);
  assert.equal(buySupply(s,'shop','water',assert.fail),false);
  s.hero.water=Number.MAX_SAFE_INTEGER;s.home.elevatorCoins=10;
  assert.equal(buySupply(s,'shop','water',assert.fail),false);
});

test('先解鎖再燒木材，兩種料理共用火力。缺食材、重複添柴、無火均不扣費',()=>{
  const s=kitchenTrial();
  for(const cmd of ['light','cook-stew','cook-roast','cook-food','cook-constructor','unlock-extra'])
    assert.equal(provisionAction(s,cmd,assert.fail),'');
  assert.ok(act(s,'unlock'));assert.equal(s.home.hearth,0);
  assert.equal(s.home.gear,0);assert.equal(s.home.wood,3);
  assert.equal(act(s,'unlock'),'');assert.equal(act(s,'cook-stew'),'');
  assert.ok(act(s,'light'));assert.equal(s.home.wood,2);
  assert.equal(act(s,'light'),'');assert.equal(s.home.hearth,woodHeat);
  assert.ok(act(s,'cook-stew'));assert.equal(s.home.stew,1);
  assert.equal(s.home.water,0);assert.equal(s.home.food,1);assert.equal(s.home.hearth,1);
  assert.equal(act(s,'cook-stew'),'');assert.equal(s.home.hearth,1);
  assert.ok(act(s,'cook-roast'));assert.equal(s.home.roast,1);assert.equal(s.home.hearth,0);
  s.home.food=1;assert.equal(act(s,'cook-roast'),'');assert.equal(s.home.food,1);
  s.home.wood=0;assert.match(provisionReason(s,'light'),/木材/);
});

test('出艙、死亡、運行、未就職禁用壁爐，存檔失敗時不變更食材、火力或角色',()=>{
  for(const s of [outside(),start(()=>.4),{...kitchenTrial(),dead:'陣亡'},{...kitchenTrial(),travel:1}]) {
    s.home.gear=s.home.wood=5;
    assert.equal(act(s,'unlock'),'');
    s.home.hearth=0;
    assert.equal(act(s,'light'),'');
    s.home.hearth=1;
    assert.equal(act(s,'cook-roast'),'');
  }
  const s=kitchenTrial();
  for(const cmd of ['unlock','light','cook-stew','take-stew','use-stew']) {
    const before=structuredClone(s);
    assert.match(provisionAction(s,cmd,()=>false),/失敗/);
    assert.deepEqual(s,before);assert.ok(act(s,cmd));
  }
});

test('讀檔續接消耗秒數和火力，接替者獨立重算，家園與熟食保留',()=>{
  const s=kitchenTrial(),db=trialStore();
  for(const cmd of ['unlock','light','cook-stew']) assert.ok(act(s,cmd));
  s.hero.needs.waterTime=3.5;
  assert.ok(storage(()=>db,assert.fail).write(s));
  const copy=storage(()=>db,assert.fail).read();assert.deepEqual(copy,s);
  copy.dead='陣亡';successor(copy,()=>.5);
  assert.deepEqual(copy.hero.needs,freshNeeds());
  assert.equal(copy.home.hearth,1);assert.equal(copy.home.stew,1);
});

test('第 14 版遷移補足缺欄、原文備份，拒絕非法需求值與負庫存',()=>{
  const s=legacyTrial(kitchenTrial()),db=trialStore();
  delete s.hero.needs;
  for(const target of [s.hero,s.home]) for(const id of ['water','roast','stew']) delete target[id];
  const raw=JSON.stringify({version:14,state:s});db.setItem(key,raw);
  const cur=storage(()=>db,assert.fail),next=cur.read();
  assert.deepEqual(next.hero.needs,freshNeeds());
  assert.equal(next.home.water,0);assert.ok(cur.write(next));
  assert.equal(db.getItem(key+':backup-v14'),raw);
  const valid=db.getItem(key);
  for(const bad of [s=>s.hero.needs.full=-1,s=>s.hero.needs.drink=101,s=>s.hero.needs.exposure=5,
    s=>s.home.hearth=3,s=>s.hero.stew=-1,s=>s.home.water=.1,s=>delete s.hero.needs]) {
    const save=storage(()=>db,()=>{}),copy=save.read();bad(copy);
    assert.equal(save.write(copy),false);assert.equal(db.getItem(key),valid);
  }
});
