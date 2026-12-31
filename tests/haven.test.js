import { guildDesk, guildEntrance, guildExit } from '../src/guild-data.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP, floorState, monster } from '../src/data.js';
import { step, successor } from '../src/game.js';
import { firstTripGuide } from '../src/guide.js';
import { joinTrial } from '../src/talent-events.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { havenTrial } from '../src/haven-trial.js';
import { atHaven, havenShops } from '../src/haven-data.js';
import { shopAtHero, havenAction, havenQuote } from '../src/haven.js';
import { fieldCommand } from '../src/disaster.js';
import { canNavigate, planDestination, mapRandom } from '../src/destinations.js';
import { radarModel } from '../src/navigation.js';
import { searchSpots } from '../src/living-data.js';
import { departureReason } from '../src/elevator.js';

const tick=(s,input={},times=1)=>{for(let j=0;j<times;j++) step(s,input,STEP,()=>{},()=>.43);};
const buy=(s,id)=>havenAction(s,id,()=>true);
function reload(s) {
  const file=trialStore(),db=()=>storage(()=>file,assert.fail);
  assert.ok(db().write(s));
  const result=db().read();
  assert.deepEqual(result,s);
  return result;
}
function beforeHaven(n=10) {
  const s=havenTrial();
  s.floor=floorState(n,mapRandom(73),{destination:{id:'market',region:1,visit:4}});
  Object.assign(s.floor,{started:true,rich:false,elapsed:30});
  s.floor.stay.elapsed=30;
  s.hero.x=140;
  Object.assign(s.elevator,{radar:2,power:3,logbook:['market','warehouse']});
  return s;
}
test('安全站從 11F 起固定相隔十層，1F 及相鄰樓層不會隨機抽到',()=>{
  for(const n of [1,2,10,11,12,20,21,22,30,31,41,101,1001]) {
    const expected=[11,21,31,41,101,1001].includes(n);
    const f=floorState(n,mapRandom(n));
    assert.equal(atHaven(f),expected);
    if(n>1) assert.equal(planDestination(beforeHaven(n-1),()=>.999).id==='haven',expected);
    if(!expected) continue;
    assert.equal(f.stay.required,0);assert.equal(f.limit,null);
    for(const key of ['rooms','zones','enemies','blocks','events','sites','loot']) assert.deepEqual(f[key],[]);
    assert.deepEqual(searchSpots(f),[]);
  }
});
test('手動穿越優先停靠商街，運行中讀檔不偏航、不扣電、清除闖入者，離開後導航恢復',()=>{
  for(const n of [10,20,30]) {
    let s=beforeHaven(n);
    assert.equal(fieldCommand(s,'course-warehouse'),'');
    s.elevator.target='warehouse';
    s.floor.enemies=[monster(120)];
    const kills=s.hero.kills;
    tick(s,{next:true});assert.equal(s.destination.id,'haven');
    s=reload(s);tick(s,{},80);
    assert.equal(s.floor.n,n+1);assert.equal(s.elevator.power,3);assert.ok(atHaven(s.floor));
    assert.equal(s.floor.enemies.length,0);assert.equal(s.hero.kills,kills);
    assert.ok(!s.elevator.logbook.includes('haven'));
    assert.ok(!canNavigate({...s.elevator,logbook:['haven']},s.floor.world,'haven'));
    assert.ok(fieldCommand(s,'course-warehouse'));
    tick(s,{next:true});assert.equal(s.travel,0);
    tick(s,{door:true});tick(s,{},22);
    assert.match(departureReason(s,true),/關好/);
    tick(s,{door:true});tick(s,{},22);
    assert.equal(departureReason(s,true),'');
    tick(s,{next:true});assert.equal(s.elevator.power,2);
    tick(s,{},80);assert.equal(s.floor.n,n+2);assert.equal(s.floor.world.id,'warehouse');
    assert.equal(s.floor.stay.required,20);assert.equal(s.floor.exploration.stay,20);reload(s);
  }
});
test('崩塌自動撤離照常停靠，外面死亡由新角色在商街完成搬運，絕不生成練習怪',()=>{
  for(const outside of [false,true]) {
    const s=beforeHaven();s.floor.elapsed=s.floor.limit;
    s.hero.x=outside?450:140;s.floor.enemies=[monster(110)];
    tick(s);
    assert.equal(!!s.dead,outside);assert.ok(atHaven(s.floor));assert.equal(s.floor.enemies.length,0);
    reload(s);
    if(!outside) continue;
    successor(s,()=>.5);assert.equal(s.hero.career.stage,'haul');
    tick(s,{door:true});tick(s,{},21);
    s.hero.x=s.floor.objects[0].x;tick(s,{moveItem:true});assert.ok(s.hero.carry);
    s.hero.x=110;tick(s,{moveItem:true});assert.equal(s.hero.career.stage,'loaded');
    assert.equal(firstTripGuide(s).step,5);assert.equal(s.floor.enemies.length,0);
    tick(s,{door:true});tick(s,{},22);tick(s,{next:true});tick(s,{},82);
    assert.equal(s.hero.career.stage,'job');
  }
});
test('長時間停留沒有襲擊、試煉、崩塌或生存消耗，地圖顯示六個地點',()=>{
  const s=havenTrial(),needs={...s.hero.needs};
  tick(s,{},60*240);
  assert.ok(s.floor.elapsed>239);assert.deepEqual(s.hero.needs,needs);
  assert.equal(s.floor.enemies.length,0);assert.equal(s.elevator.door,60);
  assert.equal(s.floor.n,11);assert.equal(s.floor.limit,null);
  assert.equal(radarModel(s).marks.filter(m=>m.type==='event').length,6);
  s.hero.x=140;assert.equal(joinTrial(s),'');reload(s);
});
test('六個店員各自驗證位置與交易，回復、購物、維修、加工、出售、公會登記皆可保存',()=>{
  let s=havenTrial();
  assert.deepEqual(havenShops.map(x=>x.name),['餐廳','超市','醫院','鐵匠鋪','交易市場','電梯公會']);
  for(const shop of havenShops) {
    s.hero.x=shop.x;
    if(shop===guildEntrance) {tick(s,{door:true});s.hero.x=guildDesk;}
    assert.equal(shopAtHero(s),shop);
    for(const id of shop.offers) {
      assert.equal(havenQuote(s,id).reason,'');
      assert.ok(buy(s,id));s=reload(s);
    }
  }
  assert.equal(s.hero.hp,s.hero.max);assert.equal(s.hero.needs.drink,100);assert.equal(s.hero.needs.full,100);
  assert.equal(s.home.water,1);assert.equal(s.home.food,2);
  assert.equal(s.hero.water,1);assert.equal(s.hero.food,1);assert.equal(s.hero.kits,4);
  assert.equal(s.elevator.door,100);assert.equal(s.home.wood,2);assert.equal(s.home.gear,3);
  assert.equal(s.home.gem,1);assert.equal(s.home.elevatorCoins,14);
  assert.equal(s.home.research,1);assert.equal(buy(s,'register'),'');assert.equal(buy(s,'parts'),'');
});
test('離櫃、搬運中、餘額不足、重複治療或寫檔失敗都不扣款或重複送貨',()=>{
  const s=havenTrial();
  for(const shop of havenShops) {
    s.hero.x=shop.x;
    if(shop===guildEntrance) {tick(s,{door:true});s.hero.x=guildDesk;}
    const before=structuredClone(s);
    for(const id of shop.offers) {
      assert.equal(havenAction(s,id,()=>false),'');
      assert.deepEqual(s,before);
    }
    if(shop===guildEntrance) {s.hero.x=guildExit;tick(s,{door:true});}
  }
  s.hero.x=140;assert.equal(shopAtHero(s),null);
  s.hero.x=790;s.hero.carry={type:'box',x:270};assert.equal(buy(s,'treat'),'');
  s.hero.carry=null;s.home.elevatorCoins=0;assert.equal(buy(s,'treat'),'');
  s.home.elevatorCoins=10;assert.ok(buy(s,'treat'));assert.equal(buy(s,'treat'),'');
  assert.equal(s.home.elevatorCoins,7);
});
test('既有 11F 與已出發的舊行程保留原始目的地，安全層存檔拒絕不合法的敵人與樓號',()=>{
  const s=beforeHaven();
  s.travel=1;s.destination={id:'warehouse',visit:5,region:1,seed:11};
  const b=reload(s);tick(b,{},65);
  assert.equal(b.floor.n,11);assert.equal(reload(b).floor.world.id,'warehouse');
  for(const change of [f=>f.enemies.push(monster(400)),f=>f.n=12,f=>f.events.push(1),f=>f.registered=2]) {
    const bad=havenTrial(),db=trialStore();change(bad.floor);
    assert.equal(storage(()=>db,()=>{}).write(bad),false);
  }
});

test('超市與醫院可指定份數，整批進背包，服務和單件裝備不接受批量訂單',()=>{
  const s=havenTrial();
  s.home.elevatorCoins=100;
  for(const [place,id,unit] of [['mart','food',2],['mart','water',1],['clinic','kits',4]]) {
    s.hero.x=havenShops.find(o=>o.id===place).x;
    const before=structuredClone(s);
    assert.equal(havenQuote(s,id,8).price,unit*8);
    for(const n of ['2',-1,0,1.1,999])assert.equal(havenAction(s,id,assert.fail,n),'');
    assert.equal(havenAction(s,id,()=>false,8),'');assert.deepEqual(s,before);
    assert.ok(havenAction(s,id,()=>true,8));
    assert.equal(s.hero[id],before.hero[id]+8);
    assert.equal(s.home[id],before.home[id]);
    assert.equal(s.home.elevatorCoins,before.home.elevatorCoins-unit*8);
    reload(s);
  }
  assert.equal(havenAction(s,'treat',assert.fail,2),'');
  s.hero.x=havenShops.find(o=>o.id==='forge').x;
  assert.equal(havenAction(s,'repair',assert.fail,2),'');
});
