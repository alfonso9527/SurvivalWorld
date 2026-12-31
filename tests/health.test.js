import { legacyTrial } from './role-fixture.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { hourMs, afflict, immobile, walkFactor, missRate, lethalCondition, ailmentText } from '../src/health.js';
import { step, settleHealth, successor } from '../src/game.js';
import { monster, STEP, GATE } from '../src/data.js';
import { firstAid } from '../src/first-aid.js';
import { gridPower, autoUtilities, maxLife } from '../src/grid.js';
import { domesticTrial, emergencyTrial, advanceEmergencyTrial } from '../src/living-trial.js';
import { havenTrial } from '../src/haven-trial.js';
import { havenAction } from '../src/haven.js';
import { fieldTrial } from '../src/disaster-trial.js';
import { useDevice } from '../src/domestic.js';
import { ageMeals, cooling } from '../src/expiry.js';
import { stockOf, storeIngredient, agePantry } from '../src/pantry.js';
import { provisionAction } from '../src/kitchen.js';
import { transferAmount } from '../src/workshop.js';
import { arrange, putAway } from '../src/building.js';
import { travelBenefits } from '../src/disaster.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { aidPanel, refreshHealth } from '../src/first-aid-ui.js';

const ok=()=>true,key='survivalworld:prototype:v1';
function reload(s) {
  const db=trialStore(),file=storage(()=>db,assert.fail);
  assert.ok(file.write(s));
  return storage(()=>db,assert.fail).read();
}
function ready(s) {
  Object.assign(s.floor,{started:true,rich:false,open:false,aperture:0,enemies:[],events:[]});
  s.floor.stay.elapsed=s.floor.elapsed=s.floor.stay.required;
  return s;
}
test('各病症實時獨立倒數，重複受傷不展期，提前一毫秒可解毒，整點不可補救',()=>{
  const s=domesticTrial(),p=s.hero,t=Date.now();
  assert.ok(afflict(p,'infection',undefined,t));
  assert.ok(!afflict(p,'infection',undefined,t+10000));
  afflict(p,'poison',undefined,t+5000);
  assert.match(ailmentText(p,t),/感染 01:00:00/);
  assert.equal(p.health.infection,t+hourMs);
  assert.equal(firstAid(s,'infection',()=>false,t+hourMs-1),'');
  assert.ok(firstAid(s,'infection',ok,t+hourMs-1));
  assert.equal(p.health.antidotes,0);assert.equal(p.health.infection,null);
  assert.ok(firstAid(s,'mix',ok,t+hourMs));
  assert.equal(firstAid(s,'poison',assert.fail,t+hourMs+5000),'');
  assert.ok(settleHealth(s,t+hourMs+5000));assert.match(s.dead,/中毒/);
  assert.ok(!p.health.zombie);assert.equal(p.hp,0);
  assert.ok(!settleHealth(s,t+2*hourMs));
});
test('離線與旅途中逾時讀檔屍變，接替不繼承病症，不重扣電力',()=>{
  const s=ready(domesticTrial());
  step(s,{next:true},STEP);assert.ok(s.travel);
  s.hero.health.infection=Date.now()-1;
  const d=reload(s);
  assert.equal(d.travel,0);assert.equal(d.destination,undefined);
  assert.ok(d.hero.health.zombie);assert.match(d.dead,/屍變/);
  const c=reload(d),stock=c.home.wood;
  successor(c,()=>.31);assert.equal(c.hero.health.infection,null);
  assert.equal(c.elevator.grid.reserve,5);assert.equal(c.home.wood,stock);reload(c);
});
test('感冒、中毒不得越過已開門口，普通醫療無法除毒，解毒後可以出艙',()=>{
  const s=ready(domesticTrial()),p=s.hero;
  s.floor.open=true;s.floor.aperture=1;
  const move=()=>{for(let i=0;i<60;i++) step(s,{axis:1},STEP);};
  move();assert.ok(p.x<=GATE-12);
  afflict(p,'poison');assert.ok(useDevice(s,'treat',ok));assert.ok(!p.condition.ill);
  move();assert.ok(p.x<=GATE-12);
  assert.ok(firstAid(s,'poison',ok));move();assert.ok(p.x>GATE);
});
test('骨折三小時線性減速，屆期停步且不能跳躍、攻擊，安全層可出診或到院治療',()=>{
  const s=ready(fieldTrial('outbreak')),t=Date.now(),p=s.hero;
  afflict(p,'fracture',undefined,t);
  assert.equal(walkFactor(s,t),1);assert.equal(walkFactor(s,t+1.5*hourMs),.5);
  assert.ok(!immobile(p,t+3*hourMs-1));assert.ok(immobile(p,t+3*hourMs));
  p.health.fracture=t-1;p.x=330;p.vx=160;
  step(s,{axis:1,jump:true,attack:true},STEP);assert.equal(p.x,330);assert.equal(p.swing,0);assert.equal(p.vy,0);
  assert.ok(firstAid(s,'rescue',ok));assert.equal(p.x,140);
  assert.equal(firstAid(s,'clinic',assert.fail),'');
  const d=havenTrial();d.hero.health.fracture=t-1;
  assert.ok(firstAid(d,'clinic',ok));assert.ok(!immobile(d.hero));
  d.hero.x=790;d.hero.hp=d.hero.max;afflict(d.hero,'fracture');
  assert.ok(havenAction(d,'treat',ok));assert.equal(d.hero.health.fracture,null);reload(d);
});
test('冷熱環境、冷氣、外出防護與耗材',()=>{
  for(const id of ['frost','dunes']) {
    const s=fieldTrial(id);assert.equal(walkFactor(s),.75);
    s.elevator.items=domesticTrial().elevator.items;s.elevator.tier=4;
    s.home.wood=s.home.water=s.home.gear=1;
    assert.ok(useDevice(s,'generate',ok));assert.ok(useDevice(s,'adjust',ok));assert.equal(walkFactor(s),1);
    s.hero.x=300;assert.equal(walkFactor(s),.75);s.hero.x=140;
    assert.ok(firstAid(s,'protect',ok));s.hero.x=300;assert.equal(walkFactor(s),1);
    assert.equal(s.home.water,0);assert.equal(s.home.gear,0);reload(s);
  }
});
test('實戰受傷觸發感染、骨折或輻射中毒',()=>{
  for(const type of ['infection','fracture','poison']) {
    const s=ready(fieldTrial(type==='poison'?'fallout':'outbreak'));
    s.hero.x=320;
    if(type==='poison') s.floor.disaster.dose=99.9999;
    else s.floor.enemies=[{...monster(335,type==='fracture'),undead:type==='infection',wind:.001,target:'hero',alert:true}];
    step(s,{},STEP);
    assert.ok(s.hero.health[type]>Date.now(),type);reload(s);
  }
});
test('疲勞 MISS 阻止傷害，睡眠消除落空率',()=>{
  const s=ready(domesticTrial()),p=s.hero;
  p.condition.ill=false;p.health.awake=1800;
  const m=monster(168);s.floor.enemies=[m];
  const notes=[];
  step(s,{attack:true},STEP,(_,msg)=>notes.push(msg),()=>.1);
  assert.ok(notes.some(msg=>msg?.includes('MISS')));assert.equal(m.hp,m.max);
  assert.equal(missRate(p),.3);s.floor.enemies=[];
  assert.ok(useDevice(s,'sleep',ok));assert.equal(missRate(p),0);
});
test('停電禁止換樓，手搖復電一次只供應一趟，崩塌仍撤離',()=>{
  const s=ready(emergencyTrial()),c=s.elevator;
  step(s,{next:true},STEP);assert.equal(s.travel,0);
  assert.equal(firstAid(s,'crank',()=>false),'');assert.equal(gridPower(c),0);
  assert.ok(firstAid(s,'crank',ok));assert.equal(firstAid(s,'crank',assert.fail),'');
  step(s,{next:true},STEP);assert.ok(s.travel);assert.equal(gridPower(c),0);
  const d=reload(s);step(d,{},2);assert.equal(d.floor.n,3);assert.equal(gridPower(d.elevator),0);
  const a=ready(emergencyTrial());a.floor.elapsed=a.floor.limit+500;
  step(a,{},STEP);assert.equal(a.floor.n,3);assert.ok(!a.dead);
});
test('自動補給須啟用，電池與水箱分開，污染水可煮沸或喝下中毒',()=>{
  const s=domesticTrial(),u=()=>s.elevator.utilities;
  autoUtilities(s);assert.equal(u().supply,0);
  assert.ok(firstAid(s,'auto',ok));autoUtilities(s);assert.equal(u().supply,4);assert.equal(u().tank,6);
  autoUtilities(s);assert.equal(u().battery,4);assert.equal(s.home.wood,4);assert.equal(s.home.water,2);
  s.floor=fieldTrial('flood').floor;
  travelBenefits(s,'outbreak',true);assert.equal(u().tank,5);assert.equal(s.elevator.grid.dirtyWater,1);
  assert.ok(firstAid(s,'boil',ok));assert.equal(s.home.water,3);
  assert.equal(firstAid(s,'risk',assert.fail),'');s.elevator.grid.dirtyWater++;
  assert.ok(firstAid(s,'risk',ok));assert.ok(reload(s).hero.health.poison);
});
test('五種品質、耗電差異、故障收納重放和維修失敗回復',()=>{
  const s=domesticTrial(),c=s.elevator;
  const i=c.items.findIndex(o=>o.type==='tv'),x=c.items[i].x;
  Object.assign(c.items[i],{grade:0,life:1});
  assert.ok(useDevice(s,'generate',ok));assert.ok(useDevice(s,'watch',ok));assert.equal(c.utilities.supply,2);
  assert.equal(c.items[i].life,0);assert.ok(putAway(s,i));assert.ok(arrange(s,'packed',0,x,0));
  const index=c.items.length-1;
  assert.equal(c.items[index].life,0);delete s.floor.movie;
  assert.equal(useDevice(s,'watch',ok),'');
  assert.equal(firstAid(s,'fix-'+index,()=>false),'');assert.equal(c.items[index].life,0);
  assert.ok(firstAid(s,'fix-'+index,ok));assert.equal(c.items[index].life,maxLife(c.items[index]));
  assert.equal(reload(s).elevator.items[index].grade,0);
  c.items[index].grade=4;assert.ok(useDevice(s,'watch',ok));assert.equal(c.utilities.supply,2);
});
test('食物按批次腐敗，先吃舊餐，提領、歸還與讀檔不刷新期限，隨身保留量正確',()=>{
  let s=domesticTrial();s.elevator.grid.reserve=0;
  ageMeals(s);ageMeals(s);s.home.sandwich++;
  assert.ok(provisionAction(s,'use-sandwich',ok));
  assert.equal(transferAmount(s,'sandwich',true),1);
  s=reload(s);assert.equal(transferAmount(s,'sandwich',false),1);
  assert.equal(transferAmount(s,'sandwich',true),1);
  assert.equal(ageMeals(s),1);assert.equal(s.hero.keep.sandwich,0);assert.equal(s.home.sandwich,1);
  assert.equal(s.home.food,2);reload(s);
});
test('異界冰箱免電，熟食超容量部分會過期，生鮮凍結到設備損壞',()=>{
  const s=domesticTrial(),o=s.elevator.items.find(o=>o.type==='fridge');
  o.grade=4;s.elevator.grid.reserve=0;s.home.sandwich=180;storeIngredient(s.home,'fish',1);
  assert.equal(cooling(s).space,60);
  for(let i=0;i<4;i++) {agePantry(s);ageMeals(s);}
  assert.equal(s.home.sandwich,60);assert.equal(s.home.spoiled,120);
  assert.equal(stockOf(s.home,'fish'),1);o.life=0;
  for(let i=0;i<3;i++) agePantry(s);
  assert.equal(stockOf(s.home,'fish'),0);reload(s);
});
test('第 19 版保留庫存與舊病況、備份原檔，新格式損壞拒讀',()=>{
  const s=legacyTrial(domesticTrial()),db=trialStore();delete s.elevator.grid;delete s.hero.health;
  const raw=JSON.stringify({version:19,state:s});db.setItem(key,raw);
  const file=storage(()=>db,assert.fail),n=file.read();
  assert.ok(n.hero.condition.ill);assert.equal(n.home.sandwich,2);assert.equal(n.hero.health.antidotes,1);
  assert.ok(file.write(n));assert.equal(db.getItem(key+':backup-v19'),raw);
  const before=db.getItem(key);
  for(const fn of [x=>x.hero.health.poison=-1,x=>x.elevator.grid.reserve=-1,x=>x.home.dated={burger:[0,1,0,0,0,0]},x=>x.elevator.items[0].life=-1]) {
    const copy=structuredClone(n);fn(copy);
    assert.equal(storage(()=>db,()=>{}).write(copy),false);assert.equal(db.getItem(key),before);
  }
});
test('急救頁列出全部限時風險與修理途徑',()=>{
  const s=emergencyTrial(),html=aidPanel(s,(_,label)=>label);
  for(const word of ['感染','中毒','骨折','現實時間','使用解毒劑','手搖復電','修理','MISS']) assert.ok(html.includes(word));
  assert.equal(lethalCondition(s.hero),'');
});

import { radioOffer } from '../src/life-events.js';
import { advanceNeeds, needSeconds } from '../src/survival.js';
import { livingTrial } from '../src/living-trial.js';

test('沙漠飲水預估與實際時間一致，防護使消耗回復正常',()=>{
  const s=ready(fieldTrial('dunes'));s.hero.x=350;
  assert.equal(needSeconds(s.hero.needs,s).drink,100*4/1.5);
  advanceNeeds(s,8,()=>{});assert.equal(s.hero.needs.drink,97);
  s.floor.protectedTrip=true;advanceNeeds(s,8,()=>{});assert.equal(s.hero.needs.drink,95);
});
test('熱雞湯、堆肥與加餵各扣一次材料，保留生產批次',()=>{
  const s=livingTrial(),h=s.home;
  h.herb=1;h.water=2;s.hero.condition.ill=true;storeIngredient(h,'chicken',1);
  assert.ok(firstAid(s,'broth',ok));assert.ok(!s.hero.condition.ill);assert.equal(s.home.hearth,1);
  s.home.farm.wheat=[0,0,1];s.home.farm.hen=[0,1,0];s.home.spoiled=2;
  storeIngredient(s.home,'carrot',1);
  assert.ok(firstAid(s,'compost-wheat',ok));assert.deepEqual(s.home.farm.wheat,[0,1,0]);
  assert.ok(firstAid(s,'feed-hen',ok));assert.deepEqual(s.home.farm.hen,[1,0,0]);
  assert.equal(s.home.spoiled,0);reload(s);
});
test('廣播按已抽到的樓層選台，交易失敗不扣款，讀檔不重複領取',()=>{
  const s=domesticTrial();s.home.stew=2;
  const offer=radioOffer(s);assert.ok(offer);
  const n=s.home[offer.pay];
  assert.equal(firstAid(s,'trade',()=>false),'');assert.equal(s.home[offer.pay],n);
  assert.ok(firstAid(s,'trade',ok));assert.equal(s.home[offer.pay],n-offer.cost);
  assert.equal(radioOffer(reload(s)),null);assert.equal(firstAid(s,'trade',assert.fail),'');
});
test('獨立試演快轉可分別驗證屍變、中毒身亡與骨折送醫',()=>{
  for(const mode of ['infection','poison','fracture']) {
    const s=emergencyTrial();
    for(const id of ['infection','poison']) if(id!==mode) assert.ok(firstAid(s,id,ok));
    assert.ok(advanceEmergencyTrial(s,mode==='fracture'?'three':'hour'));
    if(mode==='fracture') {
      assert.ok(immobile(s.hero));assert.ok(advanceEmergencyTrial(s,'haven'));
      assert.ok(firstAid(s,'clinic',ok));assert.ok(!immobile(s.hero));reload(s);
    } else {
      assert.ok(settleHealth(s));assert.equal(!!s.hero.health.zombie,mode==='infection');
    }
  }
});

function mockAidHud() {
  const nodes={aidExtra:{children:[],ownerDocument:{createElement:()=>({})},replaceChildren(...items){this.children=items;}}};
  return id=>nodes[id]??={querySelector:()=>null,setAttribute(k,v){this[k]=v;}};
}

test('頭像異常欄先顯示較早到期的致命病症，急救後更新摘要及其餘項數',()=>{
  const now=1_000_000,s=emergencyTrial(now),el=mockAidHud();
  s.hero.health.poison=now+65000;
  refreshHealth(s,el,now,false);
  assert.equal(el('aidAlert').hidden,false);
  assert.equal(el('aidPrimary').textContent,'中毒 00:01:05');
  assert.equal(el('aidCount').textContent,'+5');
  assert.match(el('aidAlert')['aria-label'],/中毒.*感染.*骨折.*感冒.*缺眠.*停電/);
  assert.ok(firstAid(s,'poison',ok,now));
  refreshHealth(s,el,now+1000,false);
  assert.equal(el('aidPrimary').textContent,'感染 00:59:59');
  assert.equal(el('aidCount').textContent,'+4');
  assert.equal(el('aidExtra').children[0].textContent,'骨折 02:59:59');
  assert.doesNotMatch(el('aidAlert').title,/中毒/);
  refreshHealth(s,el,now+2000,true);
  assert.equal(el('aidAlert').hidden,true);
  assert.equal(el('aidAlarm').hidden,false);
  assert.match(el('aidAlarm').textContent,/感染 00:59:58/);
});

test('僅停電時保留手搖復電入口，換樓、死亡或恢復正常時隱藏異常欄',()=>{
  const now=1_000_000,s=emergencyTrial(now),el=mockAidHud();
  Object.assign(s.hero.health,{awake:0,infection:null,poison:null,fracture:null});
  s.hero.condition.ill=false;
  refreshHealth(s,el,now,false);
  assert.equal(el('aidPrimary').textContent,'停電 · 手搖復電');
  assert.equal(el('aidCount').textContent,'');
  assert.equal(el('aidAlarm').hidden,true);
  for(const key of ['travel','dead']) {
    s[key]=true;
    refreshHealth(s,el,now,false);
    assert.equal(el('aidAlert').hidden,true);
    delete s[key];
  }
  assert.ok(firstAid(s,'crank',ok,now));
  refreshHealth(s,el,now,false);
  assert.equal(el('aidAlert').hidden,true);
});

test('安全層急救一次買多劑，付款失敗或數量不符保留持有數和電梯幣',()=>{
  const s=havenTrial();s.hero.x=140;
  const before=structuredClone(s);
  for(const n of [0,-1,1.2,9,'2',Number.MAX_SAFE_INTEGER])
    assert.equal(firstAid(s,'buy',assert.fail,Date.now(),n),'');
  assert.equal(firstAid(s,'buy',()=>false,Date.now(),5),'');
  assert.deepEqual(s,before);
  assert.ok(firstAid(s,'buy',ok,Date.now(),8));
  assert.equal(s.hero.health.antidotes,before.hero.health.antidotes+8);
  assert.equal(s.home.elevatorCoins,1);reload(s);
});
