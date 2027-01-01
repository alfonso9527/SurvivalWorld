import test from 'node:test';
import assert from 'node:assert/strict';
import { storage, validMailSave } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { horizonTrial } from '../src/horizon-trial.js';
import { outpostTrial } from '../src/disaster-trial.js';
import { changeLodging } from '../src/lodging.js';
import { careAlert, careDay, advanceLodging, survivingResidents } from '../src/resident-care.js';
import { advanceUprising } from '../src/uprising.js';
import { reshape } from '../src/building.js';
import { frontierAction } from '../src/horizon.js';
import { campAction } from '../src/outpost.js';

function saved(s){
  const db=trialStore(),open=()=>storage(()=>db,assert.fail);
  assert.ok(open().write(s));
  const a=open().read();assert.deepEqual(a,s);return a;
}
function act(s,...cmds){
  for(const cmd of cmds)assert.ok(changeLodging(s,cmd,()=>true),cmd);
}
function housed(s=horizonTrial()){
  act(s,'open-1','move-1-0');return s;
}
function revolt(){
  const s=housed();advanceLodging(s.home,2*careDay);
  assert.equal(careAlert(s.home),'居民造反');
  return s;
}
test('舊居民不自動入住，擴建艙一人一間，拒絕重開、越界、超住、外出和正式快轉',()=>{
  const s=horizonTrial(),old=structuredClone(s.home);
  advanceLodging(s.home,99999);assert.deepEqual(s.home,old);
  housed(s);const before=structuredClone(s.home);
  for(const cmd of ['day','open-0','open-1','open-3','move-2-0','move-0-0','move-1-0','move-2-1','bury-1','calm-1']){
    assert.equal(changeLodging(s,cmd,assert.fail),'');
  }
  s.hero.x=360;assert.equal(changeLodging(s,'open-2',assert.fail),'');
  assert.deepEqual(s.home,before);
});
test('實玩滿一小時才扣餐，舊日曆、存讀、重排和搬家不重設個人餐期',()=>{
  let s=housed();s.calendarStart=1;
  assert.equal(careDay,3600);
  Object.assign(s.home,{food:6,water:6});advanceLodging(s.home,1800);
  act(s,'open-2','move-1-1','move-2-0','stock-both-3');
  s.elevator.items=[];assert.ok(reshape(s,[3]));
  s=saved(s);const h=s.home,v=h.lodging;
  assert.equal(v.rooms[1].key,'0:2');
  advanceLodging(h,1799);assert.equal(v.water,6);
  advanceLodging(h,1);assert.equal(v.water,5);assert.equal(v.people[1].loyalty,51);assert.equal(v.people[2].loyalty,50);
  advanceLodging(h,1800);assert.equal(v.food,4);assert.equal(v.people[2].loyalty,51);
  advanceLodging(h,7200);assert.equal(v.food,0);assert.equal(v.water,0);
  assert.equal(careAlert(h),'補給不足');saved(s);
});
test('先扣電梯箱再扣背包且保留量合法，寫入失敗完整回復，不超扣',()=>{
  const s=housed();
  for(const k of ['water','food']){s.home[k]=1;s.hero.keep[k]=s.hero[k]=3;}
  const prev=structuredClone(s);
  assert.match(changeLodging(s,'stock-both-3',()=>false),/儲存失敗/);
  assert.deepEqual(s,prev);act(s,'stock-both-3');
  assert.equal(changeLodging(s,'stock-both-3',assert.fail),'');
  for(const k of ['water','food']){
    assert.equal(s.home[k],0);assert.equal(s.home.lodging[k],3);
    assert.equal(s.hero[k],1);assert.equal(s.hero.keep[k],1);
  }
  saved(s);
});
test('缺水只扣一次忠誠，及時補給先解渴，隔天才加忠誠',()=>{
  const s=housed();Object.assign(s.home,{food:3,water:2});act(s,'stock-food-3');
  advanceLodging(s.home,3600);assert.equal(careAlert(s.home),'居民缺水');
  act(s,'stock-water-1');const v=s.home.lodging;
  assert.equal(v.water,1);assert.equal(v.people[1].water,0);assert.equal(v.people[1].loyalty,42);
  advanceLodging(s.home,3600);assert.equal(v.people[1].loyalty,43);saved(s);
});
test('低忠誠斷糧造反會解除航站和星燈職務，不可重新值班或搬家',()=>{
  for(const s of [horizonTrial(),outpostTrial()]){
    s.elevator.tier=2;housed(s);act(s,'open-2');
    advanceLodging(s.home,7200);
    assert.equal(s.home.lodging.people[1].loyalty,34);
    assert.deepEqual(s.home.frontier?.staff??[],[]);assert.deepEqual(s.home.outpost?.crew??[],[]);
    assert.equal(changeLodging(s,'move-1-1',assert.fail),'');
    assert.equal(campAction(s,'duty-1-food',0,assert.fail),'');
    assert.equal(frontierAction(s,'work-0-1-2',assert.fail),'');
    saved(s);
  }
});
test('招式預警與命中後讀檔都不會重複扣血或搶物，逃離者不能再次搬入或被重用',()=>{
  let s=revolt();Object.assign(s.home,{food:4,water:2});
  const hp=s.hero.hp,events=[],emit=kind=>events.push(kind);
  s.hero.x=400;assert.equal(advanceUprising(s,4,emit),false);
  s.hero.x=140;advanceUprising(s,.01,emit);advanceUprising(s,1.5,emit);
  assert.equal(s.hero.hp,hp);s=saved(s);
  advanceUprising(s,.2,emit);assert.equal(s.hero.hp,hp-Math.ceil(s.hero.max*.15));
  s=saved(s);s.hero.hurt=0;
  advanceUprising(s,1.3,emit);advanceUprising(s,4,emit);
  assert.equal(events.filter(k=>k==='hurt').length,1);assert.equal(s.home.food,3);assert.equal(s.home.water,1);
  assert.equal(s.home.lodging.fallen[1],'逃離');assert.equal(survivingResidents(s.home),2);
  assert.deepEqual(s.home.lodging.rooms[0].ids,[]);
  assert.equal(changeLodging(s,'move-1-0',assert.fail),'');assert.equal(changeLodging(s,'bury-1',assert.fail),'');
  assert.ok(frontierAction(s,'aid-11-21',()=>true));act(s,'move-4-0');saved(s);
});
test('跳開或跑離預警區不扣血，無餐水時只搶一個零件，無物資時仍離開',()=>{
  for(const escape of ['jump','run','low','empty']){
    const s=revolt(),p=s.hero,h=s.home;
    h.gear=escape==='empty'?0:2;
    if(escape==='low')p.hp=3;
    const hp=p.hp;advanceUprising(s,.1,()=>{});
    if(escape==='jump')p.y-=55;
    else if(escape!=='low')p.x-=100;
    advanceUprising(s,3,()=>{});
    assert.equal(p.hp,escape==='low'?0:hp);assert.equal(h.gear,escape==='empty'?0:1);
    assert.equal(h.lodging.lastEscape.id,1);
  }
});
test('高忠誠仍會連續缺水三天或斷糧四天死亡，安葬才空出艙位，舊人不能復用',()=>{
  for(const [provided,days,reason] of [['food',3,'渴死'],['water',4,'餓死']]){
    const s=housed(),h=s.home,v=h.lodging;
    v.people[1].loyalty=100;v[provided]=days;
    advanceLodging(h,(days-1)*careDay);assert.equal(v.people[1].rebel,false);
    advanceLodging(h,careDay);assert.equal(v.fallen[1],reason);assert.equal(careAlert(h),'居民死亡');
    assert.equal(changeLodging(s,'move-2-0',assert.fail),'');
    saved(s);act(s,'bury-1','move-2-0');assert.equal(survivingResidents(s.home),2);
    assert.equal(changeLodging(s,'bury-1',assert.fail),'');saved(s);
  }
});
test('存檔拒絕重複入住、錯位、超住、超額忠誠、負庫存與偽造突襲',()=>{
  for(const corrupt of [v=>v.rooms.push({key:'1:0',ids:[1]}),v=>v.rooms[0].key='0:0',v=>v.rooms[0].ids.push(2),
    v=>v.people[1].loyalty=101,v=>v.water=-1,v=>v.uprising={id:1,x:0,y:0,dir:1,at:0},v=>v.people[1].due=0]){
    const s=housed();corrupt(s.home.lodging);
    assert.equal(validMailSave({version:25,state:s}),false);
  }
});
