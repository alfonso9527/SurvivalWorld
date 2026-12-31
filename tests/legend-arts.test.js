import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { legendAtlas, legendSprite } from '../assets/legend-brush.js';
import { abyssPalace, frozenHours, heavenStage, lunarCrown, pactManifest, ravenJudgment, solarCrest } from '../assets/legend-arts.js';
import { skillAccent, skillGesture } from '../assets/skill-motion.js';
import { graveAura } from '../assets/reaper-art.js';
import { sovereignPose } from '../assets/reaper-aura.js';
import { courtAtlas } from '../assets/court-sheet.js';
import { graveField } from '../src/legion-battle.js';
import { courtOrder } from '../src/sovereign.js';
import { reaperTrial } from '../src/reaper-trial.js';
import { makeCombatFeedback } from '../src/combat-feedback.js';
import { reaperArts } from '../src/reaper-data.js';
import { contractArts } from '../src/contract-data.js';
import { summonCommands } from '../src/summon-data.js';
import { bloodArts } from '../src/blood-data.js';
import { divineArts } from '../src/divine-data.js';
import { bowArts } from '../src/bow-data.js';
import { assassinArts } from '../src/assassin-data.js';
import { swordArts } from '../src/sword-data.js';

function recorder(){
  let depth=0;
  const images=[],ops=[];
  const gradient=()=>({addColorStop(){}});
  const c=new Proxy({globalAlpha:1,createLinearGradient:gradient,createRadialGradient:gradient,
    save(){depth++;},restore(){assert.ok(--depth>=0);},
    drawImage(img,...a){images.push([img.src,...a]);}},{get:(o,k)=>o[k]??((...args)=>{
      for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),k);
      if(k==='arc')assert.ok(args[2]>=0);
      ops.push([k,...args]);
    })});
  return {c,images,ops,check(){assert.equal(depth,0);assert.ok(ops.length>0);}};
}

test('七職主動技與指令都有運力或大招演出，鏡射和騎乘不改狀態',()=>{
  const sets={swordplay:swordArts,assassin:assassinArts,bow:bowArts,blood:bloodArts,
    legion:reaperArts,pack:{...contractArts,...summonCommands},divine:divineArts};
  const finals=new Set(['bladeEnd','deathList','sunShot','bnMoon','nrEnd','gdGiant','gdRay','gdDuel','gdLotus','gdEnd']);
  for(const [job,skills] of Object.entries(sets))for(const [key,d] of Object.entries(skills)){
    for(const dir of [1,-1]){
      const p={dir,x:410,y:290,[job]:{god:d.god,form:3},career:{fx:key,flash:.19}};
      const before=structuredClone(p),g=skillGesture(p);
      if(finals.has(key)){assert.equal(g,null);continue;}
      assert.ok(g,key);const b=recorder();
      skillAccent(b.c,p,g,dir<0?65:0);b.check();assert.deepEqual(p,before);
      assert.equal(skillGesture({...p,carry:{}}),null);
      assert.equal(skillGesture({...p,career:{fx:key,flash:0}}),null);
    }
  }
});
test('五神終結、射日、終焉、名單與第十三拍支援窄畫面並可重播',()=>{
  const p={x:90,y:290,dir:-1},targets=[{x:175,y:290}],before=structuredClone(p);
  function run(){
    const r=recorder(),c=r.c;
    for(const t of [0,.25,.5,.63,.81,1.05,1.17]){
      for(const [key,d] of Object.entries(divineArts))if(d.slot===4)
        heavenStage(c,{key,weapon:d.god,x:170,y:290,life:1.18},t);
      solarCrest(c,p,{age:t*2,points:targets},0,220);
      lunarCrown(c,{beat:t>1?13:8,beatTime:2},{age:t*3.62,t:t*3.62,after:Math.max(0,t-1)*3.62,burst:t>1},{compact:true},48);
    }
    for(const age of [0,.4,2.7,3.98,5.2,5.61,5.85]){
      frozenHours(c,p,{age},0,220,'#11ccff');
      ravenJudgment(c,0,220,{age,targets});
    }
    r.check();return r.ops;
  }
  assert.deepEqual(run(),run());assert.deepEqual(p,before);
});
test('萬靈歸一、神域、附生及解放的演出可暫停，普通指令保留原時長',()=>{
  const q=makeCombatFeedback();
  for(const key of ['unite','possession','sanctum','rallyPack','bind'])q.cast({key,liberated:key==='rallyPack',x:120,y:280,targets:[{x:193,y:275}]});
  q.advance(.6);assert.equal(q.casts.length,4);
  const before=structuredClone(q.casts);
  for(const v of q.casts){const b=recorder();pactManifest(b.c,v);b.check();}
  q.advance(0);assert.deepEqual(q.casts,before);
  q.advance(.65);assert.equal(q.casts.length,0);
});
test('圖集含透明通道，無圖片時可退回原有法陣',()=>{
  const bytes=readFileSync(legendAtlas.split('?')[0]);
  assert.equal(bytes.toString('ascii',8,16),'WEBPVP8X');assert.ok(bytes[20]&16);
  assert.equal(bytes.readUIntLE(24,3)+1,960);assert.equal(bytes.readUIntLE(27,3)+1,960);
  assert.equal(legendSprite({},0,0,0,128),false);
});
test('真身、下座虛影與萬界歸墟使用同一格金冠重甲，冥門期間不疊兩層君王',async t=>{
  const b=recorder();
  const saved={Image:globalThis.Image,document:globalThis.document};
  t.after(()=>{for(const [k,v] of Object.entries(saved))if(v===undefined)delete globalThis[k];else globalThis[k]=v;});
  globalThis.Image=class {naturalWidth=960;complete=true;};
  globalThis.document={createElement:()=>({getContext:()=>{const {c}=recorder();c.canvas={};return c;}})};
  const {regalRide}=await import('../assets/regal-ride.js');
  const s=reaperTrial(9,true,false,true),p=s.hero,m=graveField(p,s.floor);
  assert.ok(courtOrder(p,'merge'));assert.ok(courtOrder(p,'seat',4));
  const count=()=>b.images.filter(([src,x,y])=>src===courtAtlas && x===16 && y===480).length;
  regalRide(b.c,p,1,0,0);assert.equal(count(),1);
  courtOrder(p,'seat',0);
  graveAura(b.c,p,sovereignPose(p,1));assert.equal(count(),2);
  m.end={start:0};m.t=1.42;
  graveAura(b.c,p,sovereignPose(p,1));assert.equal(count(),2);
  for(const age of [0,1.42,3.62,4.12])abyssPalace(b.c,140,288,age);
  assert.equal(count(),3);assert.ok(b.images.some(([src])=>src===legendAtlas));
  m.end=null;graveAura(b.c,p,sovereignPose(p,2));assert.equal(count(),4);b.check();
});
