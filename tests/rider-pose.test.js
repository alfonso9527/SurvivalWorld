import test from 'node:test';
import assert from 'node:assert/strict';
import { foldedRiderLegs } from '../assets/rider-pose.js';
import { deityDoll } from '../assets/divine-doll.js';
import { newHero } from '../src/data.js';
import { fabrics } from '../assets/fashion.js';

const noop=()=>{};
function riderBrush(){
  const paths=[],rects=[],scales=[];
  let current=[];
  const c=new Proxy({canvas:{},paths,rects,scales,
    beginPath(){current=[];},lineTo(x,y){current.push([x,y]);},moveTo(x,y){current.push([x,y]);},
    fill(){paths.push({color:this.fillStyle,points:current});},
    fillRect(x,y,w,h){rects.push({x,y,w,h,color:this.fillStyle});},
    scale(x,y){scales.push([x,y]);},
    createRadialGradient:()=>({addColorStop:noop})
  },{get:(o,k)=>o[k]??noop});
  return c;
}
const knee=[[-6,-13],[-12,-12],[-15,-9],[-14,-6],[-10,-4],[-4,-4],[7,-7],[7,-11],[2,-11],[-5,-8]];
const hasFold=c=>c.paths.some(v=>JSON.stringify(v.points)===JSON.stringify(knee));

test('盤腿的膝、鞋尖皆維持在鞍面附近，不再用垂下的直立靴子',()=>{
  for(const fabric of [undefined,...Object.values(fabrics)]){
    const c=riderBrush();
    foldedRiderLegs(c,fabric,fabric,true);
    assert.ok(hasFold(c));
    for(const {points} of c.paths) for(const [x,y] of points){
      assert.ok(x>=-15 && x<=14);
      assert.ok(y>=-13 && y<=-4);
    }
    for(const {y,h} of c.rects)assert.ok(y>=-13 && y+h<=-4);
    assert.ok(c.rects.some(r=>r.color==='#60efcf'));
    if(fabric)assert.ok(c.paths.some(v=>v.color===fabric.d));
  }
});

test('紙娃娃騎乘左右轉向、移動與跳躍保持盤腿，解除後恢復靴子動畫',async t=>{
  const before=globalThis.document;
  globalThis.document={createElement:()=>({getContext:riderBrush})};
  t.after(()=>{if(before===undefined)delete globalThis.document;else globalThis.document=before;});
  const {hero}=await import('../assets/actors.js');
  for(const dir of [-1,1])for(const grounded of [true,false])for(const walk of [-1,0,1]){
    const p={...newHero(1,()=>.35),dir,grounded,seated:true};
    const snapshot=structuredClone(p),c=riderBrush();
    hero(c,p,.4,false,walk,Math.abs(walk));
    assert.ok(hasFold(c));
    assert.deepEqual(c.scales[0],[dir,1]);
    assert.deepEqual(p,snapshot);
    const foot=riderBrush();hero(foot,{...p,seated:false},.4,false,walk,Math.abs(walk));
    assert.ok(!hasFold(foot));
    assert.ok(foot.rects.some(r=>r.color==='#d37541'));
  }
});
test('五神本體騎乘時使用盤腿，未騎乘的神像和分身保留原來站姿',()=>{
  for(const id of ['wukong','yang','nezha','guan','xing']){
    for(const swing of [false,true]){
      const m={t:.25,actions:swing?[{basic:true,at:0,period:1,life:1,combo:1}]:[],sage:0};
      const c=riderBrush(),standing=riderBrush();
      deityDoll(c,id,.25,m,1,false,0,true);
      deityDoll(standing,id,.25,m,1,false);
      assert.ok(hasFold(c),id);assert.ok(!hasFold(standing),id);
    }
  }
});
