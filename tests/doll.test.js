import test from 'node:test';
import assert from 'node:assert/strict';
import { chinHeight, dollHeight, dollLayout, makeDollHead } from '../assets/doll.js';
import { fabrics } from '../assets/fashion.js';
import { GOODS } from '../src/data.js';
import { outfits } from '../src/fashion.js';

const hats=['',...outfits.map(o=>o.id)];

// 記錄整數畫素中最上面的一列。頭飾的局部鏡像只有水平方向，不改變列高。
function measuringCanvas() {
  let offset=0;
  const stack=[];
  const canvas={top:Infinity,getContext:()=>({
    canvas,
    save(){stack.push(offset);},
    restore(){offset=stack.pop();},
    scale(x,y){assert.equal(y,1);},
    translate(x,y){offset+=y;},
    fillRect(x,y,w,h){if(w && h) canvas.top=Math.min(canvas.top,y+offset);},
    drawImage(layer,x,y,w,h){canvas.top=Math.min(canvas.top,offset+y+layer.top*h/layer.height);},
  })};
  return canvas;
}

test('原裝與六款頭飾的帽尖對齊畫面高度，眨眼不改變大小',()=>{
  const before=globalThis.document;
  try {
    globalThis.document={createElement:measuringCanvas};
    for(const hat of hats) {
      if(hat) assert.ok(Object.hasOwn(fabrics,hat));
      const colors=fabrics[hat]||fabrics.fox;
      for(const closed of [true,false]) {
        const frame=makeDollHead(colors,hat,closed);
        assert.equal(frame.height-frame.top+chinHeight,dollHeight(hat),hat);
        assert.ok(frame.width<=68 && frame.height<=60);
      }
    }
  } finally {
    if(before===undefined) delete globalThis.document;
    else globalThis.document=before;
  }
});

test('全套頭飾搭配各種家具時，搬運物和操作提示均有留白',()=>{
  for(const hat of hats) {
    const head=dollHeight(hat);
    assert.ok(dollLayout(hat).hint>head+1);
    for(const {h} of Object.values(GOODS)) {
      const {cargo,hint,scale}=dollLayout(hat,h);
      assert.ok(cargo>head+1);
      assert.ok(hint>cargo+(h+1)*scale);
    }
  }
});

test('沒有頭飾或缺少對應素材時以原裝高度為準',()=>{
  for(const hat of [undefined,null,'unknown','constructor','__proto__']) {
    assert.deepEqual(dollLayout(hat),dollLayout(''));
  }
});
