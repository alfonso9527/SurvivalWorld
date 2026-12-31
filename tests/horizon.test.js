import test from 'node:test';
import assert from 'node:assert/strict';
import { horizonTrial } from '../src/horizon-trial.js';
import { returnTrial, bazaarTrial } from '../src/haven-trial.js';
import { frontierSite, scanFrontier, frontierAction, frontierArrival, frontierYield, frontierDeal, frontierUnlocked, validFrontier, frontierPerson } from '../src/horizon.js';
import { frontierStories, frontierJobs, frontierPerks, horizonHint } from '../src/horizon-data.js';
import { storage, validMailSave } from '../src/save.js';
import { revisitFloor, step } from '../src/game.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';
import { errandStories } from '../src/errand-data.js';
import { campAction, emptyPost } from '../src/outpost.js';
import { bagPanel } from '../src/inventory-ui.js';

const write=s=>validMailSave({version:25,state:s});
function roundTrip(s){
  const cache=new Map(),store=storage(()=>({getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v)}),assert.fail);
  store.read();assert.ok(store.write(s));return store.read();
}
test('舊存檔沿用樓層，未開門、攜帶、未就職或不足十一樓無法領取',()=>{
  const s=roundTrip(returnTrial());
  assert.ok(frontierUnlocked(s));assert.equal(s.home.frontier,undefined);
  const a=frontierSite(s),cmd='aid-'+a.id+'-21';
  assert.equal(frontierAction(s,cmd,write),'');
  s.floor.frontierProgress=s.floor.seen=470;
  assert.equal(frontierSite(s).ready,true);
  s.hero.carry={};assert.equal(frontierAction(s,cmd,write),'');delete s.hero.carry;
  s.floor.started=false;assert.equal(frontierAction(s,cmd,write),'');s.floor.started=true;
  assert.equal(frontierAction(s,cmd,()=>false),'');assert.equal(s.home.frontier,undefined);
  assert.ok(frontierAction(s,cmd,()=>true));assert.equal(s.home.frontier.logs.length,1);
  s.hero.career.stage='job';assert.equal(frontierUnlocked(s),false);
  const other=bazaarTrial();other.floor.n=10;assert.equal(frontierUnlocked(other),false);
});
test('30 種事件各有兩種回訊，試演接人或採樣只能一次，保留職業與研究',()=>{
  assert.equal(frontierStories.length,30);assert.equal(frontierJobs.length,10);assert.equal(frontierPerks.length,10);
  for(const [id,story] of frontierStories.entries()){
    const s=horizonTrial();s.floor.frontierSeed=id;
    assert.notEqual(story[2],story[3]);assert.equal(frontierSite(s).id,id);
    assert.ok(frontierAction(s,'aid-'+id+'-21',write));
    assert.equal(frontierPerson(s.home,4).job,frontierJobs[id%10][1]);
    assert.equal(frontierAction(s,'sample-'+id+'-21',write),'');
    assert.equal(s.home.residents,4);
  }
  const s=horizonTrial();assert.ok(frontierAction(s,'sample-11-21',write));
  assert.deepEqual(roundTrip(s).home.frontier.goods,[12,16,12]);
  assert.equal(s.home.research,14);assert.equal(s.home.residents,3);
  assert.equal(frontierAction(s,'reply-21',write),'');
});
test('每五樓依主街紀錄點亮三柱，其他地圖進度不代打，不能提前結算',()=>{
  const s=horizonTrial();assert.ok(revisitFloor(s,20,write));step(s,{},1.3);
  s.home.frontier.logs=s.home.frontier.logs.filter(l=>l.n!==20);
  s.floor.seen=1550;s.floor.frontierSeed=22;
  for(const [i,x] of [0,405,805,1275].entries()){
    s.floor.frontierProgress=x;assert.equal(frontierSite(s).stage,i);
    if(i!==3)assert.equal(frontierAction(s,'sample-22-20',write),'');
  }
  assert.ok(frontierAction(s,'sample-22-20',write));
  assert.equal(s.home.frontier.goods[2],20);
});
test('特殊層的第二柱可折返，依世界接受播種、點火或跳躍',()=>{
  for(const [k,key] of ['down','attack','jump'].entries()){
    const s=horizonTrial();assert.ok(revisitFloor(s,20,write));step(s,{},1.3);
    s.home.frontier.logs=[];s.floor.frontierSeed=k*10;
    s.hero.x=406;assert.ok(scanFrontier(s,{}));
    s.hero.x=1280;assert.equal(scanFrontier(s,{[key]:true}),'');
    s.hero.x=810;assert.equal(scanFrontier(s,{}),'');
    assert.ok(scanFrontier(s,{[key]:true}));assert.equal(frontierSite(s).stage,2);
    s.hero.x=1280;assert.ok(scanFrontier(s,{}));assert.equal(frontierSite(s).ready,true);
    assert.equal(scanFrontier(s,{}),'');
  }
});
test('航誌回訪沿用場景且不增產，親訪與派隊互斥，下一個新站才結算',()=>{
  const s=horizonTrial();assert.ok(frontierAction(s,'aid-11-21',write));
  assert.ok(revisitFloor(s,19,write));step(s,{},1.3);
  assert.equal(s.floor.n,19);assert.equal(s.home.frontier.turn,3);
  assert.ok(frontierAction(s,'reply-19',write));assert.equal(s.home.elevatorCoins,1000);
  assert.equal(s.home.frontier.goods[1],21);
  assert.ok(revisitFloor(s,21,write));step(s,{},1.3);
  assert.equal(frontierSite(s).log.person,4);
  assert.equal(frontierAction(s,'reply-19',write),'');
  assert.equal(frontierAction(s,'reply-20',write),'');
  step(s,{next:true},.02,()=>{},()=>.37);step(s,{},1.3);
  assert.equal(s.floor.n,22);assert.equal(s.home.frontier.turn,4);assert.equal(s.home.frontier.goods[2],14);
  assert.ok(frontierAction(s,'reply-20',write));assert.equal(s.home.elevatorCoins,990);
  assert.equal(frontierAction(roundTrip(s),'reply-20',write),'');
});
test('電梯加蓋保留舊物件，居民不重複排班，星燈家園和樓層互斥',()=>{
  const s=horizonTrial(),before=structuredClone(s),c=s.elevator;
  assert.equal(frontierAction(s,'upper',()=>false),'');assert.deepEqual(s,before);
  assert.ok(frontierAction(s,'upper',write));assert.equal(c.decks.length,2);
  assert.ok(frontierAction(s,'work-2-1-2',write));assert.equal(s.home.frontier.staff.length,1);
  const o=s.home.outpost=emptyPost();o.lots[0]='bed';o.stored.bed=0;o.lots[1]='bench';
  assert.equal(campAction(s,'duty-1-gear',0,write),'');assert.ok(frontierAction(s,'rest-2',write));
  assert.ok(campAction(s,'duty-1-gear',0,write));assert.equal(frontierAction(s,'work-0-1-0',write),'');
  assert.equal(frontierAction(s,'work-3-3-1',write),'');assert.ok(write(s));
});
test('跨界研究可完成 15 項，升級費用與收成只結算一次',()=>{
  const s=horizonTrial();s.home.research=100;s.home.frontier.goods.fill(100);
  for(let k=0;k<3;k++)for(let i=0;i<5;i++){
    const cmd='study-'+k+'-'+i;
    assert.ok(frontierAction(s,cmd,write));assert.equal(frontierAction(s,cmd,write),'');
  }
  const v=s.home.frontier;assert.deepEqual(v.goods,[56,56,56]);assert.equal(s.home.research,43);
  assert.equal(frontierYield(s.home,v.staff[0]),6);
  assert.equal(frontierArrival(s,false),'');assert.equal(v.turn,3);
  frontierArrival(s,true);assert.equal(v.goods[2],62);assert.equal(s.home.research,44);
  frontierArrival(s,true);frontierArrival(s,true);assert.equal(v.goods[2],76);
  assert.ok(write(s));v.tech[0]=6;assert.equal(validFrontier(s.home),false);
});
test('商隊委託每航段三筆，重送、資金不足及存檔失敗無副作用',()=>{
  const s=horizonTrial();assert.equal(frontierDeal(s,0).premium,true);
  for(let i=0;i<3;i++)assert.ok(frontierAction(s,'order-0-'+i,write));
  assert.equal(frontierAction(s,'order-0-3',write),'');assert.equal(s.home.elevatorCoins,1090);
  const old=structuredClone(s.home);assert.equal(frontierAction(s,'buy-0',()=>false),'');assert.deepEqual(old,s.home);
  frontierArrival(s,true);assert.equal(s.home.frontier.orders,0);
  s.home.elevatorCoins=0;assert.equal(frontierAction(s,'buy-0',write),'');
});
test('物品名稱篩選同步搜尋兩側，不改庫存。第 3、10 章提示與回顧可找到',()=>{
  const s=horizonTrial(),old=structuredClone(s),view={query:'零件',chest:99};
  const html=bagPanel(s,()=>'',view);assert.match(html,/data-item="gear"/);assert.doesNotMatch(html,/data-item="wood"/);
  assert.equal(view.chest,0);assert.deepEqual(s,old);
  const lesson=id=>floorCourses.flatMap(c=>c.steps).find(t=>t.id===id);
  const pack=lesson('pack'),haven=lesson('haven');
  for(const t of [pack.text,errandStories[3].ask,noteAction(s,pack).line])assert.match(t,/搜尋/);
  for(const t of [haven.text,errandStories[10].end,noteAction(s,haven).line])assert.ok(t.includes(horizonHint));
});
