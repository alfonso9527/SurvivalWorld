import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { raidFrame, raidSheet, raidScenery, waitRaidArt } from '../assets/raid-sheets.js';
import { raidPose, drawRaidActor } from '../assets/raid-animation.js';
import { raidRooms } from '../src/raid-rooms.js';
import { roomState, keysAt } from '../src/raid-rules.js';
import { tossDuration } from '../src/ground-gear.js';
import { errandStories } from '../src/errand-data.js';
import { floorCourses } from '../src/course-data.js';
import { guideCases } from '../src/guide-talk.js';

function dimensions(bytes) {
  assert.equal(bytes.toString('ascii',0,4),'RIFF');
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(bytes.readUInt32LE(4)+8,bytes.length);
  if(bytes.toString('ascii',12,16)==='VP8X') {
    return [bytes.readUIntLE(24,3)+1,bytes.readUIntLE(27,3)+1,!!(bytes[20]&16)];
  }
  assert.equal(bytes.toString('ascii',12,16),'VP8 ');
  return [bytes.readUInt16LE(26)&16383,bytes.readUInt16LE(28)&16383,false];
}

// 用實體檔頭模擬瀏覽器載圖，測試不需要安裝 Canvas 或影像套件。
const seen=[];
const previousImage=globalThis.Image;
after(()=>{
  if(previousImage) globalThis.Image=previousImage;
  else delete globalThis.Image;
});
globalThis.Image=class {
  set src(path) {
    this.path=path.split('?')[0];
    const bytes=readFileSync(new URL('../'+this.path,import.meta.url));
    assert.ok(!seen.some(b=>b.equals(bytes)),this.path);
    seen.push(bytes);
    const [w,h,alpha]=dimensions(bytes);
    this.naturalWidth=w;this.naturalHeight=h;this.complete=true;
    assert.equal(alpha,path.includes('/enemies/'));
  }
};
test('十張透明動作圖與十二座場景各有獨立內容，對應正確的房間和換景',()=>{
  const {columns,rows,width,height,x,y}=raidFrame;
  assert.deepEqual([columns*rows,width*columns,rows*height,x,y],[12,1408,672,176,218]);
  for(const [tier,info] of raidRooms.entries()) {
    assert.equal(raidSheet(tier).path,'assets/enemies/raids/'+info.id+'.webp');
    assert.equal(raidScenery(tier).path,'assets/world/raids/'+info.id+'.webp');
    assert.equal(raidSheet(tier),raidSheet(tier));
  }
  assert.equal(raidScenery(9,1).path,'assets/world/raids/embers.webp');
  assert.equal(raidScenery(9,2).path,'assets/world/raids/void.webp');
  assert.equal(seen.length,22);
  let ready=0;
  waitRaidArt(9,()=>ready++);
  assert.equal(ready,1);
});

test('十階共用十二格時序，受擊不蓋起手，倒下跟隨原有拋物線，載入待撿物不重播',()=>{
  for(let tier=0;tier<10;tier++) {
    const duel=Object.freeze({tier,ticks:56,phase:1,room:tier?roomState(tier):undefined,mark:{},duration:2});
    const boss=Object.freeze({hp:1,hurt:0});
    const pose=(change={},m=boss,toss)=>raidPose(m,{...duel,...change},toss);
    assert.deepEqual([56,84,1,10].map(ticks=>pose({ticks})),[0,1,2,3]);
    const hit={hp:1,hurt:.12};
    assert.deepEqual([1.99,.2].map(wind=>pose({ticks:48,wind},hit)),[4,5]);
    assert.deepEqual([.3,.08].map(flash=>pose({ticks:48,flash},hit)),[6,7]);
    assert.equal(pose({ticks:48},hit),8);
    const dead={hp:0};
    assert.deepEqual([1,.5,0].map(k=>pose({result:'loot'},dead,{left:tossDuration*k})),[8,9,-1]);
    assert.equal(pose({result:'loot'},dead),-1);
    assert.deepEqual([2,3].map(phase=>pose({phase,pattern:1,wind:2})),[10,11]);
  }
});

test('衝撞、撞上車擋、退回及三拍演奏都依機關進度換格',()=>{
  const rail={tier:1,mark:{armed:true},flash:.2,room:roomState(1)};
  const m={hp:10};
  assert.deepEqual([0,.1,.5,2.7].map(age=>{
    rail.room.rush={age,hold:2.65,offset:-155};
    return raidPose(m,rail);
  }),[2,3,8,2]);
  assert.equal(raidPose(m,{tier:7,mark:{shape:'beat',beat:1},wind:1,duration:1}),6);
  assert.equal(raidPose(m,{tier:9,mark:{key:'tear'},phase:3,wind:.5,duration:2}),5);
});

test('三面鏡子使用同一格，只有真身有影子。潛行不留影子，倒下停在掉落起點',()=>{
  const sprites=[],shadows=[],locations=[];
  const c={globalAlpha:1,save(){},restore(){},scale(){},translate(x){locations.push(x);},
    beginPath(){},ellipse(x,y,w){shadows.push(w);},fill(){},fillRect(){},drawImage(img,x,y){sprites.push([x,y]);}};
  const m={x:keysAt[0],dir:-1,hp:1,hurt:.12};
  drawRaidActor(c,m,{tier:3,ticks:48,phase:1,room:{mirrors:{index:0}}},2);
  assert.deepEqual(sprites,[[352,0],[352,0],[352,0]]);
  assert.deepEqual(shadows,[40,29]);
  drawRaidActor(c,m,{tier:5,ticks:48,phase:1,room:{hidden:true}},2);
  assert.equal(shadows.length,2);
  locations.length=0;
  drawRaidActor(c,{...m,hp:0},{tier:3,result:'loot',room:{mirrors:{index:0}}},2,{from:718,left:.2});
  assert.equal(locations[0],718);
  assert.deepEqual(sprites[4],[352,448]);
});

test('第九、十層先介紹預覽，再學會從蓄力與地面預警判斷走位',()=>{
  assert.match(errandStories[9].end,/首領的模樣/);
  assert.match(errandStories[10].end,/蓄力/);
  assert.match(floorCourses[8].steps.find(s=>s.id==='gear').text,/外觀、招式/);
  assert.match(floorCourses[9].steps.find(s=>s.id==='guild').text,/蓄力.*預警/);
  assert.match(guideCases.guild.join(''),/地上的預警/);
});

// 另取獨立快取，驗證載入次序和素材失敗的處理。
test('預覽等到兩張圖都完成才顯示，壞圖和尺寸錯誤會交給原有畫法',async t=>{
  const images=[],original=globalThis.Image;
  t.after(()=>{globalThis.Image=original;});
  globalThis.Image=class extends EventTarget {
    constructor() {super();images.push(this);}
    finish(ok,w,h) {
      this.complete=true;this.naturalWidth=w;this.naturalHeight=h;
      this.dispatchEvent(new Event(ok?'load':'error'));
    }
  };
  const art=await import('../assets/raid-sheets.js?delayed');
  let done=0;
  art.waitRaidArt(5,()=>done++);
  assert.equal(images.length,2);
  images[1].finish(false,0,0);
  assert.equal(done,0);
  images[0].finish(true,500,500);
  assert.equal(done,1);
  assert.equal(art.raidSheet(5),null);
  assert.equal(art.raidScenery(5),null);
  assert.equal(images.length,2);
});
