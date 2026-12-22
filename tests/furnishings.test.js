import test from 'node:test';
import assert from 'node:assert/strict';
import { furnishings } from '../src/furnishings.js';
import { drawFurnishing } from '../assets/furnishings.js';
import { furnitureTrial } from '../src/living-trial.js';
import { trialStore } from '../src/contract-trial.js';
import { contextAction, contextTarget } from '../src/living.js';
import { inspectPanel } from '../src/living-ui.js';
import { floorState, GOODS, STEP } from '../src/data.js';
import { travelWorlds, mapRandom } from '../src/destinations.js';
import { nearestItem, step, start } from '../src/game.js';
import { storage } from '../src/save.js';
import { arrange } from '../src/building.js';
import { pack, salvage } from '../src/workshop.js';
import { portal, interact } from '../src/expedition.js';

const fresh=o=>Object.hasOwn(furnishings,o.type);
const use=(s,cmd)=>contextAction(s,cmd,()=>true);
const lift=s=>step(s,{moveItem:true},STEP,()=>{},()=>.5);
const inspect=s=>inspectPanel(s,{sectionTitle:x=>x,action:x=>x,intro:x=>x,entry:x=>x});
function reload(s) {
  const db=trialStore();
  assert.ok(storage(()=>db,assert.fail).write(s));
  return storage(()=>db,assert.fail).read();
}

test('八個世界按區域放置家具，避開門、路障及既有物件，保留首趟和商街',()=>{
  const kinds=new Set();
  for(const {id} of travelWorlds) for(let i=0;i<12;i++) {
    const f=floorState(2+i,mapRandom(i),{destination:{id,visit:2,region:i%3+1}});
    const ids=new Set();
    for(const a of [f,...f.rooms]) {
      const list=a.objects.filter(fresh);
      assert.equal(list.length,a===f?18:a.right-a.left<1000?1:2);
      for(const o of list) {
        assert.ok(!ids.has(o.id));ids.add(o.id);kinds.add(o.type);
        for(const b of a.objects) if(o!==b) assert.ok(Math.abs(b.x-o.x)>=(GOODS[b.type].w+GOODS[o.type].w)/2+2);
        for(const b of a.blocks) assert.ok(Math.abs(b.x-o.x)>(b.w+GOODS[o.type].w)/2);
        for(const b of a.sites) assert.ok(Math.abs(b.x-o.x)>42);
      }
    }
  }
  assert.equal(kinds.size,24);
  assert.ok(!start().floor.objects.some(fresh));
  assert.ok(!floorState(2,mapRandom(2),{tutorial:true}).objects.some(fresh));
  assert.ok(!floorState(11).objects.some(fresh));
});

test('逐件搜索、搬起、落地、收納、讀檔、自由建造與拆解，資源不重複結算',()=>{
  for(const [type,d] of Object.entries(furnishings)) {
    let s=furnitureTrial();
    const o=s.floor.objects.find(b=>b.type===type);
    s.hero.x=o.x;
    assert.equal(nearestItem(s),o);
    assert.match(inspect(s),/site-lift/);
    assert.ok(use(s,'search'),type);
    lift(s);assert.equal(s.hero.carry.id,o.id);
    s=reload(s);
    lift(s);assert.equal(use(s,'search'),'');
    lift(s);s.hero.x=130;
    assert.ok(pack(s));s=reload(s);
    assert.ok(arrange(s,'packed',0,130,0));
    s=reload(s);
    assert.equal(contextTarget(s).o.id,o.id);
    assert.ok(inspect(s).includes(d.relax?'site-relax':'tab-'+d.page));
    lift(s);s.hero.x=o.x;lift(s);
    assert.equal(use(s,'search'),'');
    lift(s);
    const key=d.wood?'wood':'gear',before=s.hero[key];
    assert.ok(salvage(s));assert.ok(s.hero[key]>before);
    assert.equal(s.hero.carry,null);
  }
});

test('側室的醫藥櫃可帶出門，放進電梯後保留原編號',()=>{
  const s=furnitureTrial(),f=s.floor,r=f.rooms[0];
  f.room=0;
  const o=r.objects.find(b=>b.type==='medicine');
  s.hero.x=o.x;lift(s);s.hero.x=r.center;
  interact(s,portal(s),()=>{});
  assert.equal(f.room,-1);assert.equal(s.hero.carry.id,o.id);
  s.hero.x=130;lift(s);
  assert.equal(reload(s).elevator.items[0].id,o.id);
});

test('休閒家具共用每層一次，滿值和寫入失敗不占用機會，換層恢復',()=>{
  let s=furnitureTrial();
  lift(s);s.hero.x=130;lift(s);
  s.hero.needs.mood=100;assert.equal(use(s,'relax'),'');
  s.hero.needs.mood=98;
  assert.equal(contextAction(s,'relax',()=>false),'');
  assert.equal(s.hero.needs.mood,98);assert.ok(!s.floor.relaxed);
  assert.match(use(s,'relax'),/心情 \+2/);
  s=reload(s);s.hero.needs.mood=50;
  s.elevator.items.push({type:'tv',x:48,id:'試用'});s.hero.x=48;
  assert.equal(use(s,'relax'),'');
  s.floor=floorState(3,mapRandom(3));
  assert.ok(use(s,'relax'));assert.equal(s.hero.needs.mood,55);
});

test('既有樓層無新增家具和放鬆紀錄，讀檔保留原地圖',()=>{
  const s=furnitureTrial();
  s.floor=floorState(2,mapRandom(2));
  for(const a of [s.floor,...s.floor.rooms]) a.objects=a.objects.filter(o=>!fresh(o));
  const next=reload(s);
  assert.deepEqual(next.floor.objects,s.floor.objects);
  assert.deepEqual(next.floor.rooms,s.floor.rooms);
  assert.equal(next.floor.relaxed,undefined);
});

test('每種家具都有獨立繪製，畫面在對應尺寸內且平衡畫布狀態',()=>{
  const designs=new Set();
  for(const [type,{w,h}] of Object.entries(furnishings)) {
    const pixels=[];
    let depth=0;
    const c={save(){depth++;},restore(){depth--;},translate(){},beginPath(){},lineTo(){},closePath(){},fill(){},
      fillRect(x,y,a,b){assert.ok(x>=0 && y>=0 && x+a<=w && y+b<=h,type);pixels.push([x,y,a,b,this.fillStyle]);}};
    drawFurnishing(c,type,100,264,1);
    assert.equal(depth,0);assert.ok(pixels.length>5,type);
    designs.add(JSON.stringify(pixels));
  }
  assert.equal(designs.size,24);
});
