import { legacyTrial } from './role-fixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { livingTrial } from '../src/living-trial.js';
import { kitchenTrial } from '../src/kitchen-trial.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { farmCommand } from '../src/farm.js';
import { provisionAction } from '../src/kitchen.js';
import { freshMeals } from '../src/provision-data.js';
import { contextAction, contextTarget } from '../src/living.js';
import { searchSpots } from '../src/living-data.js';
import { stockOf, storeIngredient, validPantry } from '../src/pantry.js';
import { step } from '../src/game.js';
import { STEP } from '../src/data.js';
import { travelBenefits } from '../src/disaster.js';
import { deposit } from '../src/workshop.js';
import { makeFarmScene } from '../src/farm-scene.js';

const yes=()=>true;
const fresh=(s,id)=>farmCommand(s,'farm-fresh-'+id);
const use=(s,cmd)=>contextAction(s,cmd,yes);
const meal=(s,cmd)=>provisionAction(s,cmd,yes);
const trip=s=>travelBenefits(s,'outbreak',true);
const frame=(s,input={})=>step(s,input,STEP,()=>{},()=>.51);
function outside() {
  const s=livingTrial();
  frame(s,{door:true});
  s.floor.aperture=1;
  s.hero.x=284;
  return s;
}
function reload(s) {
  const db=trialStore(),save=storage(()=>db,assert.fail);
  assert.ok(save.write(s));
  return storage(()=>db,assert.fail).read();
}

test('成熟格鮮收和製罐互斥，舊產量不變',()=>{
  const s=livingTrial(),n=s.home.food;
  assert.ok(fresh(s,'hen'));
  assert.equal(stockOf(s.home,'egg'),2);
  assert.equal(stockOf(s.home,'chicken'),1);
  assert.equal(farmCommand(s,'farm-collect-hen'),'');
  assert.ok(farmCommand(s,'farm-collect-carrot'));
  assert.equal(fresh(s,'carrot'),'');
  assert.equal(s.home.food,n+1);
  assert.ok(farmCommand(s,'farm-start-fish'));
  trip(s);assert.ok(fresh(s,'fish'));
  assert.equal(stockOf(s.home,'fish'),2);
});
test('小麥和乳牛收成後再次生長，各階段與地板展示同步',()=>{
  const s=livingTrial(),layout=makeFarmScene();
  for(const id of ['wheat','cow']) {
    assert.ok(fresh(s,id));assert.ok(farmCommand(s,'farm-start-'+id));
  }
  for(const [id,n] of Object.entries({flour:2,milk:2,meat:1})) assert.equal(stockOf(s.home,id),n);
  for(let i=0;i<=3;i++) {
    const tiles=Object.values(layout(s.home)).flatMap(v=>Object.values(v));
    for(const [id,d] of [['wheat',2],['cow',3]]) assert.equal(tiles.find(o=>o.id===id).left,Math.max(0,d-i));
    trip(s);
  }
  assert.deepEqual(reload(s).home.farm,s.home.farm);
});
test('八款鮮食配方各消耗一次火力，成品能帶走並享用',()=>{
  for(const [id,recipe] of Object.entries(freshMeals)) {
    const s=livingTrial();
    for(const k of Object.keys(recipe.cost)) if(k!=='water') storeIngredient(s.home,k,1);
    assert.ok(meal(s,'cook-'+id));assert.equal(s.home.hearth,1);
    assert.ok(meal(s,'take-'+id));assert.equal(s.hero[id],1);
    const next=reload(s);assert.ok(meal(next,'use-'+id));assert.equal(next.hero[id],0);
    assert.equal(next.hero.needs.full,Math.min(100,22+recipe.full));
  }
});
test('食材先用最早到期批次，常溫三趟，冰箱只在安置後延長保鮮',()=>{
  const s=kitchenTrial();
  assert.ok(meal(s,'unlock'));assert.ok(meal(s,'light'));
  storeIngredient(s.home,'egg',2);storeIngredient(s.home,'raw',1);storeIngredient(s.home,'flour',2);
  trip(s);storeIngredient(s.home,'egg',1);
  assert.ok(meal(s,'cook-omelet'));trip(s);
  travelBenefits(s,'outbreak',false);
  assert.equal(stockOf(s.home,'egg'),2);
  trip(s);assert.equal(stockOf(s.home,'egg'),1);assert.equal(s.home.spoiled,1);
  const b=livingTrial();fresh(b,'carrot');
  for(let i=0;i<5;i++) trip(b);
  assert.equal(stockOf(b.home,'carrot'),1);
  trip(b);assert.equal(stockOf(b.home,'carrot'),0);
  trip(s);assert.equal(stockOf(s.home,'egg'),0);
  assert.equal(stockOf(s.home,'raw'),1);assert.equal(stockOf(s.home,'flour'),2);
});
test('接水每層一次，不能喝生水，煮沸及存檔失敗不扣食材',()=>{
  const s=livingTrial();
  assert.ok(use(s,'rain'));assert.equal(use(reload(s),'rain'),'');
  assert.equal(meal(s,'use-raw'),'');
  const before=structuredClone(s);
  provisionAction(s,'cook-water',()=>false);assert.deepEqual(s,before);
  assert.ok(meal(s,'cook-water'));assert.equal(stockOf(s.home,'raw'),1);assert.equal(s.home.water,2);
});
test('床鋪須關門、清場且每層只能恢復一次',()=>{
  const s=livingTrial();s.hero.x=93;
  s.floor.open=true;assert.equal(use(s,'rest'),'');s.floor.open=false;
  s.floor.enemies.push({x:100});assert.equal(use(s,'rest'),'');s.floor.enemies.pop();
  assert.ok(use(s,'rest'));assert.equal(s.hero.hp,90);assert.equal(use(reload(s),'rest'),'');
});
test('主街三個固定物件各可搜一次，返艙後新鮮物資才可料理',()=>{
  const s=outside(),coins=s.home.elevatorCoins;
  for(const spot of searchSpots(s.floor)) {
    s.hero.x=spot.x;
    assert.equal(contextTarget(s).o.type,spot.type);
    assert.ok(use(s,'search'));assert.equal(use(reload(s),'search'),'');
  }
  assert.equal(s.home.elevatorCoins,coins+2);
  assert.equal(stockOf(s.home,'egg'),0);assert.equal(s.hero.finds.egg,1);
  s.hero.x=140;frame(s);assert.equal(stockOf(s.home,'egg'),1);assert.equal(s.hero.finds,undefined);
});
test('搜索後搬動家具、讀檔都不能重取，拆解只給一次材料',()=>{
  const s=outside();s.hero.x=352;
  assert.ok(use(s,'search'));assert.equal(s.hero.finds.chicken,1);
  frame(s,{moveItem:true});assert.equal(s.hero.carry.searched,true);
  frame(s,{moveItem:true});assert.equal(s.hero.carry,null);
  const b=reload(s);assert.equal(use(b,'search'),'');
  const prior=b.hero.wood;
  assert.ok(use(b,'break'));assert.ok(b.hero.wood>prior);assert.equal(use(b,'break'),'');
});
test('室內置物櫃可救援，成功護送回來只入住一次',()=>{
  const s=outside();s.floor.room=0;
  s.hero.x=searchSpots(s.floor)[0].x;
  assert.ok(use(s,'search'));assert.equal(s.hero.escort,true);assert.equal(s.home.residents,undefined);
  s.hero.x=140;deposit(s);assert.equal(s.home.residents,undefined);
  s.floor.room=-1;deposit(s);deposit(s);
  assert.equal(s.home.residents,1);assert.equal(s.hero.escort,undefined);
});
test('崩塌時艙外永久死亡，丟失隨身鮮食及護送，保留家園食材',()=>{
  const s=outside();assert.ok(use(s,'search'));s.hero.escort=true;storeIngredient(s.home,'egg',1);
  s.floor.elapsed=s.floor.limit;s.floor.stay.elapsed=s.floor.stay.required;frame(s);
  assert.ok(s.dead);assert.equal(s.hero.finds,undefined);assert.equal(s.hero.escort,undefined);
  assert.equal(stockOf(s.home,'egg'),1);assert.equal(stockOf(s.home,'raw'),0);
});
test('搜索和拆解寫入失敗可重試，教學與崩塌期間不提供新互動',()=>{
  const s=outside();s.hero.x=352;
  const before=structuredClone(s);
  for(const cmd of ['search','break']) {
    assert.equal(contextAction(s,cmd,()=>false),'');assert.deepEqual(s,before);
  }
  s.floor.tutorial=true;assert.equal(contextTarget(s),null);s.floor.tutorial=false;
  s.floor.elapsed=s.floor.limit-1;assert.equal(contextTarget(s),null);
  assert.equal(validPantry({finds:{raw:-1}},{}),false);
  assert.equal(validPantry({},{pantry:{milk:[1]}}),false);
});
test('第 15 版已解鎖壁爐補發實體且保留火力、飽足及原始備份',()=>{
  const s=legacyTrial(kitchenTrial()),db=trialStore(),key='survivalworld:prototype:v1';
  s.home.hearth=1;
  for(const id of Object.keys(freshMeals)) {delete s.home[id];delete s.hero[id];}
  const original=JSON.stringify({version:15,state:s});db.setItem(key,original);
  const save=storage(()=>db,assert.fail),next=save.read();
  assert.equal(next.home.hearth,1);assert.deepEqual(next.hero.needs,s.hero.needs);
  assert.ok(save.write(next));assert.equal(db.getItem(key+':backup-v15'),original);
  assert.equal(reload(next).elevator.items.filter(o=>o.type==='stove').length,1);
});

test('搜索箱類保留基本物資，珍稀獎勵與搜索紀錄一起存檔，其他家具不抽取',()=>{
  for(const type of ['box','suitcase','safe','trunk','shelf']) {
    const s=outside();s.hero.x=390;
    s.floor.objects=[{id:'物件-'+type,type,x:390}];
    const before=structuredClone(s),random=type==='shelf'?assert.fail:()=>0;
    assert.equal(contextAction(s,'search',()=>false,random),'');
    assert.deepEqual(s,before);
    const result=contextAction(s,'search',yes,random);
    assert.ok(result);
    assert.equal(result.includes('珍稀'),type!=='shelf');
    assert.equal(s.hero.gem-before.hero.gem,type==='shelf'?0:2);
    if(type==='box') assert.equal(s.hero.wood,before.hero.wood+1);
    assert.equal(contextAction(reload(s),'search',assert.fail,assert.fail),'');
  }
});
