import { legacyTrial } from './role-fixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { domesticTrial } from '../src/living-trial.js';
import { homeDevices, freshCondition, emptyUtilities } from '../src/domestic-data.js';
import { advanceCondition, cabinStatus } from '../src/wellness.js';
import { useDevice } from '../src/domestic.js';
import { domesticPanel } from '../src/domestic-ui.js';
import { contextTarget, contextAction } from '../src/living.js';
import { inspectPanel } from '../src/living-ui.js';
import { fitsCabin, putAway, arrange } from '../src/building.js';
import { provisionAction } from '../src/kitchen.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { BASE, STEP, floorState } from '../src/data.js';
import { step, successor, start } from '../src/game.js';
import { craft } from '../src/workshop.js';
import { storeIngredient, agePantry, stockOf } from '../src/pantry.js';

const key='survivalworld:prototype:v1';
const use=(s,cmd)=>useDevice(s,cmd,()=>true);
const saveGame=s=>{
  const db=trialStore(),file=storage(()=>db,assert.fail);
  assert.ok(file.write(s));
  return storage(()=>db,assert.fail).read();
};
function hide(s,type) {
  const i=s.elevator.items.findIndex(o=>o.type===type);
  assert.ok(putAway(s,i));
}
const controls={action:(cmd,label)=>cmd+label,entry:name=>name,sectionTitle:v=>v,intro:v=>v};

test('十二種生活設備能在現場使用，維持冰箱保鮮及舊捷徑',()=>{
  const s=domesticTrial(),full=domesticPanel(s,controls.action);
  assert.equal(Object.keys(homeDevices).length,12);
  for(const [i,item] of s.elevator.items.entries()) {
    assert.ok(fitsCabin(s.elevator,item,i));
    s.hero.x=item.x;
    assert.equal(contextTarget(s).o.type,item.type);
    const html=inspectPanel(s,controls);
    assert.ok(html.includes('tab-domestic'));
    assert.ok(html.includes(homeDevices[item.type]) && full.includes(homeDevices[item.type]));
    if(item.type==='washer') assert.match(html,/tab-fashion/);
    if(item.type==='tv') assert.match(html,/site-relax/);
    if(item.type==='microwave') assert.match(html,/tab-kitchen/);
  }
  storeIngredient(s.home,'egg',1);
  for(let i=0;i<5;i++) agePantry(s);
  assert.equal(stockOf(s.home,'egg'),1);agePantry(s);assert.equal(stockOf(s.home,'egg'),0);
});

test('發電和儲電獨立於導航，拆裝設備不會洗電，只有接上的電源能用',()=>{
  let s=domesticTrial();
  s.elevator.radar=2;s.elevator.power=2;
  assert.ok(use(s,'generate'));assert.equal(use(s,'generate'),'');
  assert.equal(s.home.wood,5);
  assert.ok(use(s,'store'));assert.equal(cabinStatus(s).power,4);
  hide(s,'generator');
  assert.ok(use(s,'adjust'));assert.equal(cabinStatus(s).temp,24);
  assert.equal(use(s,'adjust'),'');assert.equal(s.elevator.utilities.battery,3);
  hide(s,'battery');assert.equal(cabinStatus(s).power,0);
  assert.equal(use(s,'watch'),'');
  s=saveGame(s);
  assert.ok(arrange(s,'packed',1,75,0));assert.ok(use(s,'watch'));
  assert.equal(s.elevator.utilities.battery,2);assert.equal(s.elevator.power,2);
  assert.equal(use(s,'watch'),'');assert.equal(s.hero.needs.mood,60);
  s.floor=floorState(3,()=>.4);
  assert.equal(s.floor.ventilated,undefined);assert.ok(use(s,'watch'));
});

test('飲水機供水、轉回庫存、洗衣與淋浴分別扣帳，缺電時不耗水',()=>{
  const s=domesticTrial();
  assert.ok(use(s,'fill'));
  assert.equal(s.home.water,2);assert.equal(s.elevator.utilities.tank,6);
  assert.equal(use(s,'clothes'),'');assert.equal(s.elevator.utilities.tank,6);
  assert.ok(use(s,'drink'));assert.equal(s.hero.needs.drink,63);
  assert.ok(use(s,'bottle'));assert.equal(s.home.water,3);
  assert.ok(use(s,'body'));assert.equal(s.hero.condition.body,100);
  assert.equal(use(s,'body'),'');assert.equal(s.hero.condition.clothes,29);
  assert.ok(use(s,'generate'));assert.ok(use(s,'clothes'));
  assert.equal(s.hero.condition.clothes,100);assert.equal(s.elevator.utilities.tank,2);
  assert.equal(cabinStatus(s).power,3);hide(s,'cooler');
  assert.equal(use(s,'drink'),'');assert.equal(cabinStatus(s).tank,0);
  s.hero.condition.body=50;assert.ok(use(s,'body'));assert.equal(s.home.water,2);
  assert.equal(saveGame(s).elevator.utilities.tank,2);
});

test('微波爐加熱食物只吃一份，保留罐頭回血與心情上限，拒絕飲料與假指令',()=>{
  const s=domesticTrial();assert.ok(use(s,'generate'));
  assert.ok(provisionAction(s,'take-sandwich',()=>true));
  assert.ok(use(s,'heat-sandwich'));assert.equal(s.hero.sandwich,0);
  assert.equal(s.hero.keep.sandwich,0);assert.equal(s.home.sandwich,1);
  assert.equal(s.hero.needs.mood,60);assert.equal(s.hero.needs.full,52);
  s.hero.needs.mood=99;
  assert.ok(use(s,'heat-food'));assert.equal(s.hero.hp,95);assert.equal(s.hero.needs.mood,100);
  for(const cmd of ['heat-water','heat-constructor','heat-food-extra','__proto__']) assert.equal(use(s,cmd),'');
  s.hero.hp=s.hero.max;s.hero.needs.full=100;
  assert.equal(use(s,'heat-food'),'');assert.equal(cabinStatus(s).power,2);
});

test('滿血可以睡覺，關門安全限制及每層次數與現場共用，沙發另保留放鬆功能',()=>{
  const s=domesticTrial();s.hero.hp=s.hero.max;
  s.floor.open=true;assert.equal(use(s,'sleep'),'');s.floor.open=false;
  s.floor.enemies.push({x:110});assert.equal(use(s,'sleep'),'');s.floor.enemies.pop();
  s.hero.x=s.elevator.items.find(o=>o.type==='bed').x;
  assert.ok(contextAction(s,'rest',()=>true));assert.equal(s.hero.condition.fatigue,26);
  assert.equal(use(s,'sleep'),'');
  s.hero.x=s.elevator.items.find(o=>o.type==='sofa').x;
  assert.ok(use(s,'rest'));assert.equal(s.hero.condition.stress,26);
  assert.ok(contextAction(s,'relax',()=>true));assert.equal(use(saveGame(s),'rest'),'');
});

test('只有出艙才累積，衛生低時生病，洗澡洗衣與治療後可在適溫領一次舒適加成',()=>{
  let s=domesticTrial();s.hero.condition=freshCondition();delete s.floor.outing;
  advanceCondition(s,120,assert.fail);assert.deepEqual(s.hero.condition,freshCondition());
  s.floor.started=s.floor.open=true;s.hero.x=300;
  advanceCondition(s,29.5,assert.fail);s=saveGame(s);
  advanceCondition(s,.5,assert.fail);assert.equal(s.hero.condition.fatigue,8);
  advanceCondition(s,330,()=>{});assert.ok(s.hero.condition.ill);
  assert.equal(s.hero.condition.body,28);assert.equal(s.hero.condition.clothes,40);
  assert.equal(use(s,'treat'),'');
  s=domesticTrial();assert.equal(use(s,'comfort'),'');
  for(const cmd of ['generate','adjust','body','clothes','treat','sleep','rest']) assert.ok(use(s,cmd),cmd);
  assert.equal(s.hero.hp,100);assert.equal(s.hero.condition.ill,false);
  assert.equal(s.home.herb,2);assert.equal(use(s,'treat'),'');
  assert.ok(use(s,'comfort'));assert.equal(s.hero.needs.mood,55);
  assert.equal(use(saveGame(s),'comfort'),'');
});

test('儲存失敗不扣用量、不領加成，錯誤設備、首趟、運行和支線拒絕操作',()=>{
  const s=domesticTrial();use(s,'generate');use(s,'fill');
  for(const cmd of ['adjust','watch','store','clothes','body','drink','heat-food','treat','sleep','rest']) {
    const before=structuredClone(s);
    let writes=0;
    assert.equal(useDevice(s,cmd,()=>{writes++;return false;}),'');
    assert.equal(writes,1,cmd);assert.deepEqual(s,before);
  }
  assert.equal(useDevice(s,'watch',assert.fail,'washer'),'');
  for(const other of [start(()=>.3),{...s,dead:true},{...s,travel:1},{...s,duel:{}},{...s,floor:{...s.floor,room:0}}])
    assert.equal(useDevice(other,'watch',assert.fail),'');
});

test('第 18 版遷移備份、非法用量拒寫，接替者只繼承電梯儲量',()=>{
  const s=legacyTrial(domesticTrial()),db=trialStore();
  delete s.hero.condition;delete s.elevator.utilities;
  const raw=JSON.stringify({version:18,state:s});db.setItem(key,raw);
  const file=storage(()=>db,assert.fail),next=file.read();
  assert.deepEqual(next.hero.condition,freshCondition());assert.deepEqual(next.elevator.utilities,emptyUtilities());
  assert.ok(file.write(next));assert.equal(db.getItem(key+':backup-v18'),raw);
  const good=db.getItem(key);assert.equal(JSON.parse(good).version,25);
  for(const bad of [s=>s.elevator.utilities.tank=-1,s=>s.elevator.utilities.battery=9,s=>s.elevator.utilities.supply=4.5,
    s=>s.hero.condition.body=101,s=>s.hero.condition.seconds=30,s=>s.hero.condition.ill=1,s=>s.floor.movie='是']) {
    const v=structuredClone(next);bad(v);assert.equal(storage(()=>db,()=>{}).write(v),false);assert.equal(db.getItem(key),good);
  }
  use(next,'generate');use(next,'store');use(next,'fill');next.hero.condition.ill=true;
  next.dead='陣亡';successor(next,()=>.4);
  assert.deepEqual(next.hero.condition,freshCondition());
  assert.deepEqual(saveGame(next).elevator.utilities,{supply:0,battery:4,tank:6});
});

test('工坊可製作三件新設備，手持或收納時不生效，正式更新迴圈累積狀態',()=>{
  for(const type of ['climate','shower','battery']) {
    const s=domesticTrial();s.elevator.items=[{x:60,type:'bench',id:'工具'}];
    Object.assign(s.home,{gear:5,gem:1,wood:4});
    assert.ok(craft(s,type));assert.equal(s.hero.carry.type,type);
    assert.ok(!cabinStatus(s).installed.has(type));
    s.hero.x=140;s.hero.y=BASE;step(s,{moveItem:true},STEP);
    assert.ok(cabinStatus(s).installed.has(type));
    s.hero.condition=freshCondition();s.hero.condition.seconds=29.99;
    s.floor.started=s.floor.open=true;s.floor.aperture=1;s.hero.x=250;
    step(s,{},STEP);assert.equal(s.hero.condition.fatigue,8);
  }
});
