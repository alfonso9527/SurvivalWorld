import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { partnerSheets, partnerFrame, partnerSeats } from '../assets/partner-atlas.js';
import { drawPartners, paintPartner } from '../assets/partner-art.js';
import { petBook, mountBook } from '../src/partner-data.js';
import { newPartners } from '../src/partners.js';

test('夥伴共用四張透明圖集，每款獨立一格且不佔用星盤',()=>{
  const sizes={},used=new Set();
  for(const [id,url] of Object.entries(partnerSheets)){
    const file=readFileSync(new URL('../'+url,import.meta.url));
    assert.equal(file.toString('ascii',8,16),'WEBPVP8X');
    assert.ok(file[20]&16,'需保留透明背景');
    sizes[id]=[file.readUIntLE(24,3)+1,file.readUIntLE(27,3)+1];
  }
  for(const {id} of [...petBook,...mountBook,{id:'clock'}]){
    const {sheet,x,y,w,h}=partnerFrame(id),[width,height]=sizes[sheet];
    assert.ok(x>=0 && y>=0 && x+w<=width && y+h<=height);
    assert.equal(x%w+y%h,0);
    const key=[sheet,x,y].join(',');
    assert.ok(!used.has(key),id);used.add(key);
  }
  assert.equal(used.size,30);
});

function partnerCanvas(){
  const draws=[];
  let depth=0;
  const c=new Proxy({save(){depth++;},restore(){depth--;},drawImage(...args){draws.push(args);}},
    {get:(target,key)=>target[key]??(()=>{})});
  return {width:304,height:216,draws,getContext:()=>c,depth:()=>depth};
}
test('缺圖時仍有舊造型，商店及場景不等待圖片',()=>{
  const c=partnerCanvas(),p={x:200,y:260,dir:1,partners:newPartners()};
  Object.assign(p.partners,{active:'w0',mounts:{w0:{hp:1}},riding:true,slots:['p03','p12','p23']});
  for(const o of [...petBook,...mountBook])paintPartner(c,o);
  assert.ok(drawPartners(c.getContext(),{},p,0,0)>0);
  assert.equal(c.depth(),0);assert.equal(c.draws.length,0);
});
test('商城與實際騎乘取相同圖格，左右轉向、移動、跳躍不改存檔',t=>{
  const previous=globalThis.Image;
  t.after(()=>{if(previous)globalThis.Image=previous;else delete globalThis.Image;});
  globalThis.Image=class {naturalWidth=640;};
  const c=partnerCanvas();
  for(const o of [...petBook,...mountBook]){
    paintPartner(c,o);
    const {sheet,x,y,w,h}=partnerFrame(o.id),[img,...coords]=c.draws.at(-1);
    assert.equal(img.src,partnerSheets[sheet]);assert.deepEqual(coords,[x,y,w,h,0,0,w,h]);
  }
  for(const {id} of mountBook){
    const [seat,top,feet,width]=partnerSeats[id];
    assert.ok(seat>0 && seat<320 && top>0 && top<feet && feet<=212);
    for(const dir of [-1,1])for(const grounded of [true,false]){
      const p={x:140,y:270,grounded,dir,partners:newPartners()};
      Object.assign(p.partners,{slots:['p00','p12','p25'],active:id,mounts:{[id]:{hp:1}},riding:true});
      const before=structuredClone(p);
      const height=drawPartners(c.getContext(),{},p,0,1,0,0,320);
      assert.ok(Math.abs(height-((feet-top)*width/320-5+(id==='t4'?11:0)))<1e-8);
      const {sheet,x,y,w,h}=partnerFrame(id),[img,...coords]=c.draws.at(-1);
      assert.equal(img.src,partnerSheets[sheet]);assert.deepEqual(coords,[x,y,w,h,0,0,w,h]);
      assert.deepEqual(p,before);assert.equal(c.depth(),0);
      assert.equal(drawPartners(c.getContext(),{dead:true},p,0,0),0);
    }
  }
});
