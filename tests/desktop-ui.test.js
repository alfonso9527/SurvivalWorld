import test from 'node:test';
import assert from 'node:assert/strict';
import { deviceProfile, exchangeKey, useKeyMap, gameKey, mappedKey } from '../src/action-keys.js';
import { input } from '../src/controls.js';
import { courseTrial } from '../src/course-trial.js';
import { gearContrast, toggleGear } from '../src/equipment.js';
import { visibleStock } from '../src/inventory-ui.js';
import { bufferedSlot, handleKeys, releaseBuffer } from '../src/handling.js';
import { eat } from '../src/game.js';
import { coopKeys, heldCoop } from '../src/coop-net.js';
import { floorCourses } from '../src/course-data.js';
import { lessonFor } from '../src/field-guide.js';

test('配鍵衝突交換，原鍵解除，Esc 保留，讀檔不接受重複指派',()=>{
  const {keys}=deviceProfile();
  assert.ok(exchangeKey(keys,'KeyB','KeyG'));
  assert.equal(keys.KeyG,'KeyB');
  assert.ok(exchangeKey(keys,'KeyJ','BracketLeft'));
  assert.equal(exchangeKey(keys,'Space','Escape'),false);
  useKeyMap(keys);
  try{
    assert.equal(gameKey({code:'KeyJ'}),'');
    assert.equal(gameKey({code:'KeyG'}),'KeyB');
    assert.equal(mappedKey('KeyJ'),'[');
    assert.deepEqual(deviceProfile({keys}).keys,keys);
    keys.KeyG=keys.KeyB;
    assert.deepEqual(deviceProfile({keys}).keys,deviceProfile().keys);
  }finally{useKeyMap({});}
});

test('三頁快捷列和視窗位置可復原，非法格子與位置回到預設',()=>{
  const saved={belt:['water','__proto__'],pos:{inventory:[-1,2],gear:[0,Infinity]},tab:2};
  const p=deviceProfile(saved,k=>k==='water');
  assert.deepEqual(p.pos,{inventory:[0,1]});
  assert.equal(p.tab,2);
  assert.equal(p.belt.length,12);
  assert.deepEqual(p.belt.slice(0,2),['water','food']);
  assert.equal(deviceProfile({tab:3}).tab,0);
});

test('一般切窗只保留按住的方向，放鍵、失焦與輸入框不殘留動作',()=>{
  const events={};
  globalThis.window={addEventListener:(k,f)=>{events[k]=f;}};
  globalThis.document={querySelectorAll:()=>[]};
  try{
    const pad=input(()=>{},()=>true,{unlock(){}});
    const press=(code,field=false)=>events.keydown({code,preventDefault(){},target:{closest:()=>field}});
    press('KeyD');press('KeyJ');pad.clear(true);
    const x=pad.poll();assert.equal(x.axis,1);assert.equal(x.attack,false);
    events.keyup({code:'KeyD'});assert.equal(pad.poll().axis,0);
    press('KeyA',true);assert.equal(pad.poll().axis,0);
    press('KeyA');events.blur({});assert.equal(pad.poll().axis,0);
  }finally{delete globalThis.window;delete globalThis.document;}
});

test('藥包快捷鍵不消耗罐頭，共闖只傳一次',()=>{
  const s=courseTrial(6),p=s.hero;
  p.hp=2;p.food=2;p.kits=1;
  const key=coopKeys({onlyKit:true,eat:true});
  assert.ok(key.onlyKit && key.eat);
  assert.equal(heldCoop(key).onlyKit,undefined);
  eat(s,()=>{},key.onlyKit);eat(s,()=>{},key.onlyKit);
  assert.deepEqual([p.hp,p.food,p.kits],[47,2,0]);
});

test('雙窗試演獨立，換裝比較計入拆套損失且不改角色生命和物品',()=>{
  const p=courseTrial(6,true).hero;
  assert.ok(!courseTrial(6).hero.owned.hammer);
  assert.match(gearContrast(p,'hammer'),/普攻 -1.*拆障傷害 \+2/);
  const ids=['r0clockweapon','r0clockbody'];
  p.raidGear={owned:ids,wear:{}};
  for(const id of ids)assert.ok(toggleGear(p,id));
  const before=structuredClone(p);
  assert.match(gearContrast(p,'hammer'),/冷卻縮減 -8%/);
  assert.match(gearContrast(p,ids[0]),/目前穿戴/);
  assert.deepEqual(p,before);
});

test('整理與篩選共用原堆疊，不改倉庫順序或總量',()=>{
  const stock=new Map([['wood',242],['water',4],['blade',1],['food',5]]);
  const before=[...stock];
  assert.deepEqual([...visibleStock(stock,{sorted:true}).keys()],['food','water','blade','wood']);
  assert.deepEqual([...visibleStock(stock,{category:1,query:'水'})],[['water',4]]);
  assert.deepEqual([...stock],before);
});

test('技能冷卻最後 150 ms 僅保留一次，切招、互動或逾時取消',()=>{
  const h={};
  const tryKey=(slot,cd,key='a',block=false,dt=.03)=>bufferedSlot(h,slot,dt,()=>key,()=>cd,block);
  assert.equal(tryKey(0,.15),-1);assert.equal(tryKey(-1,.04),-1);
  assert.equal(tryKey(-1,0),0);assert.equal(tryKey(-1,0),-1);
  for(const args of [[-1,0,'b'],[-1,0,'a',true],[-1,0,'a',false,.21]]){
    tryKey(1,.1);assert.equal(tryKey(...args),-1);assert.equal(tryKey(-1,0),-1);
  }
  tryKey(1,.3);assert.equal(tryKey(-1,0),-1);
  tryKey(0,.1);tryKey(1,.1);assert.equal(tryKey(-1,0),1);
});

test('短按普攻補接不穿越場景或失焦',()=>{
  const p={},a={};
  function press(area,swing,attackStart=false){
    p.swing=swing;
    return !!handleKeys(p,area,{attackStart},.016,true,true).i.attack;
  }
  press(a,.1,true);assert.ok(press(a,0));assert.ok(!press(a,0));
  press(a,.1,true);assert.ok(!press({},0));
  press(a,.1,true);releaseBuffer(p);assert.ok(!press(a,0));
});

test('前十層保留技能、背包和裝備入口，筆記能找到配鍵及釘選',()=>{
  const note=id=>floorCourses.flatMap(f=>f.steps).find(s=>s.id===id).text;
  assert.match(note('keys'),/配鍵/);assert.match(note('pack'),/雙窗/);assert.match(note('gear'),/雙擊/);
  assert.match(lessonFor('arts').hint,/拖招式/);assert.match(lessonFor('inventory').hint,/釘選/);
});
