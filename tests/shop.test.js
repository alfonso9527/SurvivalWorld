import { enteredCount } from '../src/order-ui.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';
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
import { capacity, stored, deposit } from '../src/workshop.js';

function shopper(coins=30) {
  const s=fieldTrial('outbreak');
  s.home.elevatorCoins=coins;
  return s;
}

test('商店五個分類互斥，道具與素材只顯示各自的品項和背包數量',()=>{
  const s=shopper();
  for(const id of ['shop','fashion','materials','studio','partners']) {
    const html=shopTabs(id);
    assert.match(html,/道具.*時裝.*素材.*電梯.*夥伴/);
    assert.equal(html.match(/aria-pressed="true"/g).length,1);
    assert.ok(html.includes('shop-tab-'+id+'" aria-pressed="true"'));
  }
  const items=supplyShelf(s,'shop'),materials=supplyShelf(s,'materials');
  assert.doesNotMatch(items,/shop-buy-gear/);
  assert.match(materials,/shop-buy-gear/);
  assert.match(items,/電梯幣 × 30/);
  assert.match(items,/罐頭.*隨身背包.*隨身藥包.*隨身背包/);
  assert.doesNotMatch(items,/shop-buy-(wood|herb|gem)/);
  assert.match(materials,/木材.*隨身背包.*藥草.*晶石/);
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
    hero[id]++;
    if(id!=='kits')hero.keep[id]=1;
    assert.equal(supplyQuote(s,page,id).count,hero[id]);
    assert.equal(s.home.wardrobe.tickets,6);
  }
  assert.equal(deposit(s),0);
  assert.deepEqual(s.hero,hero);
  assert.deepEqual(s.floor,floor);
  assert.equal(s.home.food,0);assert.equal(stored(s.home),0);
  assert.ok(saveFashion(s,purchaseFashion(s,outfits[0].id),save.write));
  assert.equal(s.home.elevatorCoins,0);assert.equal(s.home.wardrobe.tickets,5);
  assert.deepEqual(storage(()=>db,assert.fail).read(),s);
});

test('倉庫滿格仍能購買，依角色持有上限及餘額驗證，不動用身上零件或試玩券',()=>{
  const s=shopper(1);
  s.hero.gear=100;s.home.gear=200;
  assert.equal(supplyQuote(s,'shop','food').reason,'電梯幣不足');
  assert.equal(buySupply(s,'shop','food',assert.fail),false);
  s.home.elevatorCoins=20;s.home.food=1;s.home.wood=(capacity(s.home)-4)*99;
  assert.equal(stored(s.home),capacity(s.home));
  assert.ok(buySupply(s,'materials','herb',()=>true));
  assert.equal(s.hero.herb,1);assert.equal(s.home.herb,0);
  s.hero.gem=Number.MAX_SAFE_INTEGER;
  assert.equal(supplyQuote(s,'materials','gem').reason,'數量已達上限');
  assert.equal(buySupply(s,'materials','gem',assert.fail),false);
  assert.ok(buySupply(s,'shop','food',()=>true));
  assert.equal(s.hero.food,1);assert.equal(s.home.food,1);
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

test('第九層教學、委託和任務簿都說明購物入包與手動存倉',()=>{
  const lesson=floorCourses[8].steps.find(t=>t.id==='store');
  for(const line of [errandStories[9].end,lesson.text,noteAction(shopper(),lesson).line])
    assert.match(line,/輸入數量.*最多.*放進隨身背包.*按 B 可存入倉庫.*寵物與坐騎.*助戰或傳送坐騎.*點夥伴圖可放大.*工作台.*鐵匠.*批售.*每座安全層的交易市場.*復活卡.*1000.*10 秒.*右上角的信封.*收件夾.*未讀信.*領取附件/);
});

test('舊檔啟用自動入庫時，艙內購物跨過 99 件仍留在背包，付款失敗不改保留量',()=>{
  const s=shopper(),p=s.hero,keep=p.keep;
  p.wood=99;keep.wood=98;
  assert.equal(buySupply(s,'materials','wood',()=>false),false);
  assert.equal(p.keep,keep);assert.deepEqual([keep.wood,p.wood,s.home.elevatorCoins],[98,99,30]);
  assert.ok(buySupply(s,'materials','wood',()=>true));
  assert.equal(p.wood,100);assert.equal(deposit(s),1);
  assert.deepEqual([p.wood,p.keep.wood,s.home.wood],[99,99,1]);
  assert.ok(buySupply(s,'materials','wood',()=>true));
  assert.equal(deposit(s),0);assert.deepEqual([p.wood,p.keep.wood,s.home.wood],[100,100,1]);
});

test('輸入數量整批結帳，總價、最大可買量、保留量及重讀一致',()=>{
  const s=shopper(501),db=trialStore(),save=storage(()=>db,assert.fail);
  const q=supplyQuote(s,'materials','wood',201);
  assert.deepEqual([q.unit,q.max,q.price,q.remaining],[2,250,402,99]);
  let writes=0;
  assert.ok(buySupply(s,'materials','wood',v=>{writes++;return save.write(v);},201));
  assert.equal(writes,1);
  assert.deepEqual([s.home.elevatorCoins,s.home.wood,s.hero.wood,s.hero.keep.wood],[99,0,201,201]);
  assert.equal(deposit(s),0);
  assert.deepEqual(storage(()=>db,assert.fail).read(),s);
  assert.ok(buySupply(s,'shop','kits',save.write,24));
  assert.equal(s.home.elevatorCoins,3);
  assert.match(supplyShelf(s,'shop','water'),/data-order="shop-pay-water".*max="3".*最多/);
});

test('非法數量、超額、付款時餘額改變或寫入失敗都不能拆單扣款',()=>{
  const s=shopper(20),before=structuredClone(s);
  for(const n of ['',null,'10',false,0,-2,1.1,NaN,Infinity,11,Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER+1])
    assert.equal(buySupply(s,'shop','food',assert.fail,n),false);
  assert.equal(buySupply(s,'shop','food',()=>false,10),false);
  assert.deepEqual(s,before);
  assert.equal(supplyQuote(s,'shop','food',10).remaining,0);
  s.home.elevatorCoins=19;
  assert.equal(buySupply(s,'shop','food',assert.fail,10),false);
  assert.equal(s.home.elevatorCoins,19);
  s.hero.food=Number.MAX_SAFE_INTEGER-2;
  assert.equal(supplyQuote(s,'shop','food').max,2);
  assert.equal(buySupply(s,'shop','food',assert.fail,3),false);
  assert.equal(s.hero.food,Number.MAX_SAFE_INTEGER-2);
});

test('數量框只接受十進位正整數，清空或輸入指數時不會默認為一份',()=>{
  for(const value of ['', '0', '-1','+2','1.0','1e2',' 1','2a','9007199254740992'])
    assert.equal(enteredCount({value}),0);
  assert.equal(enteredCount({value:'0123'}),123);
});
