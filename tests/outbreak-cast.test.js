import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fieldTrial } from '../src/disaster-trial.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { makeEnemyMotion } from '../src/enemy-motion.js';
import { encounters } from '../src/disaster-data.js';
import { infectedSprite, visitorSprite } from '../assets/outbreak-cast.js';
import { fieldFixtures } from '../assets/disaster.js';

const file=path=>readFileSync(new URL('../'+path,import.meta.url));
const atlas=JSON.parse(file('assets/outbreak/atlas.json'));

test('主街前四名感染者各用一種外觀，移除同伴和讀檔不會換裝，舊檔仍可讀取',()=>{
  const s=fieldTrial('outbreak'),f=s.floor;
  const group=f.enemies.filter(m=>m.undead).sort((a,b)=>a.x-b.x);
  assert.deepEqual(group.slice(0,4).map(m=>m.infectedLook),Object.keys(atlas.infected.characters));
  for(const area of [f,...f.rooms]) for(const m of area.enemies) {
    if(m.undead) {
      assert.equal(m.kind,'cub');
      assert.ok(atlas.walk.characters[m.infectedLook]);
    } else assert.equal(m.infectedLook,undefined);
  }
  f.enemies=f.enemies.filter(m=>m!==group[0]);
  for(const legacy of [false,true]) {
    const db=trialStore(),open=()=>storage(()=>db,assert.fail);
    if(legacy) for(const a of [f,...f.rooms]) for(const m of a.enemies) delete m.infectedLook;
    assert.ok(open().write(s));
    assert.deepEqual(open().read(),s);
  }
});

test('四格步伐由移動推進，冰凍時定格，蓄力時停止走路',()=>{
  const s=fieldTrial('outbreak'),m=s.floor.enemies.find(m=>m.undead),motion=makeEnemyMotion();
  const poses=new Set();
  motion.sync(s);
  for(let i=0;i<46;i++) {
    m.x+=m.dir;
    motion.advance(s);
    poses.add(motion.frame(m));
  }
  assert.deepEqual([...poses],[0,1,2,3]);
  m.ice=1;
  const held=motion.frame(m);
  motion.advance(s);
  assert.equal(motion.frame(m),held);
  m.ice=0;m.wind=.2;m.x+=m.dir;
  motion.advance(s);
  assert.equal(motion.frame(m),-1);
});

test('三張透明圖集按需載入，四種感染者與三名訪客共 37 格，缺圖可退回舊畫法',async t=>{
  const images=new Map(),seen=new Set(),prior=globalThis.Image,originalFetch=globalThis.fetch;
  t.after(()=>{
    if(prior===undefined) delete globalThis.Image;else globalThis.Image=prior;
    globalThis.fetch=originalFetch;
  });
  globalThis.fetch=async path=>({json:()=>JSON.parse(file(path))});
  globalThis.Image=class {
    set src(path) {
      this.key=path.split('/').at(-1).split('.')[0];
      assert.ok(!images.has(this.key));
      const bytes=file(path);
      assert.equal(bytes.toString('ascii',1,4),'PNG');
      assert.equal(bytes[25],6);
      this.naturalWidth=bytes.readUInt32BE(16);
      this.naturalHeight=bytes.readUInt32BE(20);
      images.set(this.key,this);
    }
  };
  const c=new Proxy({createRadialGradient:()=>({addColorStop(){}}),
    drawImage(img,x,y,w,h,...dest) {
      assert.ok(x>=0 && y>=0 && w>0 && h>0 && x+w<=img.naturalWidth && y+h<=img.naturalHeight);
      assert.ok(dest.every(Number.isFinite));
      seen.add([img.key,x,y].join());
    }
  },{get:(o,k)=>o[k]??(()=>{})});
  const m={x:40,y:264,dir:-1};
  assert.equal(infectedSprite(c,m,-1),0);
  await new Promise(done=>setImmediate(done));
  assert.ok(infectedSprite(c,m,-1));
  for(const key of Object.keys(atlas.infected.characters)) {
    const unit={...m,infectedLook:key};
    for(let step=0;step<4;step++) infectedSprite(c,unit,step);
    infectedSprite(c,unit,-1);
    infectedSprite(c,{...unit,wind:.3},1);
    infectedSprite(c,{...unit,burst:.1},2);
  }
  assert.equal(images.size,2);
  for(const [i,v] of encounters.entries()) {
    assert.equal(atlas.visitors.characters[v.art].label,v.name);
    const f=fieldTrial('outbreak',17+i).floor,x=f.disaster.city.points[1];
    f.disaster.linked=true;
    for(const time of [0,.9,1.5]) fieldFixtures(c,f,x-120,240,time,x-80);
    assert.ok(visitorSprite(c,v.art,x,264,0,x+10));
    f.disaster.met=true;
    assert.ok(fieldFixtures(c,f,x-120,240,0,x).every(o=>o.index!==1));
  }
  assert.equal(seen.size,37);
  images.get('infected').naturalWidth=0;
  assert.equal(infectedSprite(c,m,-1),0);
  images.get('visitors').naturalWidth=0;
  assert.equal(visitorSprite(c,'merchant',0,264,0,10),false);
});
