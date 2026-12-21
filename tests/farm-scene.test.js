import test from 'node:test';
import assert from 'node:assert/strict';
import { farmTrial } from '../src/farm-trial.js';
import { makeFarmScene } from '../src/farm-scene.js';
import { farmCommand, advanceFarm } from '../src/farm.js';
import { extension } from '../assets/world.js';
import { upstairs } from '../assets/powers.js';
import { DECK } from '../src/building.js';
import { BASE } from '../src/data.js';
import { drawFarmBay, drawFarmTile, farmPainter, farmFootprints } from '../assets/farm-scene.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { travelBenefits } from '../src/disaster.js';

test('農牧試演從幼苗、雛雞及魚苗開始，兩趟後皆可收成，畫面不寫入存檔',()=>{
  const s=farmTrial(),scene=makeFarmScene(),before=structuredClone(s);
  const start=scene(s.home);
  assert.deepEqual(start['0:1'],{plot:{id:'carrot',left:1},pen:{id:'hen',left:2}});
  assert.deepEqual(start['0:2'],{plot:{id:'mint',left:2},pen:{id:'fish',left:1}});
  assert.deepEqual(s,before);
  travelBenefits(s,'outbreak',false);
  assert.equal(scene(s.home),start);
  travelBenefits(s,'outbreak',true);
  const next=scene(s.home);
  assert.equal(next['0:1'].plot.left,0);assert.equal(next['0:2'].pen.left,0);
  assert.equal(next['0:1'].pen.left,1);assert.equal(next['0:2'].plot.left,1);
  travelBenefits(s,'outbreak',true);
  const ready=scene(s.home);
  assert.equal(ready['0:1'].plot,next['0:1'].plot);
  assert.equal(ready['0:1'].pen.left+ready['0:2'].plot.left,0);
  const db=trialStore(),store=storage(()=>db,assert.fail);
  assert.ok(store.write(s));assert.deepEqual(makeFarmScene()(store.read().home),ready);
  assert.ok(farmCommand(s,'farm-collect-carrot'));
  assert.deepEqual(scene(s.home)['0:1'].plot,{});
});
test('只有已建設的場地顯示，優先在所選空格播放，連續兩批同品種分開成熟',()=>{
  const s=farmTrial(),scene=makeFarmScene();
  delete s.home.farm;delete s.home.farmSites['0:1'].pen;
  assert.deepEqual(scene(s.home)['0:1'],{plot:{}});
  assert.ok(farmCommand(s,'farm-start-mint'));
  assert.equal(scene(s.home,'0:2')['0:2'].plot.left,2);
  advanceFarm(s.home);
  assert.equal(scene(s.home)['0:2'].plot.left,1);
  s.home=structuredClone(s.home);
  assert.ok(farmCommand(s,'farm-start-mint'));
  assert.equal(scene(s.home)['0:1'].plot.left,2);
  advanceFarm(s.home);
  const next=scene(s.home);
  assert.equal(next['0:2'].plot.left,0);
  assert.equal(next['0:1'].plot.left,1);
  assert.deepEqual(scene({farm:{mint:[9999,0,0]}}),{});
});
function brush(){
  const marks=[];
  return {marks,fillRect(...args){marks.push([this.fillStyle,...args]);},save(){},restore(){},
    translate(x,y){marks.push(['移動',x,y]);},scale(x,y){marks.push(['縮放',x,y]);},
    fillText(){},createRadialGradient(){return {addColorStop(){}};},
    createLinearGradient(){return {addColorStop(){}};}};
}
test('四種作物與動物有不同成長及待機畫格，成熟燈號只亮在剩餘零趟時',()=>{
  for(const [id,left,group] of [['carrot',1,'plot'],['mint',2,'plot'],['hen',2,'pen'],['fish',1,'pen']]){
    function frame(left,time,age) {
      const c=brush();
      drawFarmTile(c,group,{id,left},time,age);
      assert.equal(c.marks.some(m=>m[0]==='#92ff9d'),left===0);
      return JSON.stringify(c.marks);
    }
    assert.notEqual(frame(left,.2,3),frame(left,1.8,3));
    assert.notEqual(frame(left,.2,3),frame(0,.2,3));
    assert.notEqual(frame(0,.2,0),frame(0,.2,3));
    if(left===2) assert.notEqual(frame(left,.2,3),frame(1,.2,3));
  }
});
test('只畫鏡頭要求的艙，首次進入才播放成長，暫停重畫不推進',()=>{
  const site={plot:{id:'carrot',left:1}};
  const scene={layout:{'3:0':site},time:30,paint:farmPainter()};
  const draw=()=>{const c=brush();drawFarmBay(c,scene,3,0,134);return c.marks;};
  assert.ok(!drawFarmBay(brush(),scene,0,0,134));
  const first=draw();
  assert.deepEqual(first,draw());
  scene.time+=1;
  assert.notDeepEqual(first,draw());
  assert.deepEqual(site,{plot:{id:'carrot',left:1}});
});
test('土畦和養殖場的底座貼齊底層與各層樓板',()=>{
  const c=brush(),floors=[],h={tier:3,decks:[1,1],items:[]};
  const scene={layout:{'0:1':{plot:{},pen:{}},'1:0':{pen:{}},'2:0':{plot:{}}},time:0,
    paint(ctx,group){
      const [, ,ground]=ctx.marks.filter(m=>m[0]==='移動').at(-2);
      const [, ,offset]=ctx.marks.filter(m=>m[0]==='移動').at(-1);
      const [, ,y,,height]=ctx.marks.at(-2);
      assert.equal(offset+y+height,0);
      floors.push([group,ground]);
    }};
  extension(c,h,-170,640,scene);
  upstairs(c,h,-170,640,DECK,scene);
  assert.deepEqual(floors,[['plot',BASE],['pen',BASE],['pen',BASE-DECK],['plot',BASE-2*DECK]]);
});
test('農牧設施避開同層家具，不移動家具或占用鄰艙',()=>{
  const item=Object.freeze({type:'fridge',x:-70}),clear=farmFootprints(0,1,[],2);
  const [a,b]=farmFootprints(0,1,[item],2);
  assert.ok(a.x>=-150 && a.x+a.width<=-91 && b.x>=-49 && b.x+b.width<=10);
  assert.deepEqual(farmFootprints(0,1,[{...item,rise:DECK}],2),clear);
  assert.deepEqual(farmFootprints(0,1,[{...item,rise:60}],2),clear);
  assert.deepEqual(farmFootprints(0,1,[item,{...item,x:-120},{...item,x:-20}],2),clear);
});
