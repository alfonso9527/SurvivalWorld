import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { masks } from '../src/divine-data.js';
import { shrinePose } from '../assets/divine-motion.js';
import { deityDoll, drawMaskIcon } from '../assets/divine-doll.js';
import { deityAtlas, divineSheet } from '../assets/divine-sheet.js';
import { companionPose } from '../src/navigation.js';
import { fieldTrial } from '../src/disaster-trial.js';

function pose(id,combo,t,period=.26,charge=0,lag=0){
  return shrinePose({t,actions:[{basic:true,at:0,period,combo,charge}]},id,t,lag);
}
test('五神各段普攻均從待機或蓄力姿勢出發，攻速改變仍可完整收勢',()=>{
  const segments=[4,3,3,2,2];
  for(const [i,{id}] of masks.entries()){
    const steps=new Set();
    for(let combo=0;combo<segments[i];combo++){
      for(const period of [.05,.26,.35]){
        const first=pose(id,combo,0,period);
        assert.deepEqual(first.pose,shrinePose({t:0,actions:[]},id,0).pose);
        steps.add(first.step);
        for(let frame=0;frame<=24;frame++){
          const q=pose(id,combo,period*frame/24,period);
          assert.ok(q.pose.every(Number.isFinite));
          assert.ok(q.pose[7]>0 && q.pose[7]<3);
        }
        assert.equal(pose(id,combo,period,period).progress,1);
        assert.equal(pose(id,combo,.064,period,0,.065).progress,1);
        assert.equal(pose(id,combo,.075,period,0,.065).step,first.step);
      }
    }
    assert.equal(steps.size,segments[i]);
  }
});
test('關羽滿蓄鬆手不跳幀，悟空第四棍及刑天重斧有觸地頓點',()=>{
  const idle=shrinePose({t:0,charge:.85,actions:[]},'guan',0);
  assert.deepEqual(pose('guan',0,0,.35,.85).pose,idle.pose);
  assert.ok(pose('guan',0,.14,.35,.85).pose[7]>pose('guan',0,.14,.35,.1).pose[7]);
  for(const [id,combo,hit] of [['wukong',3,.44],['xing',0,.47]]){
    const p=pose(id,combo,hit,1);
    assert.ok(p.pose[1]>0 && pose(id,combo,hit+.11,1).pose[1]<p.pose[1]);
  }
});
test('法相在身後時引導機移到另一側，未降神時維持平常位置',()=>{
  const s=fieldTrial('outbreak');
  for(const dir of [-1,1])for(const form of [0,1,2,3]){
    s.hero.dir=dir;s.hero.divine={form};
    const d=companionPose(s,320,300,0,640,0);
    assert.equal(Math.sign(d.x-320),form>=2?dir:-1);
  }
});
test('五神面具、甲冑和神兵取自同一圖集，解碼前可使用舊畫筆，騎乘正常握兵',t=>{
  const bytes=readFileSync(deityAtlas.split('?')[0]);
  assert.equal(bytes.toString('ascii',8,16),'WEBPVP8X');assert.ok(bytes[20]&16);
  assert.equal(bytes.readUIntLE(24,3)+1,800);assert.equal(bytes.readUIntLE(27,3)+1,640);
  const old=globalThis.Image;
  t.after(()=>{if(old===undefined)delete globalThis.Image;else globalThis.Image=old;});
  let loaded=false,depth=0,images=[],onload;
  globalThis.Image=class {
    naturalWidth=800;
    get complete(){return loaded;}
    addEventListener(event,fn){if(event==='load')onload=fn;}
  };
  const c=new Proxy({canvas:{isConnected:true,dataset:{mask:masks[0].id}},globalAlpha:1,
    createRadialGradient(){return {addColorStop(){}};},save(){depth++;},restore(){assert.ok(--depth>=0);},
    drawImage(img,...args){assert.equal(img.src,deityAtlas);assert.ok(args.every(Number.isFinite));images.push(args);}
  },{get:(o,k)=>o[k]??(()=>{})});
  assert.equal(divineSheet(),null);drawMaskIcon(c,masks[0]);assert.equal(images.length,0);
  loaded=true;onload();assert.equal(images.length,1);
  for(const [i,g] of masks.entries())for(const seated of [true,false]){
    images=[];drawMaskIcon(c,g);
    const m={t:.09,actions:[{basic:true,at:0,period:.26,combo:0}],sage:g.id==='wukong'?3:0};
    const before=structuredClone(m);
    deityDoll(c,g.id,m.t,m,1,g.id==='nezha',0,seated);
    assert.deepEqual(m,before);assert.equal(depth,0);
    assert.ok(images.every(([sx])=>sx===160*i));
    assert.deepEqual([...new Set(images.map(a=>a[1]))].sort((a,b)=>a-b),[0,160,320]);
    if(g.id==='nezha')assert.equal(images.filter(a=>a[1]===320).length,5);
  }
});
