import test from 'node:test';
import assert from 'node:assert/strict';
import { employed } from './role-fixture.js';
import { start } from '../src/game.js';
import { openingGuide, guideMenu } from '../src/guide.js';
import { fieldTrial } from '../src/disaster-trial.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { supplyQuote, buySupply } from '../src/shop.js';
import { setupSupplyShop, shopTabs, supplyShelf } from '../src/shop-ui.js';
import { outfits, purchaseFashion, saveFashion } from '../src/fashion.js';
import { capacity, stored } from '../src/workshop.js';

function shopper(coins=30) {
  const s=fieldTrial('outbreak');
  s.home.elevatorCoins=coins;
  return s;
}

test('商店四個分類互斥，道具與素材只顯示各自的品項和入庫位置',()=>{
  const s=shopper();
  for(const id of ['shop','fashion','materials','studio']) {
    const html=shopTabs(id);
    assert.match(html,/道具.*時裝.*素材.*電梯/);
    assert.equal(html.match(/aria-pressed="true"/g).length,1);
    assert.ok(html.includes('shop-tab-'+id+'" aria-pressed="true"'));
  }
  const items=supplyShelf(s,'shop'),materials=supplyShelf(s,'materials');
  assert.doesNotMatch(items+materials,/零件/);
  assert.match(items,/電梯幣 × 30/);
  assert.match(items,/罐頭.*電梯箱.*隨身藥包.*隨身背包/);
  assert.doesNotMatch(items,/shop-buy-(wood|herb|gem)/);
  assert.match(materials,/倉庫格 0 \/ 12.*木材.*藥草.*晶石/);
  assert.doesNotMatch(materials,/shop-buy-(food|kits)/);
});

test('首趟指引鎖住商店，未就職、死亡、穿越、錯誤貨號及跨頁指令不能消費',()=>{
  const s=start(()=>.31);
  s.home.elevatorCoins=30;
  assert.equal(guideMenu(openingGuide(s),'shop'),false);
  assert.equal(buySupply(s,'shop','kits',assert.fail),false);
  employed(s);
  for(const [page,id] of [['shop','gem'],['fashion','food'],['materials','kits'],['shop','constructor'],['shop','gear']])
    assert.equal(buySupply(s,page,id,assert.fail),false);
  for(const state of [{...s,dead:true},{...s,travel:1}])
    assert.equal(buySupply(state,'shop','kits',assert.fail),false);
  assert.equal(s.home.elevatorCoins,30);
});

test('道具、素材及時裝分開結算，重讀保留各自物品和餘額，不增加探索入庫量',()=>{
  const s=shopper(16),db=trialStore(),save=storage(()=>db,assert.fail);
  const hero=structuredClone(s.hero),floor=structuredClone(s.floor);
  for(const [id,price] of [['food',2],['kits',4],['wood',2],['herb',2],['gem',6]]) {
    const page=['food','kits'].includes(id)?'shop':'materials',before=s.home.elevatorCoins;
    assert.ok(buySupply(s,page,id,save.write));
    assert.equal(s.home.elevatorCoins,before-price);
    assert.equal(s.home.wardrobe.tickets,6);
  }
  assert.deepEqual(s.hero,{...hero,kits:hero.kits+1});
  assert.deepEqual(s.floor,floor);
  assert.equal(s.home.food,1);assert.equal(stored(s.home),4);
  assert.ok(saveFashion(s,purchaseFashion(s,outfits[0].id),save.write));
  assert.equal(s.home.elevatorCoins,0);assert.equal(s.home.wardrobe.tickets,5);
  assert.deepEqual(storage(()=>db,assert.fail).read(),s);
});

test('倉容、餘額與持有上限逐單驗證，不動用身上零件或試玩券',()=>{
  const s=shopper(1);
  s.hero.gear=100;s.home.gear=200;
  assert.equal(supplyQuote(s,'shop','food').reason,'電梯幣不足');
  assert.equal(buySupply(s,'shop','food',assert.fail),false);
  s.home.elevatorCoins=20;s.home.food=1;s.home.wood=(capacity(s.home)-5)*99;
  assert.ok(buySupply(s,'materials','herb',()=>true));
  assert.equal(supplyQuote(s,'materials','gem').reason,'倉庫格已滿');
  assert.equal(buySupply(s,'materials','gem',assert.fail),false);
  assert.ok(buySupply(s,'shop','food',()=>true));
  s.hero.kits=Number.MAX_SAFE_INTEGER;
  assert.equal(buySupply(s,'shop','kits',assert.fail),false);
  assert.equal(s.home.elevatorCoins,16);assert.equal(s.hero.gear,100);assert.equal(s.home.gear,200);assert.equal(s.home.wardrobe.tickets,6);
});

test('取消、跨商品確認和連按付款不會多扣，換頁後未完成的訂單失效',()=>{
  const s=shopper(),root={scrollTop:0,querySelectorAll:()=>[],querySelector:()=>null};
  let writes=0,sounds=0;
  const enter=page=>setupSupplyShop(s,page,root,()=>{writes++;return true;},()=>sounds++);
  let act=enter('shop');
  act('shop-buy-food');act('shop-pay-kits');act('shop-cancel-food');act('shop-pay-food');
  act('shop-buy-kits');act=enter('materials');act('shop-pay-kits');
  act=enter('shop');act('shop-pay-kits');
  assert.equal(writes,0);
  act('shop-buy-kits');act('shop-pay-kits-extra');assert.equal(writes,0);
  act('shop-pay-kits');act('shop-pay-kits');
  assert.equal(writes,1);assert.equal(sounds,1);assert.equal(s.home.elevatorCoins,26);
  assert.match(root.innerHTML,/隨身藥包 × 1 已送到隨身背包/);
});

test('存檔寫入失敗或其他分頁已消費，保留原狀且不覆蓋更新的進度',()=>{
  const s=shopper(),before=structuredClone(s),db=trialStore();
  const first=storage(()=>db,assert.fail),second=storage(()=>db,()=>{});
  assert.equal(buySupply(s,'shop','kits',()=>false),false);
  assert.deepEqual(s,before);
  assert.ok(first.write(s));const copy=second.read();
  assert.ok(buySupply(s,'materials','gem',first.write));
  assert.equal(buySupply(copy,'shop','food',second.write),false);
  assert.deepEqual(copy,before);
  assert.deepEqual(storage(()=>db,assert.fail).read(),s);
});
