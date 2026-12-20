import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { drawSpiritFrame, spiritImpact, spiritPose, spiritTexture } from '../assets/spirit-atlas.js';
import { summonRoster } from '../src/summon-data.js';

test('雙犬伏身後撲擊，飛行召喚物換翼，蟒保持盤身',()=>{
  for(const shape of ['night','frost']) {
    assert.deepEqual([1,.08,.4,.86].map(phase=>spiritPose(shape,0,phase,false)),[0,2,3,4]);
  }
  for(const shape of ['crane','phoenix','dragon']) {
    assert.deepEqual([0,.21,.41].map(t=>spiritPose(shape,t,1,false)),[0,1,2]);
  }
  assert.equal(spiritPose('python',.2,1,true),0);
});

test('沒有圖片環境時仍能使用原繪製流程',()=>{
  assert.equal(drawSpiritFrame(null,'night',0,1,false,'#ffffff'),false);
  assert.equal(spiritImpact(null,'frost',.3),false);
});

test('五張透明圖集按需載入，65 個姿勢及各招命中區域皆在圖內',t=>{
  const loads=new Set(),poses=new Set(),effects=new Set();
  const prior=globalThis.Image;
  t.after(()=>{if(prior===undefined) delete globalThis.Image;else globalThis.Image=prior;});
  globalThis.Image=class {
    set src(path) {
      assert.ok(!loads.has(path));loads.add(path);
      this.name=path;
      const bytes=readFileSync(new URL('../'+path,import.meta.url));
      assert.equal(bytes.toString('ascii',8,16),'WEBPVP8X');
      assert.ok(bytes[20]&16);
      this.naturalWidth=1+bytes.readUIntLE(24,3);
      this.naturalHeight=1+bytes.readUIntLE(27,3);
      this.complete=true;
    }
  };
  const c=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop(){}}),
    drawImage(img,x,y,w,h,...dest) {
      assert.ok(x>=0 && y>=0 && w>0 && h>0 && x+w<=img.naturalWidth && y+h<=img.naturalHeight);
      assert.ok(dest.every(Number.isFinite));
      const seen=img.name.includes('magic')?effects:poses;
      seen.add([img.name,x,y,w,h].join(','));
    }},{get:(obj,key)=>obj[key]??(()=>{})});
  const shapes=['night','frost',...summonRoster.slice(1).map(g=>g.members[0].shape)];
  for(const shape of shapes) {
    for(const phase of [1,.1,.5,.85]) assert.ok(drawSpiritFrame(c,shape,0,phase,false,'#ffffff'));
    for(const t of [0,.21,.41,.51,.61,3.63]) assert.ok(drawSpiritFrame(c,shape,t,1,false,'#ffffff'));
    for(const cycle of [0,.22,.45,.62,.83]) assert.ok(drawSpiritFrame(c,shape,0,1,cycle,'#ffffff'));
    assert.ok(spiritImpact(c,shape,.4));
  }
  assert.ok(spiritImpact(c,'spark',.2));
  assert.equal(loads.size,5);assert.equal(poses.size,65);
  assert.equal(effects.size,13); // 冰牙分上下兩半，另含共用命中星芒。
  spiritTexture('frost').naturalWidth=0;
  assert.equal(drawSpiritFrame(c,'frost',0,1,false,'#ffffff'),false);
});
