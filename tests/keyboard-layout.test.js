import test from 'node:test';
import assert from 'node:assert/strict';
import { keyboardBoard, keyboardLayout } from '../src/keyboard-layout.js';
import { deviceProfile, exchangeKey, deckGroups, allowedCode, gameKey, useKeyMap } from '../src/action-keys.js';
import { floorCourses } from '../src/course-data.js';

const all=keyboardLayout.flat().map(k=>k.code);
test('完整 104 鍵的鍵帽不重疊，含功能列、六鍵區、方向與數字區',()=>{
  assert.equal(all.length,104);
  assert.equal(new Set(all).size,104);
  keyboardLayout.forEach((section,i)=>{
    const used=new Set();
    for(const {code,x,y,width,height} of section){
      assert.ok(x>=1 && x+width-1<=[60,12,16][i] && y>=1 && y+height<=7,code);
      for(let u=x;u<x+width;u++)for(let v=y;v<y+height;v++){
        const cell=u+'-'+v;
        assert.ok(!used.has(cell),code);used.add(cell);
      }
    }
  });
  for(const code of ['F12','ArrowDown','PageDown','NumpadEnter','Backslash','Space'])assert.ok(all.includes(code));
});
test('預設每個動作都能在圖上選取，系統鍵和固定職業副鍵不可被覆蓋',()=>{
  const {keys}=deviceProfile();
  const html=keyboardBoard(keys,{});
  assert.equal((html.match(/data-code="/g)||[]).length,104);
  for(const [,group] of deckGroups)for(const code of Object.keys(group)){
    assert.ok(allowedCode(code)&&all.includes(code));
    assert.equal(html.split('data-remap="'+code+'"').length,2);
  }
  for(const code of ['Escape','Tab','F5','F11','ControlLeft','Numpad5','Numpad0','PrintScreen']){
    assert.equal(exchangeKey(keys,'KeyB',code),false);
  }
  assert.deepEqual(keys,deviceProfile().keys);
});
test('拖到空白標點、導航或數字鍵再交換，重載後所有舊動作仍在',()=>{
  const {keys}=deviceProfile();
  for(const target of ['Period','Home','Numpad9','NumpadAdd','Delete','PageUp','KeyB']){
    const old=keys.KeyK;
    assert.ok(exchangeKey(keys,'KeyK',target));
    assert.deepEqual(deviceProfile({keys}).keys,keys);
    assert.equal(new Set(Object.values(keys)).size,Object.keys(keys).length);
    useKeyMap(keys);
    try{
      assert.equal(gameKey({code:target}),'KeyK');
      // 未綁定的標點可保留實體代碼，但不能再派發任何遊戲動作。
      const previous=gameKey({code:old});
      if(target==='KeyB')assert.equal(previous,'KeyB');
      else assert.equal(Object.hasOwn(keys,previous),false);
    }finally{useKeyMap({});}
  }
});
test('鍵帽跟隨招式與道具，鍵盤圖提供給第二層生存筆記',()=>{
  const {keys}=deviceProfile();
  exchangeKey(keys,'KeyJ','KeyG');
  const view=keyboardBoard(keys,{KeyJ:{label:'三連劍'},F1:{label:'飲用水'}});
  assert.match(view,/data-code="KeyG"[^>]+data-remap="KeyJ"[^>]+三連劍/);
  assert.match(view,/F1 · 飲用水/);
  assert.match(floorCourses.find(c=>c.n===2).steps.find(s=>s.id==='keys').text,/鍵盤.*復原/);
});
