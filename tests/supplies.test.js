import { legacyTrial } from './role-fixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { storage } from '../src/save.js';
import { readyTrial, trialStore } from '../src/contract-trial.js';
import { livingTrial } from '../src/living-trial.js';
import { havenTrial } from '../src/haven-trial.js';
import { havenAction, havenQuote } from '../src/haven.js';
import { tossGear, nearbyGear } from '../src/ground-gear.js';
import { forgePrices, gearRates, rollGear } from '../src/gear-loot.js';
import { gearItems, validGear } from '../src/equipment.js';
import { isSupplyCase, snacks, caseSize } from '../src/supplies.js';
import { provisionAction } from '../src/kitchen.js';
import { contextAction } from '../src/living.js';
import { salvage, pack } from '../src/workshop.js';
import { start, step, successor } from '../src/game.js';
import { BASE, monster, STEP } from '../src/data.js';
import { promptFor } from '../src/hud.js';
import { resumePractice } from '../src/practice.js';
import { openingGuide } from '../src/guide.js';

const key='survivalworld:prototype:v1';
const frame=(s,input={},r=.99)=>step(s,input,STEP,()=>{},()=>r);
const db=store=>storage(()=>store,assert.fail);
function reload(s) {
  const store=trialStore();
  assert.ok(db(store).write(s));
  return db(store).read();
}
test('鐵叔販售六欄十二件，先寫檔再扣款，保留同欄裝備與舊服務',()=>{
  let s=havenTrial(false,true);
  assert.deepEqual(Object.keys(gearItems),Object.keys(forgePrices));
  s.home.elevatorCoins=500;
  const before=structuredClone(s);
  assert.equal(havenAction(s,'blade',()=>false),'');
  assert.deepEqual(s,before);
  const worn={};
  for(const [id,price] of Object.entries(forgePrices)) {
    const n=s.home.elevatorCoins;
    assert.equal(havenQuote(s,id).price,price);
    assert.ok(havenAction(s,id,db(trialStore()).write));
    s=reload(s);
    assert.equal(s.home.elevatorCoins,n-price);
    assert.equal(s.hero.owned[id],true);
    const slot=gearItems[id].slot;
    worn[slot]??=id;
    assert.ok(s.hero.wear[worn[slot]] && validGear(s.hero));
    assert.equal(havenAction(s,id,assert.fail),'');
  }
  assert.ok(havenAction(s,'repair',()=>true));
  assert.ok(havenAction(s,'parts',()=>true));
});
test('離櫃、金額不足、搬運中不可購買裝備',()=>{
  const s=havenTrial();
  assert.equal(havenQuote(s,'blade'),null);
  s.hero.x=1016;s.home.elevatorCoins=1;
  assert.equal(havenAction(s,'blade',assert.fail),'');
  s.home.elevatorCoins=25;s.hero.carry={type:'box',x:80};
  assert.equal(havenAction(s,'blade',assert.fail),'');
  assert.equal(s.home.elevatorCoins,25);
});
test('普通怪、大型怪、晶冠王獨立判定，優先掉落未擁有裝備，練習怪不抽',()=>{
  const p=livingTrial().hero;
  for(const [type,m] of Object.entries({normal:{},big:{big:true},king:{big:true,kind:'king',duel:true}})) {
    assert.equal(rollGear(p,m,()=>gearRates[type]),null);
    assert.equal(rollGear(p,m,()=>gearRates[type]-.00001),'ruby');
  }
  assert.equal(rollGear(p,{practice:true},assert.fail),null);
  p.owned.blade=true;
  assert.equal(rollGear(p,{},()=>0),'hammer');
});
test('擊倒後裝備留在目前區域，重讀後按鍵才拾取，同款只回收一次',()=>{
  for(const room of [-1,0]) {
    let s=livingTrial(),f=s.floor;
    Object.assign(f,{started:true,open:true,aperture:1,room});
    const a=room<0?f:f.rooms[room],x=room<0?480:a.center;
    a.enemies=[{...monster(x+36),hp:1}];a.loot=[];
    s.hero.x=x;frame(s,{attack:true},0);
    assert.equal(s.hero.kills,1);assert.equal(s.hero.owned.blade,false);
    assert.deepEqual(a.loot.map(o=>o.type),['gem','gear','blade']);
    s=reload(s);s.hero.x=x+36;
    const here=room<0?s.floor:s.floor.rooms[room];
    const blade=here.loot.find(o=>o.type==='blade');
    assert.ok(blade.toss);
    frame(s,{pickup:true});
    assert.equal(s.hero.owned.blade,false);
    s.hero.x=blade.x;
    for(let i=0;i<40;i++) frame(s);
    assert.equal(s.hero.owned.blade,false);
    assert.equal(blade.toss,undefined);
    here.loot.push({type:'blade',x:blade.x,y:BASE});
    frame(s,{pickup:true});
    assert.equal(here.loot.length,1);
    frame(s,{pickup:true});
    assert.equal(here.loot.length,0);assert.equal(s.hero.gear,2);
    assert.ok(reload(s).hero.wear.blade);
    frame(s);assert.equal(s.hero.gear,2);
  }
});
test('教學不投放補給箱，重創角色不把箱子當作家具目標',()=>{
  const s=start();
  assert.ok(s.floor.objects.every(o=>!isSupplyCase(o)));
  s.floor=livingTrial(true).floor;
  s.floor.objects=s.floor.objects.filter(isSupplyCase);
  resumePractice(s);
  assert.equal(openingGuide(s).step,5);
});
test('四種箱裝可搬起、落地、讀檔再搬回，不需空的家具位置且只結算一次',()=>{
  for(const id of ['noodles','sandwich','burger','cola']) {
    let s=livingTrial(true);
    s.floor.loot=[];
    s.hero.x=s.floor.objects.find(o=>o.type===id+'Case').x;
    frame(s,{moveItem:true});s=reload(s);
    assert.ok(isSupplyCase(s.hero.carry));assert.equal(salvage(s),false);
    assert.equal(pack(s),false);
    frame(s,{moveItem:true});assert.equal(s.hero.carry,null);
    frame(s,{moveItem:true});s.hero.x=190;frame(s);frame(s);
    assert.equal(s.hero.carry,null);assert.equal(reload(s).home[id],caseSize);
    assert.ok(!s.floor.objects.some(o=>o.type===id+'Case'));
  }
});
test('試演可用 F 搬箱及連續移動回電梯，散裝自動入庫',()=>{
  const s=livingTrial(true);
  assert.equal(promptFor(s)[1],'moveItem');
  frame(s,{moveItem:true});
  for(let i=0;i<90;i++) frame(s,{axis:-1});
  assert.ok(s.hero.x<199);
  assert.equal(s.home.noodles,caseSize+1);
  assert.equal(s.home.sandwich,1);
});
test('八種即食補給能撿取、入庫、提領、食用與讀檔，死亡只失去隨身物資',()=>{
  let s=livingTrial(true);
  for(const [id,item] of Object.entries(snacks)) {
    s.hero.x=s.floor.loot.find(o=>o.type===id).x;frame(s);
    assert.equal(s.hero[id],1);
    s.hero.x=150;frame(s);s=reload(s);
    assert.equal(s.home[id],1);
    assert.ok(provisionAction(s,'take-'+id,()=>true));frame(s);
    s.hero.x=285;s.hero.needs.full=s.hero.needs.drink=10;
    assert.ok(provisionAction(s,'use-'+id,()=>true));
    assert.equal(s.hero.needs.full,10+item.full);
    assert.equal(s.hero.needs.drink,10+item.drink);
    assert.equal(s.hero[id],0);
  }
  s.home.cola=4;s.hero.cola=1;s.dead='測試';successor(s,()=>.4);
  assert.equal(s.hero.cola,0);assert.equal(s.home.cola,4);
});
test('搜索木箱、貨架及冰箱會帶回即食食品，不重複結算',()=>{
  const s=livingTrial();
  frame(s,{door:true});
  for(const id of ['box','shelf','fridge']) {
    s.hero.x=s.floor.objects.find(o=>o.type===id).x;
    assert.ok(contextAction(s,'search',()=>true));
    assert.equal(contextAction(s,'search',assert.fail),'');
  }
  for(const id of ['burger','noodles','sandwich','cola']) assert.equal(s.hero[id],1);
});
test('第 16 版先備份再補零，保留地圖、裝備與電梯幣，拒絕異常掉落與庫存',()=>{
  const s=legacyTrial(havenTrial(false,true)),store=trialStore();
  assert.ok(havenAction(s,'blade',()=>true));
  for(const bag of [s.home,s.hero]) for(const id in snacks) delete bag[id];
  const raw=JSON.stringify({version:16,state:s});store.setItem(key,raw);
  const save=db(store),next=save.read();
  assert.equal(next.home.cola,0);assert.deepEqual(next.hero.wear,s.hero.wear);
  assert.equal(next.home.elevatorCoins,s.home.elevatorCoins);
  assert.deepEqual(next.floor,s.floor);
  assert.ok(save.write(next));assert.equal(store.getItem(key+':backup-v16'),raw);
  assert.equal(JSON.parse(store.getItem(key)).version,25);
  const invalid=()=>storage(()=>trialStore(),()=>{}).write(next);
  next.home.cola=-1;assert.equal(invalid(),false);next.home.cola=0;
  next.floor.loot.push({type:'invalid',x:500,y:BASE});assert.equal(invalid(),false);
});
test('召喚物擊殺也只判定一次裝備，沿用晶石及一般掉落',()=>{
  const s=readyTrial(0);
  s.hero.x=410;
  Object.assign(s.floor,{started:true,open:true,aperture:1,loot:[],enemies:[{...monster(510),hp:1}]});
  for(let i=0;i<120;i++) frame(s,{},0);
  assert.equal(s.hero.kills,1);
  assert.deepEqual(s.floor.loot.map(o=>o.type),['gem','gear','blade']);
});
test('正式樓層的支線箱可經原出口搬出，讀檔不會回填',()=>{
  let s=livingTrial(),r=s.floor.rooms[0];
  Object.assign(s.floor,{started:true,open:true,aperture:1,room:0});
  const box=r.objects.find(isSupplyCase);
  s.hero.x=box.x;
  frame(s,{moveItem:true});
  assert.equal(s.hero.carry.id,box.id);
  s.hero.x=r.center;frame(s,{door:true});
  assert.equal(s.floor.room,-1);
  s=reload(s);s.hero.x=140;frame(s);
  assert.equal(s.home.burger,caseSize);
  assert.equal(s.floor.rooms[0].objects.some(isSupplyCase),false);
});

test('貼身擊倒先掉在地上，零件照常收集。空中、隔牆、不同高度和失能均不能撿裝',()=>{
  const s=livingTrial(),p=s.hero,f=s.floor;
  p.x=401;
  Object.assign(f,{started:true,open:true,aperture:1,blocks:[],ledges:[],loot:[],enemies:[{...monster(405),hp:1}]});
  frame(s,{attack:true,pickup:true},0);
  assert.equal(p.gear,1);
  assert.equal(f.loot.length,1);
  const o=f.loot[0];
  assert.ok(o.toss);
  p.x=o.x;
  frame(s,{pickup:true});
  assert.equal(p.owned.blade,false);
  for(let i=0;i<40;i++) frame(s);
  assert.equal(p.owned.blade,false);
  assert.equal(o.toss,undefined);
  o.y=BASE-82;
  frame(s,{pickup:true});
  o.y=BASE;
  p.x=o.x-20;
  f.blocks.push({x:o.x-5,w:8,h:80,hp:3,max:3});
  frame(s,{pickup:true});
  f.blocks=[];
  p.health.fracture=Date.now()-100;
  frame(s,{pickup:true});
  assert.equal(p.owned.blade,false);
  p.health.fracture=null;
  frame(s,{pickup:true});
  assert.equal(p.owned.blade,true);
  assert.equal(f.loot.length,0);
});

test('舊地面裝備沒有拋物資料仍可撿取，最近一件先入袋，拒絕無效拋物與冒充的副本裝',()=>{
  const s=livingTrial(),p=s.hero,f=s.floor;
  p.x=401;
  Object.assign(f,{started:true,open:true,aperture:1,enemies:[],loot:[
    {x:416,y:BASE,type:'blade'},{x:405,y:BASE,type:'coat'}
  ]});
  const a=reload(s);
  frame(a,{pickup:true});
  assert.ok(a.hero.wear.coat && !a.hero.owned.blade);
  assert.deepEqual(a.floor.loot,[f.loot[0]]);
  frame(a,{pickup:true});
  assert.ok(a.hero.wear.blade);
  for(const bad of [{toss:{from:401,left:7}},{toss:{from:'a',left:.2}},{toss:null},{type:'r0clockbody'}]) {
    const b=structuredClone(s);
    Object.assign(b.floor.loot[0],bad);
    assert.equal(storage(()=>trialStore(),()=>{}).write(b),false);
  }
});

test('同處兩件裝備分散落點，牆邊不穿過路障，顯示提示與實際拾取使用相同範圍',()=>{
  const s=livingTrial(),p=s.hero,f=s.floor;
  p.x=380;
  Object.assign(f,{started:true,open:true,aperture:1,blocks:[],enemies:[],loot:[]});
  f.loot.push(tossGear(s,430,'blade'));
  const other=tossGear(s,430,'coat');
  assert.ok(other.x<430 && f.loot[0].x>430);
  f.loot=[];
  f.blocks=[{x:450,h:74,w:12,hp:2,max:2}];
  const ring=tossGear(s,430,'ruby');
  assert.ok(ring.x<444);
  f.loot=[ring];
  assert.equal(nearbyGear(s),null);
  for(let i=0;i<36;i++) frame(s);
  assert.equal(nearbyGear(s),null);
  p.x=ring.x-42;
  assert.equal(nearbyGear(s),ring);
  frame(s,{pickup:true});
  assert.ok(p.wear.ruby);
  assert.equal(nearbyGear(s),null);
});
