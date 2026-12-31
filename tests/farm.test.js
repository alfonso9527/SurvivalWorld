import test from 'node:test';
import assert from 'node:assert/strict';
import { fieldTrial } from '../src/disaster-trial.js';
import { STEP, BASE, GATE } from '../src/data.js';
import { step, successor, start } from '../src/game.js';
import { travelBenefits } from '../src/disaster.js';
import { menuCommand } from '../src/menus.js';
import { prepareRecreation } from '../src/routes.js';
import { happinessGroups } from '../src/happiness.js';
import { putAway, BAY, layouts, reshape, widths, DECK, arrange, deckLeft } from '../src/building.js';
import { quote } from '../src/workshop.js';
import { advanceFarm, farmSpace, validFarm, farmCapacity } from '../src/farm.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';

function reload(s) {
  const db=trialStore(),open=()=>storage(()=>db,assert.fail);
  assert.ok(open().write(s));
  const copy=open().read();
  assert.deepEqual(copy,s);
  return copy;
}
function tick(s,input={},frames=1) {
  for(let i=0;i<frames;i++) step(s,input,STEP,()=>{},()=>.25);
}
// 每間放一件不同家具，五類各取四種，之後沿用滿分布置。
function furnish(s) {
  const c=s.elevator,i=c.tier;
  if(i>=20) return;
  const type=happinessGroups[i%5].types[Math.floor(i/5)];
  s.home.packed.push({type,id:'布置-'+type,x:0});
  const row=i%2?0:c.decks.length;
  assert.ok(arrange(s,'packed',s.home.packed.length-1,deckLeft(c,row)+BAY/2,row*DECK));
}
test('向上和向左各擴建 30 次，材料逐次核扣，能在高層行走、擺放與讀檔',()=>{
  const s=fieldTrial('outbreak'),c=s.elevator;
  for(let i=0;i<60;i++) {
    furnish(s);
    const cmd=i%2?'upper':'make-tier';
    Object.assign(s.home,{gear:i+1,wood:2});
    assert.equal(menuCommand(s,cmd),'');
    assert.equal(c.tier,i);
    assert.deepEqual(quote(s,'tier').cost,{wood:2,gear:i+2});
    s.home.gear++;
    assert.ok(menuCommand(s,cmd));
    assert.equal(s.home.gear+s.home.wood,0);
  }
  reload(s);
  s.home.store=1;
  while(c.items.length) assert.ok(putAway(s,0));
  assert.equal(widths(c)[0],31);
  assert.equal(c.decks.length,30);
  assert.ok(reshape(s,[31,20,10]));
  assert.ok(reshape(s,[...Array(61).fill(1)]));
  s.hero.y=BASE-59*DECK;
  tick(s,{jump:true});tick(s,{},80);
  assert.equal(s.hero.y,BASE-60*DECK);
  s.home.packed.push({type:'box',x:20,id:'高樓'});
  assert.ok(arrange(s,'packed',s.home.packed.length-1,100,60*DECK));
  assert.ok(!reshape(s,[61]));
  reload(s);
});
test('萬間電梯重排不窮舉，最左邊界能放家具，上層不可比下層寬',()=>{
  const s=fieldTrial('outbreak'),c=s.elevator;
  c.tier=9999;
  assert.ok(layouts(10000).length<10);
  assert.ok(menuCommand(s,'farm-build-pen-0:9999'));
  assert.ok(reshape(s,[6000,3000,1000]));
  assert.deepEqual(s.home.farmSites,{'2:999':{pen:true}});
  for(const plan of [[4000,6000],[9999],[10000,0],[9000.5,999.5]]) assert.ok(!reshape(s,plan));
  s.home.packed.push({type:'box',x:0,id:'左端'});
  assert.ok(arrange(s,'packed',0,deckLeft(c)+60,0));
  reload(s);
});
function expandCabin(s,cmd='make-tier') {
  const type=['box','radio','plant'][s.elevator.tier];
  s.home.packed.push({type,id:'主艙-'+type,x:0});
  assert.ok(arrange(s,'packed',s.home.packed.length-1,45+50*s.elevator.tier,0));
  Object.assign(s.home,quote(s,'tier').cost);
  assert.ok(menuCommand(s,cmd));
  assert.equal(s.home.wood+s.home.gear,0);
}
test('主艙不得施工，擴建預設留空，兩種設施分別解鎖且不可重建',()=>{
  let s=fieldTrial('outbreak');
  s.home.food=3;
  const locked=()=>{
    for(const kind of ['mint','carrot','hen','fish']) for(const suffix of ['','-all'])
      assert.equal(menuCommand(s,'farm-start-'+kind+suffix),'');
    assert.equal(s.home.food,3);
    assert.equal(s.home.farm,undefined);
  };
  for(const key of ['0:0','0:1','1:0','-1:1','00:1','1:0-all']) assert.ok(!menuCommand(s,'farm-build-plot-'+key));
  locked();
  expandCabin(s);
  s=reload(s);
  locked();
  assert.ok(!menuCommand(s,'farm-build-plot-0:0'));
  assert.ok(!menuCommand(s,'farm-build-plot-1:0'));
  assert.ok(menuCommand(s,'farm-build-pen-0:1'));
  assert.ok(!menuCommand(s,'farm-build-pen-0:1'));
  assert.ok(!menuCommand(s,'farm-start-carrot'));
  assert.ok(menuCommand(s,'farm-start-hen-all'));
  assert.equal(s.home.food,2);
  assert.ok(!menuCommand(s,'farm-start-fish'));
  s=reload(s);
  assert.ok(menuCommand(s,'farm-build-plot-0:1'));
  assert.ok(menuCommand(s,'farm-start-mint'));
  assert.ok(!menuCommand(s,'farm-start-carrot-all'));
  assert.deepEqual(reload(s).home.farmSites,{'0:1':{pen:true,plot:true}});
});
test('先向上再向左擴建不挪動既有場地，重排保留空艙、設施與進度',()=>{
  const s=fieldTrial('outbreak');
  expandCabin(s,'upper');
  assert.ok(menuCommand(s,'farm-build-plot-1:0'));
  s.home.food=1;
  assert.ok(!menuCommand(s,'farm-start-hen'));
  assert.ok(menuCommand(s,'farm-start-carrot'));
  expandCabin(s);expandCabin(s);
  assert.deepEqual(s.home.farmSites,{'1:0':{plot:true}});
  assert.ok(menuCommand(s,'farm-build-pen-0:2'));
  assert.ok(!reshape(s,[1,3]));
  assert.ok(reshape(s,[2,2]));
  assert.deepEqual(reload(s).home.farmSites,{'1:1':{plot:true},'1:0':{pen:true}});
  assert.ok(!menuCommand(s,'farm-build-plot-1:1'));
  assert.ok(!menuCommand(s,'farm-start-mint'));
  assert.ok(reshape(s,[4]));
  assert.deepEqual(reload(s).home.farmSites,{'0:3':{plot:true},'0:2':{pen:true}});
  assert.deepEqual(s.home.farm.carrot,[0,1]);
});
test('舊檔保留成熟與成長批次，收成後須自行擴建及施工',()=>{
  const old=fieldTrial('outbreak');
  old.home.farm={carrot:[1,0],hen:[0,1,0]};
  const s=reload(old);
  assert.ok(menuCommand(s,'farm-collect-carrot'));
  assert.ok(!menuCommand(s,'farm-start-carrot'));
  advanceFarm(s.home);
  assert.ok(menuCommand(s,'farm-collect-hen'));
  assert.equal(s.home.food,5);
  assert.equal(reload(s).home.farmSites,undefined);
  expandCabin(s);
  assert.ok(!menuCommand(s,'farm-start-hen-all'));
  assert.ok(menuCommand(s,'farm-build-pen-0:1'));
  assert.ok(menuCommand(s,'farm-start-hen'));
});
test('拒絕主艙、越界、重複編號、未知設施及異常場地資料',()=>{
  const s=fieldTrial('outbreak');
  expandCabin(s);
  for(const farmSites of [null,[],{'0:0':{plot:true}},{'0:2':{plot:true}},{'1:0':{pen:true}},
    {'0:01':{plot:true}},{'0:1':{bad:true}},{'0:1':{pen:1}},{'0:1':{}},{'0:1':null}]) {
    s.home.farmSites=farmSites;
    assert.ok(!validFarm(s.home,s.elevator));
    assert.ok(!storage(()=>trialStore(),()=>{}).write(s));
  }
});
test('種植、養殖各一格，換樓途中讀檔後只成長一次，分次採收不重複',()=>{
  let s=fieldTrial('outbreak');
  expandCabin(s);
  assert.ok(menuCommand(s,'farm-build-plot-0:1'));
  assert.ok(menuCommand(s,'farm-build-pen-0:1'));
  s.home.food=1;
  assert.ok(menuCommand(s,'farm-start-carrot'));
  assert.ok(!menuCommand(s,'farm-start-mint'));
  assert.ok(menuCommand(s,'farm-start-hen'));
  assert.equal(s.home.food,0);
  assert.ok(!menuCommand(s,'farm-start-fish'));
  assert.ok(!menuCommand(s,'farm-collect-carrot'));
  tick(s,{door:true});tick(s,{},20);tick(s,{door:true});tick(s,{},20);
  assert.deepEqual(s.home.farm,{carrot:[0,1],hen:[0,0,1]});
  s.floor.stay.elapsed=s.floor.elapsed=s.floor.stay.required;
  tick(s,{next:true});assert.ok(s.travel>0);
  s=reload(s);tick(s,{},85);
  assert.deepEqual(s.home.farm,{carrot:[1,0],hen:[0,1,0]});
  s=reload(s);
  assert.ok(menuCommand(s,'farm-collect-carrot'));assert.equal(s.home.food,1);
  assert.ok(!menuCommand(s,'farm-collect-carrot'));
  assert.ok(!menuCommand(s,'farm-collect-hen'));
  travelBenefits(s,'outbreak',true);
  assert.ok(menuCommand(s,'farm-collect-hen'));assert.equal(s.home.food,5);
  assert.ok(!menuCommand(s,'farm-collect-hen'));
  reload(s);
});
test('批次播種與養殖依格數和飼料扣款，滿倉不吞產出，重排不影響進度',()=>{
  const s=fieldTrial('outbreak'),h=s.home;
  s.elevator.tier=5;h.food=2;
  for(let i=1;i<=4;i++) assert.ok(menuCommand(s,'farm-build-plot-0:'+i));
  for(let i=1;i<=3;i++) assert.ok(menuCommand(s,'farm-build-pen-0:'+i));
  assert.ok(menuCommand(s,'farm-start-mint-all'));
  assert.ok(menuCommand(s,'farm-start-fish-all'));
  assert.equal(farmSpace(h,'pen'),2);assert.equal(farmSpace(h,'plot'),4);
  assert.equal(h.food,0);
  assert.ok(!menuCommand(s,'farm-start-fish'));
  assert.ok(reshape(s,[3,3]));
  advanceFarm(h);advanceFarm(h);advanceFarm(h);
  assert.ok(menuCommand(s,'farm-collect-fish'));assert.equal(h.food,4);
  h.wood=99*11;
  assert.ok(!menuCommand(s,'farm-collect-mint'));
  h.wood=99*10;h.herb=95;
  assert.ok(menuCommand(s,'farm-collect-mint'));
  assert.equal(h.herb,99);assert.equal(h.farm.mint[0],2);
  h.wood=0;
  assert.ok(menuCommand(s,'farm-collect-mint'));assert.equal(h.herb,103);
  reload(s);
});
test('外出、旅行、死亡和首趟禁止操作，自動撤離與換角不催熟也不抹除',()=>{
  const s=fieldTrial('outbreak'),cmd='farm-start-carrot';
  const fresh=start(()=>.25);
  fresh.elevator.tier=1;
  assert.ok(!menuCommand(fresh,'farm-build-plot-0:1'));
  assert.ok(!menuCommand(fresh,cmd));
  expandCabin(s);
  assert.ok(menuCommand(s,'farm-build-plot-0:1'));
  for(const [target,key,value] of [[s.hero,'x',GATE+55],[s,'travel',1],[s,'dead',true],[s.floor,'room',0]]) {
    const prior=target[key];target[key]=value;
    assert.ok(!menuCommand(s,cmd));
    assert.ok(!menuCommand(s,'farm-build-pen-0:1'));
    target[key]=prior;
  }
  assert.ok(!s.home.farm);
  assert.ok(menuCommand(s,cmd));
  const next=prepareRecreation(s,()=>.25);
  assert.deepEqual(next.home.farm.carrot,[0,1]);
  assert.equal(farmCapacity(next.home,'plot'),1);
  tick(s,{door:true});s.floor.elapsed=s.floor.limit-STEP/2;tick(s);
  assert.ok(!s.dead);assert.equal(s.floor.n,3);assert.deepEqual(s.home.farm.carrot,[0,1]);
  s.dead='測試';successor(s,()=>.25);
  assert.equal(farmCapacity(s.home,'plot'),1);
  assert.deepEqual(s.home.farm.carrot,[0,1]);
});
test('舊檔不補農場，異常品種、進度、重複佔位都拒絕寫入',()=>{
  const s=fieldTrial('outbreak');
  assert.equal(reload(s).home.farm,undefined);
  for(const farm of [null,[],{bad:[1]},{hen:[1,2]},{carrot:[-1,0]},{carrot:[.2,0]},{carrot:[1,0],mint:[0,0,1]}]){
    s.home.farm=farm;
    assert.ok(!validFarm(s.home,s.elevator));
    assert.ok(!storage(()=>trialStore(),()=>{}).write(s));
  }
});
test('舊星狐資料留存但不擴大拾取範圍',()=>{
  const s=fieldTrial('outbreak');
  s.home.pet=true;
  s.hero.x=GATE+100;s.hero.career.branch=0;
  s.floor.loot=[{type:'food',x:s.hero.x+42,y:BASE}];
  tick(s);assert.equal(s.floor.loot.length,1);
  s.hero.x+=42;tick(s);assert.equal(s.floor.loot.length,0);
});
