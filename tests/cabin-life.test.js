import test from 'node:test';
import assert from 'node:assert/strict';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { farmTrial } from '../src/farm-trial.js';
import { advanceFarm, farmCommand, farmCapacity, validFarm } from '../src/farm.js';
import { makeFarmScene } from '../src/farm-scene.js';
import { farmBoxes } from '../assets/farm-scene.js';
import { reshape } from '../src/building.js';
import { horizonTrial } from '../src/horizon-trial.js';
import { outpostTrial } from '../src/disaster-trial.js';
import { changeLodging } from '../src/lodging.js';
import { quartersRoster, quartersRest, greetResident, lastQuarters } from '../src/quarters.js';
import { frontierAction, frontierPerson } from '../src/horizon.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';
import { campOptions } from '../src/life-events.js';

function reload(s){
  const db=trialStore(),open=()=>storage(()=>db,assert.fail);
  assert.ok(open().write(s));const result=open().read();assert.deepEqual(result,s);return result;
}
test('土地、養殖可分開移到新艙，跨層重排和存讀後仍保留原批次',()=>{
  const s=farmTrial(),initial=structuredClone(s.home.farm);
  s.elevator.tier=3;s.elevator.decks=[1];
  for(const group of ['plot','pen']) {
    assert.ok(farmCommand(s,'farm-move-'+group+'-0:1-1:0-auto'));
    assert.equal(farmCapacity(s.home,group),2);
  }
  assert.equal(s.home.farmSites['0:1'],undefined);
  assert.deepEqual(s.home.farm,initial);
  assert.ok(reshape(s,[2,2]));
  const a=reload(s),scene=makeFarmScene();
  assert.equal(scene(a.home)['1:1'].plot.id,'carrot');
  assert.equal(scene(a.home)['1:1'].pen.id,'hen');
  advanceFarm(a.home);
  assert.equal(scene(a.home)['1:1'].pen.left,1);
  assert.equal(scene(a.home)['1:1'].plot.left,0);
  assert.ok(farmCommand(a,'farm-collect-carrot'));
  assert.equal(farmCommand(a,'farm-collect-carrot'),'');
  assert.ok(farmCommand(a,'farm-start-wheat',{selected:'1:1'}));
  assert.equal(makeFarmScene()(reload(a).home)['1:1'].plot.id,'wheat');
});
test('滿艙可以交換、同艙可左右換位，保留成熟動物及加速批次',()=>{
  const s=farmTrial(),h=s.home;
  advanceFarm(h);
  assert.match(farmCommand(s,'farm-move-pen-0:1-0:2-auto'),/交換/);
  assert.ok(farmCommand(s,'farm-move-pen-0:1-0:1-left'));
  assert.equal(farmBoxes({layout:makeFarmScene()(h),align:h.farmAlign},0,1)[0].group,'pen');
  const a=reload(s),scene=makeFarmScene();
  assert.deepEqual(scene(a.home)['0:1'].pen,{id:'fish',left:0});
  assert.deepEqual(scene(a.home)['0:2'].pen,{id:'hen',left:1});
  a.home.spoiled=2;
  campOptions(a,(id,label,reason,apply)=>{if(id==='compost-mint')apply();});
  assert.deepEqual(scene(reload(a).home)['0:2'].plot,{id:'mint',left:0});
});
test('主艙、越界、未知、外出和重複搬空不改存檔，拒絕損壞定位',()=>{
  const s=farmTrial();s.elevator.tier=3;
  assert.ok(farmCommand(s,'farm-move-plot-0:1-0:3-auto'));
  const before=structuredClone(s);
  for(const tail of ['plot-0:1-0:3-auto','plot-0:3-0:0-left','plot-0:3-1:0-auto','plot-0:3-0:3-auto','x-0:3-0:1-auto'])assert.equal(farmCommand(s,'farm-move-'+tail),'');
  assert.deepEqual(s,before);
  s.hero.x=355;assert.equal(farmCommand(s,'farm-move-plot-0:3-0:1-auto'),'');
  assert.deepEqual(s.home,before.home);
  s.home.farmAlign['0:3']={pen:1};assert.equal(validFarm(s.home,s.elevator),false);
  delete s.home.farmAlign;s.home.farmPins['0:3'].plot.left=200;
  assert.equal(validFarm(s.home,s.elevator),false);
});
test('接回新居民先待安置，指定入住第二艙，不複製居民或物資',()=>{
  const s=horizonTrial();
  assert.ok(frontierAction(s,'aid-11-21',()=>true));
  assert.deepEqual(quartersRoster(s.home,0),[]);
  for(const cmd of ['open-1','open-2','move-4-1']) assert.ok(changeLodging(s,cmd,()=>true));
  const a=reload(s),before=structuredClone(a.home);
  assert.equal(lastQuarters(a.home),1);
  const [p]=quartersRoster(a.home,1);
  assert.equal(p.id,4);assert.equal(p.name,frontierPerson(a.home,4).name);
  assert.ok(greetResident(p));assert.deepEqual(a.home,before);
  assert.deepEqual(quartersRoster(a.home,2),[]);
  assert.deepEqual(quartersRoster({},0),[]);
  assert.deepEqual(quartersRoster({residents:3000000},999999),[]);
});
test('航站和星燈值班有床位，下班寫入失敗、艙外操作和連點不改工作',()=>{
  for(const s of [horizonTrial(),outpostTrial()]){
    s.elevator.tier=Math.max(1,s.elevator.tier);
    for(const cmd of ['open-1','move-1-0']) assert.ok(changeLodging(s,cmd,()=>true));
    const before=structuredClone(s.home),read=()=>quartersRoster(s.home,0)[0];
    assert.ok(read().duty);assert.equal(greetResident(read()),'');
    assert.equal(quartersRest(s,0,1,()=>false),'');
    const x=s.hero.x;s.hero.x=400;assert.equal(quartersRest(s,0,1,assert.fail),'');s.hero.x=x;
    assert.deepEqual(s.home,before);
    assert.ok(quartersRest(s,0,1,()=>true));
    assert.equal(quartersRoster(reload(s).home,0)[0].duty,'');
    assert.ok(greetResident(read()));assert.equal(quartersRest(s,0,1,assert.fail),'');
  }
});
test('前十層筆記與回顧都說明搬移與生活艙',()=>{
  const s=farmTrial(),steps=floorCourses.flatMap(f=>f.steps);
  for(const [id,pattern] of [['farm',/搬移/],['navigation',/自動進門.*普攻反擊/],['haven',/好友.*私聊.*傳送.*開放共闖.*一起闖關.*切換分頁不會暫停.*背包.*技能.*多人選單.*救援.*星門/]]){
    const step=steps.find(t=>t.id===id);
    for(const line of [step.text,noteAction(s,step).line]) assert.match(line,pattern);
  }
});
test('農牧搬移未儲存時保留原位，重試只寫入一次',()=>{
  const s=farmTrial(),before=structuredClone(s),cmd='farm-move-pen-0:1-0:2-auto';
  assert.match(farmCommand(s,cmd,{write:()=>false}),/儲存失敗/);
  assert.deepEqual(s,before);
  let writes=0;
  assert.match(farmCommand(s,cmd,{write:next=>{writes++;reload(next);return true;}}),/交換/);
  assert.equal(writes,1);
  assert.equal(makeFarmScene()(s.home)['0:2'].pen.id,'hen');
});
