import test from 'node:test';
import assert from 'node:assert/strict';
import { bagTrial } from '../src/living-trial.js';
import { chestAction, chestSpace, commitChest } from '../src/inventory.js';
import { carriedCounts, validLocker } from '../src/locker.js';
import { stockPage, bagPanel } from '../src/inventory-ui.js';
import { capacity, stored, deposit, pack, transferAmount } from '../src/workshop.js';
import { roomFor, fitsStock, warehouseCounts } from '../src/warehouse.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { settleHealth, successor } from '../src/game.js';
import { prepareRecreation } from '../src/routes.js';
import { storeIngredient, stockOf, agePantry } from '../src/pantry.js';
import { provisionAction } from '../src/kitchen.js';
import { toggleGear } from '../src/equipment.js';
import { raidPools } from '../src/raid-gear.js';
import { putAway } from '../src/building.js';
import { floorCourses } from '../src/course-data.js';
import { lessons } from '../src/field-guide.js';
import { farmOrder, farmCommand } from '../src/farm.js';

const yes=()=>true;
const key='survivalworld:prototype:v1';
const move=(s,cmd)=>assert.ok(commitChest(s,cmd,yes),cmd);
function reload(s){
  const db=trialStore(),open=()=>storage(()=>db,assert.fail);
  assert.ok(open().write(s));
  return open().read();
}
function filled(){
  const s=bagTrial();
  s.home.wood=99*6;
  assert.equal(stored(s.home),capacity(s.home));
  return s;
}
test('98 加 1 補原格，第 100 件另開格，198 與 199 的餘數正確',()=>{
  const s=bagTrial(),h=s.home;
  const n=stored(h);h.wood=98;
  assert.equal(stored(h),n);
  assert.ok(chestAction(s,'in-wood'));assert.equal(stored(h),n);
  assert.ok(chestAction(s,'in-wood'));assert.equal(stored(h),n+1);
  assert.equal(h.wood,100);
  h.wood=198;assert.equal(stored(h),n+1);
  h.wood=199;assert.equal(stored(h),n+2);
  assert.deepEqual(stockPage(warehouseCounts(h)).cells.filter(o=>o.id==='wood').map(o=>o.qty),[99,99,1]);
  assert.equal(chestAction(s,'out-wood:3-all'),'');
  assert.ok(chestAction(s,'out-wood:2-all'));assert.equal(h.wood,198);
  assert.ok(chestAction(s,'out-wood-half'));assert.equal(h.wood,148);
  assert.ok(chestAction(s,'out-wood-all'));assert.equal(h.wood,49);
});
test('滿倉仍可補同種、不可開新格，騰空後自動入庫才會繼續',()=>{
  const s=filled(),h=s.home,p=s.hero;
  h.manualStorage=false;h.wood--;
  assert.equal(chestSpace(s,'wood'),1);assert.equal(chestSpace(s,'gem'),0);
  deposit(s);
  assert.equal(p.wood,4);assert.equal(p.gem,1);assert.equal(p.gear,0);
  assert.equal(h.wood,6*99);assert.equal(h.gear,11);
  assert.equal(transferAmount(s,'water',true,6),6);
  deposit(s);assert.equal(p.water,6);assert.equal(h.water,0);
  assert.equal(stored(h),12);
});
test('第七次以上連續擴倉，每次增加十二格，取用隨身材料並保留寫入失敗前的進度',()=>{
  const s=filled();
  s.home.gear=0;s.hero.gear=2;s.hero.keep.gear=2;
  const before=structuredClone(s);
  assert.equal(commitChest(s,'bag-expand',()=>false),'');assert.deepEqual(s,before);
  move(s,'bag-expand');
  assert.equal(s.hero.gear,0);assert.equal(s.hero.keep.gear,0);
  s.home.gear=999;
  for(let i=2;i<=20;i++){
    const old=s.home.gear;
    move(s,'bag-expand');
    assert.equal(capacity(s.home),12*(i+1));assert.equal(s.home.gear,old-(i+1));
  }
  assert.equal(reload(s).home.store,20);
});
test('舊檔的飲食、零件、家具與生鮮重新計格，保留超額存量且不會重覆加格',()=>{
  const s=bagTrial(),db=trialStore();
  delete s.home.racks;
  Object.assign(s.home,{gear:2500,food:496,packed:[{id:'舊家具',type:'box',x:45}],pantry:{egg:[0,1,0,0,0,0]}});
  db.setItem(key,JSON.stringify({version:25,state:s}));
  const loaded=storage(()=>db,assert.fail).read();
  assert.ok(loaded.home.racks);
  assert.ok(capacity(loaded.home)>=stored(loaded.home));
  assert.equal(loaded.home.gear,2500);assert.equal(loaded.home.food,496);
  assert.deepEqual(loaded.home.packed,s.home.packed);
  assert.deepEqual(reload(loaded).home,loaded.home);
});
test('超大庫存採分頁讀取，每頁只建立十二格，不截斷最後一格',()=>{
  const counts=new Map([['wood',Number.MAX_SAFE_INTEGER],['gear',4]]);
  const first=stockPage(counts),last=stockPage(counts,first.pages-1);
  assert.equal(first.cells.length,12);
  assert.equal(last.cells.at(-1).id,'gear');assert.equal(last.cells.at(-1).qty,4);
  assert.equal(first.used,Math.ceil(Number.MAX_SAFE_INTEGER/99)+1);
});
test('穿戴中禁止寄存，卸下後工坊、九階裝備、星印、體驗卡和耗材能跨世代領回',()=>{
  const s=bagTrial(),p=s.hero,raid=raidPools[9][0].id;
  s.home.store=1;p.owned.blade=true;
  assert.ok(toggleGear(p,'blade'));
  p.raidGear={owned:[raid],wear:{}};
  p.raidCards=8;p.talent.cards=1;p.talent.crystals=2;
  const seal={id:1,grade:2,family:1,main:3,sub:0,level:2,awake:true};
  p.sigils={items:[seal],serial:1,on:1,dust:7};
  assert.equal(commitChest(s,'in-blade',assert.fail),'');
  assert.equal(commitChest(s,'in-seal123021',assert.fail),'');
  assert.ok(toggleGear(p,'blade'));p.sigils.on=0;
  const ids=['blade',raid,'seal123021','dust','kits','antidotes','cards','crystals','raidCards'];
  for(const id of ids)move(s,'in-'+id+'-all');
  assert.equal(s.hero.owned.blade,false);assert.equal(s.hero.raidCards,0);
  assert.equal(s.hero.sigils.items.length,0);
  const created=prepareRecreation(s,()=>.28);
  assert.deepEqual(created.home.locker,s.home.locker);
  s.hero.owned.coat=true;toggleGear(s.hero,'coat');s.hero.health.poison=Date.now();
  assert.ok(settleHealth(s));successor(s,()=>.32);
  const loaded=reload(s);
  assert.equal(loaded.hero.owned.coat,false);
  const baseline=loaded.hero.kits;
  for(const id of ids)move(loaded,'out-'+id+'-all');
  assert.deepEqual(loaded.hero.raidGear.owned,[raid]);
  assert.equal(loaded.hero.owned.blade,true);assert.equal(loaded.hero.wear.blade,false);
  assert.equal(loaded.hero.raidCards,8);assert.equal(loaded.hero.kits,baseline+3);
  assert.deepEqual(loaded.hero.sigils.items,[seal]);assert.equal(loaded.hero.sigils.dust,7);
  assert.equal(loaded.hero.talent.cards,1);assert.equal(loaded.hero.talent.crystals,2);
  assert.deepEqual(loaded.home.locker,{});assert.ok(reload(loaded));
});
test('星印只合併完全相同的詞條，取出時不會覆蓋現有的星印與裝備',()=>{
  const s=bagTrial(true);
  s.hero.sigils.items.push({...s.hero.sigils.items[0],id:2,level:3});
  s.hero.sigils.serial=2;
  const ids=[...carriedCounts(s.hero).keys()].filter(k=>k.startsWith('seal'));
  assert.equal(ids.length,2);
  move(s,'in-'+ids[0]);move(s,'out-'+ids[0]);
  assert.deepEqual(s.hero.sigils.items.map(a=>a.id),[2,3]);
  move(s,'in-blade');s.hero.owned.blade=true;
  assert.equal(commitChest(s,'out-blade',assert.fail),'');
  assert.equal(s.home.locker.blade,1);assert.ok(reload(s));
});
test('藥包、裝備和食材轉移若無法存檔，角色和電梯兩邊都不變',()=>{
  const s=bagTrial(true),before=structuredClone(s);
  for(const cmd of ['in-blade','in-kits-all','in-raidCards','in-seal010121','out-carrot','out-propchair']){
    assert.equal(commitChest(s,cmd,()=>false),'');assert.deepEqual(s,before);
  }
  for(const k of ['__proto__','food','constructor','seal003310','propbox','unknown']){
    assert.equal(validLocker({...s.home,locker:{[k]:1}}),false);
  }
});
test('生鮮取出不刷新保鮮期，背包中依常溫過期，食材補入需有空間',()=>{
  const s=bagTrial(true);
  move(s,'out-carrot-half');
  assert.equal(stockOf(s.home,'carrot'),1);deposit(s);
  assert.deepEqual(s.hero.cargo.carrot,[0,2,0,0,0,0]);
  move(s,'in-carrot');assert.equal(s.home.pantry.carrot[1],1);
  agePantry(s);assert.equal(s.home.spoiled,2);assert.equal(stockOf(s.home,'carrot'),1);
  const full=filled();
  full.hero.finds={raw:4};
  deposit(full);assert.deepEqual(full.hero.finds,{raw:4});assert.equal(storeIngredient(full.home,'egg',1),false);
  assert.ok(reload(s));
});
test('箱裝補給、家具、自由建造與多產物農場不可越過格數上限',()=>{
  const s=filled(),p=s.hero,h=s.home;
  p.carry={type:'burgerCase',id:'未開',x:400};deposit(s);assert.equal(p.carry.id,'未開');
  p.carry={type:'chair',id:'椅子',x:400};assert.equal(pack(s),false);assert.equal(p.carry.id,'椅子');
  s.elevator.items.push({type:'box',id:'箱',x:42});assert.equal(putAway(s,0),false);
  h.farm={cow:[1,0,0,0]};h.wood-=99;
  assert.equal(farmOrder(s,'cow').fresh,0);
  assert.equal(farmCommand(s,'farm-fresh-cow'),'');assert.equal(h.farm.cow[0],1);
  h.wood-=99;assert.ok(farmCommand(s,'farm-fresh-cow'));assert.equal(roomFor(h,'egg'),0);
  assert.equal(stockOf(h,'milk'),2);assert.equal(stockOf(h,'meat'),1);
});
test('先扣用料再計格，料理和交換可用同次騰出的空格',()=>{
  const s=filled(),h=s.home;h.hearth=2;
  assert.equal(fitsStock(h,{food:-1,roast:1}),false);
  assert.equal(provisionAction(s,'cook-roast',assert.fail),'');
  assert.equal(h.hearth,2);h.food=1;
  assert.ok(provisionAction(s,'cook-roast',yes));
  assert.equal(s.home.roast,1);assert.equal(stored(s.home),12);
});
test('物品格顯示數量與懸停說明，第三、九層及指南教導查看、擴倉與繼承',()=>{
  const html=bagPanel(bagTrial(true),()=>'');
  assert.match(html,/data-tip="木材" data-info="製作家具/);
  assert.match(html,/data-act="in-wood:1"/);
  assert.match(html,/data-act="bag-expand"/);
  const steps=floorCourses.flatMap(c=>c.steps);
  assert.match(steps.find(o=>o.id==='pack').text,/99 件/);
  assert.match(steps.find(o=>o.id==='inherit').text,/星印/);
  assert.match(lessons.find(o=>o.id==='inventory').hint,/手機/);
});
