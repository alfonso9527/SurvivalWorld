import test from 'node:test';
import assert from 'node:assert/strict';
import { bazaarTrial } from '../src/haven-trial.js';
import { havenAction, havenQuote, havenOffers, shopAtHero } from '../src/haven.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { settleHealth, step, successor, start } from '../src/game.js';
import { finishRevival, validRevival } from '../src/revival.js';
import { chestAction } from '../src/inventory.js';
import { STEP, BASE, monster } from '../src/data.js';
import { metroTrial, metroJobs } from '../src/metro-trial.js';
import { metroZone } from '../src/metro.js';
import { betaCheckpoints } from '../src/beta-save.js';
import { buySupply } from '../src/shop.js';

function reload(s){
  const db=trialStore(),open=()=>storage(()=>db,assert.fail);
  assert.ok(open().write(s));
  return open().read();
}

test('每座安全層交易市場可批購復活卡，獨立於九階體驗卡，讀檔保留餘額及張數',()=>{
  for(const floor of [11,21,31,41,101,1001]) {
    const s=bazaarTrial('blade',true,floor);
    assert.equal(s.floor.n,floor);
    const offers=havenOffers(s,shopAtHero(s));
    assert.equal(offers.filter(k=>k==='reviveCards').length,1);
    assert.ok(offers.includes('raidCard'));
    const q=havenQuote(s,'reviveCards',2);
    assert.match(q.detail,/每座安全層/);
    assert.deepEqual([q.price,q.max,q.remaining],[2000,3,1000]);
    assert.ok(havenAction(s,'reviveCards',()=>true,2));
    assert.ok(havenAction(s,'raidCard',()=>true,1));
    const v=reload(s);
    assert.deepEqual([v.floor.n,v.hero.reviveCards,v.hero.raidCards,v.home.elevatorCoins],[floor,2,1,900]);
  }
});

test('離開安全層交易市場後即使持有先前的報價也不能結帳',()=>{
  const s=bazaarTrial('blade',true,21);
  assert.ok(havenQuote(s,'reviveCards'));
  for(const n of [1,10,12,20,22,30,32]) {
    s.floor.n=n;
    assert.equal(havenQuote(s,'reviveCards'),null);
    assert.equal(havenAction(s,'reviveCards',assert.fail),'');
  }
  s.floor.n=21;
  s.hero.x=564;
  assert.equal(havenQuote(s,'reviveCards'),null);
  assert.equal(s.home.elevatorCoins,3000);
});

test('復活卡每張 1000 電梯幣，無購買或持有張數限制',()=>{
  const s=bazaarTrial(null,true),key='reviveCards';
  s.home.elevatorCoins=201000;
  assert.ok(havenOffers(s,shopAtHero(s)).includes(key));
  assert.equal(havenQuote(s,key,201).price,201000);
  for(const n of [0,-2,.5,202,Infinity])assert.equal(havenAction(s,key,()=>assert.fail(),n),'');
  assert.equal(havenAction(s,key,()=>false,2),'');
  assert.equal(s.home.elevatorCoins,201000);
  assert.ok(havenAction(s,key,()=>true,200));
  assert.ok(havenAction(s,key,()=>true,1));
  assert.equal(s.home.elevatorCoins,0);
  assert.equal(reload(s).hero.reviveCards,201);
  assert.equal(buySupply(s,'shop',key,()=>assert.fail()),false);
});

test('死亡扣一張、倒數跨重讀，不得跳過倒數換角，保留穿戴、隨身物資與搬運中家具',()=>{
  const s=bazaarTrial(null,true),p=s.hero,now=Date.now();
  assert.ok(havenAction(s,'reviveCards',()=>true,2));
  for(const id of ['propwasher','fish','magnet','sandwich'])assert.ok(buySupply(s,'shop',id,()=>true));
  p.owned.blade=p.wear.blade=true;
  p.carry={type:'bed',x:320,id:'貨物'};
  p.health.infection=now;p.health.poison=now+30000;
  const getBag=h=>[h.id,h.career.job,h.wear,h.owned,h.raidGear,h.parcels,h.cargo,h.sandwich,h.carry,h.xp];
  const original=structuredClone(getBag(p));
  assert.ok(settleHealth(s,now));
  assert.equal(s.reviveAt,now+10000);
  assert.equal(p.reviveCards,1);assert.equal(p.hp,0);
  assert.equal(settleHealth(s,now+1000),false);
  successor(s);
  assert.equal(s.hero,p);
  const v=reload(s);
  assert.ok(v.dead);assert.equal(v.hero.reviveCards,1);
  assert.equal(finishRevival(v,now+9999),false);
  assert.ok(finishRevival(v,now+10000));
  assert.equal(finishRevival(v,now+12000),false);
  assert.deepEqual([v.hero.hp,v.hero.x,v.hero.y,v.floor.room,v.hero.reviveCards],[v.hero.max,140,BASE,-1,1]);
  assert.equal(v.hero.health.infection,null);assert.equal(v.hero.health.poison,now+30000);
  assert.deepEqual(getBag(reload(v).hero),original);
});

test('倒數使用死亡截止時間，離線超過十秒時直接在艙內復活，不重扣卡',()=>{
  const s=bazaarTrial();
  s.hero.reviveCards=2;s.hero.health.poison=Date.now()-11000;
  const v=reload(s);
  assert.ok(!v.dead && !v.reviveAt);
  assert.equal(v.hero.hp,v.hero.max);
  assert.equal(reload(v).hero.reviveCards,1);
});

test('倉庫卡可繼承但不代扣，無卡時仍走永久死亡',()=>{
  const s=bazaarTrial();
  Object.assign(s.hero,{x:140,reviveCards:3});
  assert.ok(chestAction(s,'in-reviveCards-all'));
  assert.equal(s.home.locker.reviveCards,3);
  const id=s.hero.id;
  s.hero.health.poison=Date.now();settleHealth(s);
  assert.match(s.dead,/永久死亡/);
  assert.equal(s.reviveAt,undefined);
  successor(s);
  assert.equal(s.hero.id,id+1);
  assert.equal(s.home.locker.reviveCards,3);
});

test('完全崩塌只撤離一層，保留原職、原代與背包，倒數仍可讀檔',()=>{
  const rng=()=>.3,s=start(rng),f=s.floor,p=s.hero;
  Object.assign(f,{enemies:[],events:[],started:true,open:true,aperture:1,elapsed:f.limit-STEP/2});
  Object.assign(p,{x:400,gear:7,reviveCards:1});
  step(s,{},STEP,()=>{},rng);
  assert.equal(s.floor.n,2);assert.ok(s.reviveAt);assert.equal(s.deathFloor,undefined);
  const v=reload(s);assert.ok(finishRevival(v,v.reviveAt));
  assert.deepEqual([v.hero.id,v.hero.gear,v.hero.reviveCards],[p.id,7,0]);
  assert.equal(reload(v).floor.n,2);
});

test('亞當戰中倒下會離開大地圖，清除戰場狀態後可正常讀取',()=>{
  for(const job of Object.keys(metroJobs)){
    const s=metroTrial(new URLSearchParams({job,mode:'boss'}));
    assert.ok(metroZone(s.floor));
    s.hero.reviveCards=1;s.hero.health.poison=Date.now();
    assert.ok(settleHealth(s));
    assert.ok(!metroZone(s.floor));assert.equal(s.floor.room,-1);
    const v=reload(s);
    assert.ok(finishRevival(v,v.reviveAt));assert.equal(reload(v).hero.reviveCards,0);
  }
});

test('購卡、死亡和復活各觸發一次同步，倒數每幀不重傳，無效倒數不可入檔',()=>{
  const s=bazaarTrial(null,true);
  let count=0;
  const sync=betaCheckpoints(s,()=>count++);
  havenAction(s,'reviveCards',()=>true);sync(s);
  s.hero.health.poison=Date.now();settleHealth(s);sync(s);sync(s);
  assert.equal(count,2);
  for(const reviveAt of [undefined,0,-1,1.3,Infinity])assert.equal(validRevival({...s,reviveAt}),false);
  finishRevival(s,s.reviveAt);sync(s);sync(s);
  assert.equal(count,3);
  for(const reviveCards of [1.3,-1,NaN])assert.equal(validRevival({...s,hero:{...s.hero,reviveCards}}),false);
});

test('同一幀多隻怪物近身只扣一張，倒數期間不會再受擊，自動入庫舊檔復活後仍保留背包',()=>{
  const rng=()=>.35,s=start(rng),p=s.hero;
  s.floor.enemies=[monster(p.x),monster(p.x+2)];
  p.reviveCards=2;p.hp=1;
  const tick=()=>step(s,{},STEP,()=>{},rng);
  for(let i=0;i<120 && !s.dead;i++)tick();
  assert.ok(s.reviveAt);
  const at=s.reviveAt;
  for(let i=0;i<120;i++)tick();
  assert.equal(p.reviveCards,1);assert.equal(s.reviveAt,at);
  assert.ok(finishRevival(s,at));
  tick();assert.equal(p.hp,p.max);
  Object.assign(p,{x:660,wood:27});
  s.home.manualStorage=false;
  p.health.poison=Date.now();
  assert.ok(settleHealth(s));assert.ok(finishRevival(s,s.reviveAt));
  tick();assert.equal(p.wood,27);assert.equal(p.reviveCards,0);
  p.health.poison=Date.now();assert.ok(settleHealth(s));
  assert.match(s.dead,/永久死亡/);assert.equal(p.wood,0);
});
