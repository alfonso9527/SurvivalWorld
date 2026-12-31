import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { adamFrames, adamSheets, adamNameHeight, adamPoseFrame } from '../assets/adam-sprites.js';
import { paintAdam, adamWarning } from '../assets/adam.js';
import { adamHP, adamCast, adamPhase } from '../src/adam-data.js';

test('亞當和契約體的兩張 WebP 有透明通道，各有六個動作及落腳點',()=>{
  const [live,spirit]=adamSheets.map(path=>readFileSync(new URL('../'+path,import.meta.url)));
  assert.ok(!live.equals(spirit));
  for(const buf of [live,spirit]){
    assert.equal(buf.toString('ascii',8,16),'WEBPVP8X');
    assert.ok(buf[20]&16);
    assert.equal(buf.readUIntLE(24,3)+1,768);
    assert.equal(buf.readUIntLE(27,3)+1,512);
  }
  assert.equal(adamFrames.length,6);
  for(const [x,y,w,h,px,py,cx,cy] of adamFrames){
    assert.ok(x>=0 && x+w<=768 && y>=0 && y+h<=512);
    assert.ok(x<px && px<x+w && y<py && py<=y+h);
    assert.ok(x<cx && cx<x+w && y<cy && cy<py);
  }
});

test('跪地、出招、蓄力優先於跨步，待機不切走路格',()=>{
  assert.equal(adamPoseFrame(0,null,null,false,0),0);
  assert.deepEqual([0,1,2,3].map(i=>adamPoseFrame(i/9,null,null,true,0)),[1,0,2,0]);
  assert.equal(adamPoseFrame(0,{},null,true,0),3);
  assert.equal(adamPoseFrame(0,null,{left:.21},true,0),4);
  assert.equal(adamPoseFrame(0,null,null,true,.54),5);
});

test('五階段、狂暴、雙向與亡靈分色按需載入，保留預警與缺圖退回',t=>{
  const original=globalThis.Image,images=[],draws=[],scales=[];
  t.after(()=>{if(original)globalThis.Image=original;else delete globalThis.Image;});
  let depth=0;
  const ctx=new Proxy({
    save(){depth++;},restore(){depth--;},drawImage(...v){draws.push(v);},
    scale(...v){scales.push(v);},createRadialGradient(){return {addColorStop(){}};}
  },{get:(o,k)=>o[k]??(()=>{})});
  globalThis.Image=class {set src(value){this.path=value;images.push(this);}};
  for(const spirit of [false,true]){
    const n=draws.length;
    paintAdam(ctx,100,264,1,adamHP,0,null,null,spirit);
    assert.equal(draws.length,n);assert.equal(depth,0);
    const img=images.at(-1);
    assert.equal(img.path,adamSheets[Number(spirit)]);
    Object.assign(img,{naturalWidth:768,naturalHeight:512});
    for(const ratio of [1,.8,.6,.4,.2,.1])for(const dir of [-1,1]){
      const hp=adamHP*ratio,cast=adamCast(hp,0,150,240,0,400),before=structuredClone(cast);
      scales.length=0;adamWarning(ctx,cast,{left:0,right:400},false,spirit);
      paintAdam(ctx,100,264,dir,hp,.73,cast,null,spirit,true);
      const [texture,...args]=draws.at(-1);
      assert.equal(texture,img);assert.deepEqual(args.slice(0,4),adamFrames[3].slice(0,4));
      assert.equal(Math.sign(scales[0][0]),dir);
      assert.ok(adamNameHeight(hp)>128*scales[0][1]);
      assert.equal(scales.slice(1).filter(([x,y])=>x===-1 && y===1).length,adamPhase(hp));
      assert.equal(depth,0);assert.deepEqual(cast,before);
    }
  }
  assert.equal(images.length,2);
});
