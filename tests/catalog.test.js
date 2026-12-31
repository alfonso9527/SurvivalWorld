import test from 'node:test';
import assert from 'node:assert/strict';
import { bazaarTrial } from '../src/haven-trial.js';
import { marketCatalog, shopGroups } from '../src/catalog.js';
import { buySupply, supplyQuote } from '../src/shop.js';
import { supplyShelf } from '../src/shop-ui.js';
import { carriedCounts, validParcels } from '../src/locker.js';
import { GOODS } from '../src/data.js';
import { gearItems } from '../src/equipment.js';
import { forgePrices } from '../src/gear-loot.js';
import { raidItems } from '../src/raid-gear.js';
import { isSupplyCase } from '../src/supplies.js';
import { ingredients, shelfLife } from '../src/pantry.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { RESOURCES, deposit } from '../src/workshop.js';
import { chestAction, commitChest } from '../src/inventory.js';
import { companionPreview, equipmentSections } from '../src/companion-ui.js';

function stocked() {
  const s=bazaarTrial();
  s.home.elevatorCoins=1000000;s.hero.x=140;
  return s;
}

test('常駐商品涵蓋一般物資、食材、家具、設備與普通裝備，專屬品和任務物不可購買',()=>{
  const s=stocked();
  const props=Object.keys(GOODS).filter(type=>!isSupplyCase({type})).map(type=>'prop'+type);
  const all=[...RESOURCES,'kits','antidotes',...Object.keys(ingredients),...props,...Object.keys(gearItems)];
  assert.deepEqual(Object.keys(marketCatalog).sort(),all.sort());
  assert.equal(all.length,82);
  const html=Object.keys(shopGroups).map(group=>supplyShelf(s,'shop','','',group)).join('')+supplyShelf(s,'materials');
  for(const k of all)assert.ok(html.includes('data-act="shop-buy-'+k+'"'),k);
  for(const k of ['raidCards','cards','crystals','dust','sigils','research','residents','propcolaCase','pet','mount',...Object.keys(raidItems)]){
    for(const page of ['shop','materials'])assert.equal(supplyQuote(s,page,k),null);
  }
});

test('逐項實際購買後皆在背包，原本穿戴、倉庫和任務不變，序列化後可繼續使用',()=>{
  const s=stocked(),db=trialStore(),save=storage(()=>db,assert.fail);
  const original=structuredClone(s),expected=carriedCounts(s.hero);
  let cost=0;
  for(const [id,item] of Object.entries(marketCatalog)){
    const n=item.kind==='equipment'?1:3;
    assert.ok(buySupply(s,item.page,id,save.write,n),id);
    expected.set(id,(expected.get(id)??0)+n);
    cost+=item.price*n;
  }
  assert.deepEqual(carriedCounts(s.hero),expected);
  assert.deepEqual(s.home,{...original.home,elevatorCoins:original.home.elevatorCoins-cost});
  assert.deepEqual(s.hero.wear,original.hero.wear);
  assert.deepEqual(s.hero.quests,original.hero.quests);
  assert.deepEqual(storage(()=>db,assert.fail).read(),s);
  assert.equal(deposit(s),0);
});

test('裝備沿用鐵匠價格、同款限持一件，存入後可再買。付款失敗不改原狀',()=>{
  const s=stocked(),copy=structuredClone(s);
  for(const [id,item] of Object.entries(marketCatalog))
    assert.equal(buySupply(s,item.page,id,()=>false),false);
  assert.deepEqual(s,copy);
  for(const [id,price] of Object.entries(forgePrices)){
    const q=supplyQuote(s,'shop',id);
    assert.deepEqual([q.unit,q.max],[price,1]);
    assert.equal(buySupply(s,'shop',id,assert.fail,2),false);
    assert.ok(buySupply(s,'shop',id,()=>true));
    assert.equal(buySupply(s,'shop',id,assert.fail),false);
  }
  assert.ok(chestAction(s,'in-magnet'));
  assert.ok(buySupply(s,'shop','magnet',()=>true));
});

test('食材按新鮮批次入包，存入先轉移較早到期者，舊批次不延長',()=>{
  const s=stocked(),p=s.hero;
  p.cargo={fish:[2,0,0,0,0,0]};
  assert.ok(buySupply(s,'shop','fish',()=>true,8));
  assert.equal(p.cargo.fish.length,shelfLife);
  assert.deepEqual(p.cargo.fish,[2,0,0,0,0,8]);
  assert.ok(chestAction(s,'in-fish-half'));
  assert.deepEqual(s.home.pantry.fish,[2,0,0,0,0,3]);
  assert.deepEqual(p.cargo.fish,[0,0,0,0,0,5]);
});

test('同款家具以 99 件一格存倉，保留手中物，取出後沿用原搬運流程',()=>{
  const s=stocked(),db=trialStore(),save=storage(()=>db,assert.fail);
  s.hero.carry={type:'box',id:'原本手中木箱',x:260};
  assert.ok(buySupply(s,'shop','propwasher',save.write,101));
  assert.equal(s.hero.parcels.washer,101);
  assert.equal(commitChest(s,'in-propwasher-all',()=>false),'');
  assert.equal(s.hero.parcels.washer,101);
  assert.ok(commitChest(s,'in-propwasher-all',save.write));
  assert.equal(s.hero.parcels.washer,2);assert.equal(s.hero.carry.type,'box');
  assert.equal(new Set(s.home.packed.map(o=>o.id)).size,99);
  assert.ok(commitChest(s,'in-propbox',save.write));
  assert.ok(commitChest(s,'out-propwasher',save.write));
  assert.equal(s.hero.carry.type,'washer');
  assert.equal(carriedCounts(s.hero).get('propwasher'),3);
  assert.ok(commitChest(s,'in-propwasher-all',save.write));
  assert.equal(s.hero.carry,null);assert.equal(s.hero.parcels.washer,undefined);
  assert.equal(s.home.packed.filter(o=>o.type==='washer').length,101);
  assert.deepEqual(storage(()=>db,assert.fail).read(),s);
  for(const parcels of [[],null,{washer:-1},{bed:1.1},{sword:1},{colaCase:2}])assert.equal(validParcels({parcels}),false);
});

test('裝備欄有寵物和坐騎兩個獨立入口，六類僅展示，不能付款或裝備',()=>{
  const nav=equipmentSections('pet'),pet=companionPreview('pet'),mount=companionPreview('mount');
  assert.match(nav,/gear-preview-pet.*gear-preview-mount/);
  assert.match(pet,/撿取物品類.*撿取裝備類.*運送家具類/);
  assert.match(mount,/助戰坐騎.*騎行坐騎.*傳送坐騎/);
  for(const html of [pet,mount]){
    assert.match(html,/尚未開放購買與使用/);
    assert.doesNotMatch(html,/data-act|<button|電梯幣/);
  }
});
