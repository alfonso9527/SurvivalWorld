import test from 'node:test';
import assert from 'node:assert/strict';
import { betaCheckpoints } from '../src/beta-save.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { fieldTrial } from '../src/disaster-trial.js';
import { bazaarTrial, havenTrial } from '../src/haven-trial.js';
import { raidTrial } from '../src/promotion-trial.js';
import { step, settleHealth } from '../src/game.js';
import { STEP, BASE, monster, drop } from '../src/data.js';
import { changePartner, validPartners, newPartners } from '../src/partners.js';
import { petBook, mountBook, mountOf, mounted, gearGold } from '../src/partner-data.js';
import { petBundles } from '../src/pet-loot.js';
import { advancePets, recallFreight, sendFurniture } from '../src/pet-work.js';
import { saleList, saleQuote, settleSale, brokerSite, petGearMode, collectEquipment } from '../src/recycling.js';
import { takeMountHit, stepBeast, woundBeast, beastStrikePower } from '../src/mount-battle.js';
import { warpBlock, warpMount } from '../src/mount-travel.js';
import { metroAwake, metroZone, metroRoute, metroLeave } from '../src/metro.js';
import { martialAttack, martialTempo } from '../src/combat-attributes.js';
import { rollGear } from '../src/gear-loot.js';
import { raidPools } from '../src/raid-gear.js';
import { beginRaid, advanceRaid, recordRaidVictory, settleRaid } from '../src/raid.js';
import { metroReward } from '../src/metro-combat.js';
import { portSpares } from '../src/plaza-trade.js';
import { finishRevival } from '../src/revival.js';
import { petAllowed } from '../src/partner-data.js';
import { shelfLife } from '../src/pantry.js';

const ok=()=>true,fail=()=>false,no=()=>{},high=()=>.99,low=()=>0;
function check(s){
  const db=trialStore(),save=storage(()=>db,assert.fail);
  assert.ok(save.write(s));const fresh=storage(()=>db,assert.fail).read();
  assert.deepEqual(fresh.hero.partners,s.hero.partners);
  return fresh;
}
function field(id='market'){
  const s=fieldTrial(id,17,0);
  Object.assign(s.floor,{started:true,open:true,aperture:1});
  s.home.elevatorCoins=200000;
  s.hero.x=421;
  return s;
}
function equip(s,...list){
  s.home.elevatorCoins=200000;
  for(const id of list){
    assert.ok(changePartner(s,'buy',id,ok),id);
    assert.ok(changePartner(s,'equip',id,ok),id);
  }
  return s.hero.partners;
}
test('三個獨立寵物位置，所有坐騎共用一格，不能重複購買，存檔失敗不扣款',()=>{
  const s=bazaarTrial(),p=s.hero;s.home.elevatorCoins=200000;
  assert.equal(petBook.length,18);assert.equal(mountBook.length,11);
  assert.equal(changePartner(s,'buy','p00',fail),'');assert.equal(p.partners,undefined);
  let sum=200000;
  for(const o of [...petBook,...mountBook]){
    assert.ok(changePartner(s,'buy',o.id,ok));
    assert.equal(changePartner(s,'buy',o.id,assert.fail),'');
    assert.ok(changePartner(s,'equip',o.id,ok));
    if(o.group>=3)assert.ok(mounted(p));
    sum-=o.price;
  }
  assert.deepEqual(p.partners.slots,['p05','p15','p25']);
  assert.equal(p.partners.active,'t4');assert.equal(s.home.elevatorCoins,sum);
  check(s);
});
test('舊檔不需夥伴欄，拒絕錯類、未購買、負卡數、偽造或已死坐騎騎乘',()=>{
  assert.equal(validPartners(undefined),true);
  for(const bad of [{pets:['p01'],slots:['','p01','']},{cards:-2},{slots:['p00','','']},{active:'w0'},{mounts:{w5:{hp:0}},active:'w5',riding:true},{mounts:{t5:{hp:1}}},{locks:['food']},{filters:[['xp'],[],[]]}])
    assert.ok(!validPartners({...newPartners(),...bad}));
  const s=field();s.home.elevatorCoins=99;
  assert.equal(changePartner(s,'buy','p00',assert.fail),'');
  assert.equal(changePartner(s,'buy','card',assert.fail,-1),'');
});
test('角色有卡保留全部夥伴，永久死亡連未裝備的也會失去',()=>{
  const s=field();equip(s,'p01','w2','t3');s.hero.reviveCards=1;s.hero.health.poison=500;
  assert.ok(settleHealth(s,501));assert.ok(s.hero.partners.mounts.w2);
  assert.ok(finishRevival(s,10501));assert.equal(s.hero.partners.active,'t3');
  s.hero.health.poison=11000;assert.ok(settleHealth(s,11000));
  assert.equal(s.hero.partners,undefined);check(s);
});
test('追加抽取獨立加倍但不連鎖，普通掉裝率增加',()=>{
  const s=field(),p=s.hero;
  assert.equal(rollGear(p,{},()=>.09),null);equip(s,'p05','p15');
  assert.ok(rollGear(p,{},()=>.09));
  let rolls=0;assert.deepEqual(petBundles(p,()=>({gear:++rolls}),low),{gear:6});assert.equal(rolls,2);
});
test('全圖拾取尊重物資名單，穿牆只進已探索房間，裝備由另一隻處理',()=>{
  const s=field(),p=s.hero,z=s.floor;
  equip(s,'p04');
  changePartner(s,'mode',0,ok,1);changePartner(s,'filter','wood',ok,0);
  assert.equal(petAllowed(p.partners,0,'wood'),true);
  for(const k of ['open','search','break'])changePartner(s,'switch',k,ok);
  z.loot=[drop(380,BASE,'blade'),drop(370,BASE,'gem'),drop(400,BASE,'wood')];
  z.rooms[0].loot=[drop(425,BASE,'wood')];z.rooms[0].visited=false;
  const n=p.wood;advancePets(s,.1,no,high);
  assert.equal(p.wood,n+1);assert.equal(z.rooms[0].loot.length,1);assert.equal(z.loot.length,2);
  z.rooms[0].visited=true;advancePets(s,.3,no,high);assert.equal(p.wood,n+2);
  equip(s,'p15');advancePets(s,.3,no,high);assert.ok(p.owned.blade);assert.equal(z.loot[0].type,'gem');
  check(s);
});
test('開箱、搜索、障礙與未探索房間只結算一次，排除的食材留在原地',()=>{
  const s=field(),p=s.hero,f=s.floor;equip(s,'p05');
  changePartner(s,'mode',0,ok,2);changePartner(s,'filter','carrot',ok,0);
  const r=f.rooms[0];r.visited=false;r.objects=[{x:r.center,type:'box'}];r.sites.push({x:r.center,type:'cache'});
  f.blocks.push({x:700,w:12,h:20,hp:3,max:3});
  for(let i=0;i<10;i++)advancePets(s,.25,no,high);
  assert.equal(r.visited,false);assert.ok(r.objects[0].searched);assert.ok(r.sites.at(-1).done);assert.equal(f.blocks.at(-1).hp,0);
  assert.ok(r.loot.some(o=>o.type==='carrot'));
  const before=p.wood;advancePets(s,.3,no,high);assert.equal(p.wood,before);check(s);
});
test('搬運先搜再裝，指定失敗完整保留，倉滿不搬，崩塌只損失途中貨物',()=>{
  const s=field(),p=s.hero;equip(s,'p05','p20');
  const box={type:'box',x:468};s.floor.objects=[box];
  assert.equal(sendFurniture(s,box,fail,high),false);assert.equal(box.searched,undefined);
  assert.ok(sendFurniture(s,box,ok,high));assert.ok(p.partners.freight[0].searched);
  assert.ok(p.finds.carrot>0);assert.equal(s.floor.objects.length,0);
  const restored=check(s);recallFreight(restored);assert.ok(restored.home.packed.at(-1).searched);
  recallFreight(s,true);assert.equal(p.partners.freight.length,0);assert.equal(p.partners.slots[2],'p20');
  s.floor.objects=[box];s.home.gear=99*1000;
  assert.equal(sendFurniture(s,box,ok,high),false);assert.equal(s.floor.objects.length,1);
});
test('裝備篩選、重複策略、鎖定與不能交換的副本備品',()=>{
  const s=field(),p=s.hero;equip(s,'p15');
  const item=raidPools[9][0],id=item.id;
  p.raidGear={wear:{},owned:[id]};
  assert.equal(petGearMode(p,id),-1);
  changePartner(s,'action',10,ok,1);
  assert.equal(petGearMode(p,id),1);
  const gold=s.home.elevatorCoins;
  collectEquipment(p,s.home,id,1);assert.equal(s.home.elevatorCoins,gold+gearGold[9]);
  assert.ok(portSpares(p).length);changePartner(s,'lock',id,ok);
  assert.equal(petGearMode(p,id),-1);assert.equal(portSpares(p).length,0);
  changePartner(s,'mode',1,ok,1);changePartner(s,'filter','tier9',ok,1);
  changePartner(s,'filter','clock',ok,1);
  assert.equal(petGearMode(p,raidPools[9][1].id),0);
  assert.equal(petGearMode(p,raidPools[9][9].id),-1);assert.equal(petGearMode(p,'coat'),-1);
  check(s);
});
for(const site of ['forge','bazaar'])test(site+' 整單核價、保護穿戴、禁止重複列和負量，寫入失敗回滾',()=>{
  const s=site==='forge'?havenTrial(false,true):bazaarTrial('blade',false,31);
  assert.equal(brokerSite(s),site);
  const p=s.hero,h=s.home;
  Object.assign(p,{wood:9,keep:{wood:8}});p.owned.coat=true;p.owned.vest=true;p.wear.coat=true;
  h.locker={vest:4};h.gear=84;
  const order=[{key:'bag-wood',n:8},{key:'bag-vest',n:1},{key:'box-vest',n:3},{key:'box-gear',n:2}];
  assert.ok(!saleList(s).some(r=>r.id==='coat'));
  for(const n of [0,-1,1.2,NaN,Infinity,10])assert.equal(saleQuote(s,[{key:'bag-wood',n}],'sell'),null);
  assert.equal(saleQuote(s,[...order,order[0]],'sell'),null);
  assert.equal(saleQuote(s,[order[1]],'parts'),null);
  changePartner(s,'lock','vest',ok);assert.equal(saleQuote(s,order,'sell'),null);
  changePartner(s,'lock','vest',ok);
  const before=structuredClone(s);assert.equal(settleSale(s,order,'sell',fail),false);assert.deepEqual(s,before);
  let calls=0;assert.ok(settleSale(s,order,'sell',()=>{calls++;return true;}));assert.equal(calls,1);
  assert.equal(p.wood,1);assert.equal(p.keep.wood,1);assert.equal(s.home.locker.vest,1);
  assert.equal(s.home.elevatorCoins,before.home.elevatorCoins+14);
  assert.equal(settleSale(s,order,'sell',assert.fail),false);check(s);
});
test('食材按保鮮期限扣除，工作台才能拆解',()=>{
  const s=field(),p=s.hero,h=s.home;p.x=140;
  assert.equal(brokerSite(s),'');s.elevator.items.push({type:'bench',x:55});
  assert.equal(brokerSite(s),'bench');
  const id=raidPools[9][0].id;
  h.locker={[id]:3};h.pantry={meat:Array(shelfLife).fill(0)};h.pantry.meat[0]=3;h.pantry.meat[1]=4;
  const n=p.gear;assert.ok(settleSale(s,[{key:'box-'+id,n:2}],'parts',ok));
  assert.equal(p.gear,n+100);assert.equal(s.home.locker[id],1);
  assert.ok(settleSale(s,[{key:'box-meat',n:4}],'sell',ok));
  assert.deepEqual(s.home.pantry.meat.slice(0,2),[0,3]);check(s);
});
test('騎乘分攤、下騎仍攻擊、被動依擁有和存活，坐騎倒下只可用專用卡復活',()=>{
  const s=field(),p=s.hero;equip(s,'w2','w3','w5');
  const raw=beastStrikePower(p,mountOf(p));p.max+=123456;
  assert.equal(raw,beastStrikePower(p,mountOf(p)));p.max-=123456;
  assert.ok(martialAttack(p)>1.1);assert.ok(martialTempo(p)>=1.1);
  assert.equal(takeMountHit(p,100,{x:430},false,no,high),45);
  assert.ok(p.partners.mounts.w5.hp<1);
  changePartner(s,'ride','w5',ok);assert.ok(!mounted(p));
  const m=monster(460);s.floor.enemies=[m];s.floor.blocks=[];
  let hits=0;stepBeast(s,.1,()=>hits++,no,high);assert.ok(hits>0);
  woundBeast(p,1e9,no,high);assert.equal(mountOf(p),null);assert.ok(martialAttack(p)<1.11);
  assert.equal(changePartner(s,'revive','w5',ok),'');
  changePartner(s,'buy','card',ok);changePartner(s,'revive','w5',ok);
  assert.equal(p.partners.cards,0);assert.equal(p.partners.mounts.w5.hp,1);check(s);
});
test('六種助戰都會攻擊，擊殺只算一次，裝備切換不重設冷卻，回艙補血',()=>{
  for(let i=0;i<6;i++){
    const s=field(),p=s.hero,id='w'+i;equip(s,id);
    const m=monster(440);m.hp=1;s.floor.enemies=[m];s.floor.blocks=[];
    const before=p.kills;step(s,{},STEP,no,high);
    assert.equal(p.kills,before+1);assert.ok(p.partners.mounts[id].wait[0]>0);
    changePartner(s,'equip',id,ok);changePartner(s,'equip',id,ok);assert.ok(p.partners.mounts[id].wait[0]>0);
    p.partners.mounts[id].hp=.5;p.x=140;step(s,{},STEP,no,high);assert.ok(p.partners.mounts[id].hp>.5);
    check(s);
  }
});
test('傳送共用冷卻，換乘和重登不重置，非法落點和搬運不消耗',()=>{
  let s=field();equip(s,'t0','t4');s.floor.blocks=[{x:660,w:35,h:45,hp:2,max:2}];
  assert.ok(warpBlock(s,'point',660));assert.ok(warpBlock(s,'point',-100));assert.ok(warpBlock(s,'friend',0));
  assert.equal(warpMount(s,'point',461,fail),false);assert.equal(s.hero.partners.warp,0);
  s.hero.carry={x:300,type:'chair'};assert.ok(warpBlock(s,'home',0));s.hero.carry=null;
  assert.ok(warpMount(s,'point',461,ok,5000));s=check(s);assert.equal(s.hero.x,461);
  changePartner(s,'equip','t0',ok);assert.match(warpBlock(s,'point',480,9999),/冷卻/);
  assert.ok(warpMount(s,'point',480,ok,10000));assert.equal(s.hero.partners.warp,70000);
});
test('跨界需發現座標及解鎖街區，返回後原世界房間、進度和崩塌計時不遺失',()=>{
  for(const id of ['outbreak','market','frost']){
    let s=field(id);equip(s,'t3');assert.ok(warpBlock(s,'world',0));
    s.elevator.metropolis=metroAwake();assert.ok(warpBlock(s,'world',1));
    const old=structuredClone(s.floor.rooms);assert.ok(warpMount(s,'world',0,ok,10000));
    s=check(s);assert.equal(metroZone(s.floor).sector,0);
    s.hero.x=1280;assert.ok(metroRoute(s,1));step(s,{},STEP,no,high);
    assert.ok(s.floor.elapsed>0);assert.ok(warpMount(s,'home',0,ok,25000));
    assert.equal(metroZone(s.floor),null);assert.equal(s.hero.x,140);assert.deepEqual(s.floor.rooms,old);check(s);
  }
});
test('副本追加同階獎勵與撿取一起落盤，失敗重試不重擲，體驗卡不掉裝',()=>{
  const s=raidTrial(4);equip(s,'p15','w5');changePartner(s,'action',4,ok,2);
  const m=beginRaid(s,{tier:4},ok);m.battle.duel.result='won';m.battle.duel.ticks=1;m.battle.floor.enemies[0].hp=0;
  assert.ok(!recordRaidVictory(s,m,fail,low));assert.ok(recordRaidVictory(s,m,ok,high));
  assert.ok(s.hero.raidDrop.extra.startsWith('r4'));check(s);
  for(let i=0;i<45 && m.battle.duel.result==='loot';i++)advanceRaid(m,{},no,high);
  assert.equal(m.battle.duel.result,'picked');
  assert.equal(settleRaid(s,m,fail),null);assert.ok(s.hero.raidDrop);assert.ok(settleRaid(s,m,ok));
  assert.equal(s.hero.raidDrop,undefined);assert.equal(s.home.locker.r4clockweapon,1);assert.equal(settleRaid(s,m,ok),null);check(s);
  s.hero.raidCards=1;
  const demo=beginRaid(s,{tier:4,useCard:true},ok);
  demo.battle.duel.result='won';demo.battle.duel.ticks=1;demo.battle.floor.enemies[0].hp=0;
  assert.ok(recordRaidVictory(s,demo,ok,low));assert.equal(s.hero.raidDrop,undefined);
});
test('亞當個人獎勵可追加九階裝備，不變更有效傷害經驗',()=>{
  const s=field(),control=structuredClone(s);equip(s,'p15');metroReward(control,5,true,1234,low);
  assert.match(metroReward(s,5,true,1234,low),/9階/);
  assert.equal(s.hero.xp,control.hero.xp);assert.equal(s.hero.rank,control.hero.rank);assert.equal(s.hero.raidGear.owned.length,1);
});
test('副本追加裝備遇到只撿未收藏時保留，重登後能自行撿取',()=>{
  const s=raidTrial(4);equip(s,'p15');changePartner(s,'switch','fresh',ok);
  const match=beginRaid(s,{tier:4},ok),d=match.battle.duel;
  d.result='won';d.ticks=2;match.battle.floor.enemies[0].hp=0;
  assert.ok(recordRaidVictory(s,match,ok,low));
  for(let i=0;i<45 && d.result==='loot';i++)advanceRaid(match,{},no,high);
  assert.ok(settleRaid(s,match,ok));assert.equal(s.hero.raidDrop.id,'r4clockweapon');
  const restored=check(s),copy=beginRaid(restored,{tier:4},ok);
  assert.equal(advanceRaid(copy,{},no,high),'');
  copy.battle.hero.x=restored.hero.raidDrop.x;
  assert.equal(advanceRaid(copy,{pickup:true},no,high),'picked');
  assert.ok(settleRaid(restored,copy,ok));assert.equal(restored.hero.raidDrop,undefined);
});
test('夥伴消費與整單各同步一次，存檔失敗和移動不觸發重傳',()=>{
  const s=bazaarTrial();s.home.elevatorCoins=10000;s.home.wood=88;
  let n=0;const sync=betaCheckpoints(s,()=>n++);
  changePartner(s,'buy','card',ok,4);sync(s);sync(s);
  assert.equal(s.hero.partners.cards,4);assert.equal(n,1);
  changePartner(s,'buy','w1',fail);sync(s);
  const order=[{key:'box-wood',n:88}];settleSale(s,order,'sell',fail);sync(s);assert.equal(n,1);
  assert.ok(settleSale(s,order,'sell',ok));sync(s);sync(s);assert.equal(n,2);
  check(s);
});
