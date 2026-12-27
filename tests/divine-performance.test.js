import test from 'node:test';
import assert from 'node:assert/strict';
import { masks, godHint } from '../src/divine-data.js';
import { drawDamage } from '../assets/damage.js';
import { godScene } from '../src/divine-combat.js';
import { combatLab, selectLabBuild, recordLabFrame, beginLabRun } from '../src/combat-lab.js';
import { labMask } from '../src/divine-ui.js';
import { artInputs } from '../src/skill-bar.js';
import { beginRaid, advanceRaid } from '../src/raid.js';
import { shrinePose } from '../assets/divine-motion.js';
import { godDoll, godFront, godBack, godCaption } from '../assets/divine-art.js';
import { shrineSoundCue, playShrineSound } from '../assets/divine-audio.js';
import { errandStories } from '../src/errand-data.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';

const quiet=()=>{};
function encounter(id,form=3) {
  const lab=combatLab();selectLabBuild(lab,'divine');
  lab.refill=true;
  const state=lab.state;
  labMask(state.hero,id,0);labMask(state.hero,id,form);
  const match=beginRaid(state,{tier:9});
  beginLabRun(lab);
  const battle=match.battle,p=battle.hero;
  const frame=(input={})=>{
    advanceRaid(match,input,quiet,()=>.03);
    recordLabFrame(lab,battle);
    return godScene(p);
  };
  return {frame,battle,p,state};
}
function canvasProbe() {
  let depth=0,total=0;
  const check=(...args)=>{
    assert.ok(args.every(v=>typeof v!=='number' || Number.isFinite(v)));
    total++;
  };
  return new Proxy({
    save(){depth++;},restore(){assert.ok(depth>0);depth--;},
    end(){assert.equal(depth,0);assert.ok(total>0);},
    createRadialGradient(x,y,r,a,b,s){check(x,y,r,a,b,s);assert.ok(s>0);return {addColorStop:quiet};},
    arc(x,y,r,a,b){check(x,y,r,a,b);assert.ok(r>0);}
  },{get:(o,k)=>o[k]??check});
}
test('五神普攻各有重心、步幅和握點，神影保留追擊時差，關羽鬆手才揮砍',()=>{
  const signatures=new Set();
  for(const g of masks) {
    const {frame}=encounter(g.id);
    let m=frame({attack:true});
    if(g.id==='guan') {
      for(let i=0;i<20;i++) m=frame({attack:true});
      assert.equal(m.actions.length,0);
      assert.ok(m.charge>.3);
      m=frame();
    }
    assert.ok(m.actions.at(-1).basic);
    const poses=[];
    for(let k=0;k<16;k++) {
      const {pose}=shrinePose(m,g.id,m.t);
      assert.ok(pose.every(Number.isFinite));
      poses.push(pose);
      if(k===2) assert.notDeepEqual(shrinePose(m,g.id,m.t,.065).pose,pose);
      m=frame();
    }
    for(const n of [0,1,2,3,4,5,6]) assert.ok(new Set(poses.map(z=>z[n])).size>2,g.id+' 第 '+n+' 軸');
    signatures.add(JSON.stringify(poses));
  }
  assert.equal(signatures.size,5);
});
test('五神二十五招的起手、命中、收勢均可雙向繪製，不改動畫以外的戰鬥狀態',()=>{
  const c=canvasProbe(),moves=new Set();
  for(const g of masks) for(const [i,input] of artInputs.entries()) {
    const {frame,battle,p}=encounter(g.id),m=frame({[input]:true});
    const v=m.actions.at(-1);
    assert.equal(v.key,g.arts[i]);moves.add(v.key);
    assert.equal(v.ultimate,i===4);
    const start=v.at;
    for(let j=0;j<69;j++) {
      if([0,4,11,16,25,30,37,49,65].includes(j)) {
        const before=structuredClone(battle);
        for(const dir of [1,-1]) {
          const actor={...p,dir};
          godBack(c,battle,actor,battle.floor,m.t);
          godDoll(c,battle,actor,m.t,.48,quiet,quiet,quiet);
          godFront(c,actor,battle.floor,m.t);
          godCaption(c,actor,dir===1?640:185,dir===1?1:.46,0);
          c.end();
        }
        assert.deepEqual(battle,before);
        assert.equal(v.at,start);
      }
      frame();
    }
    for(let j=0;j<41;j++) frame();
    assert.equal(m.actions.length,0);
  }
  assert.equal(moves.size,25);
});
test('被動追擊不擠掉大招，連段有上限，換神不帶走上一位的演出',()=>{
  const {p,frame}=encounter('yang'),m=frame({fifth:true});
  assert.equal(shrineSoundCue(p,'place'),'shrine/yang/ultimate');
  for(let i=0;i<50;i++) {
    frame({attack:true,skill:true,second:true,third:true});
    assert.ok(m.impacts.length<=10 && m.fx.length<=24 && m.actions.length<=10);
    assert.ok(m.actions.some(v=>v.key==='gdRay'));
  }
  labMask(p,'guan',2);
  const next=frame();
  assert.notEqual(next,m);
  assert.equal(next.actions.length,0);
  assert.equal(next.impacts.length,0);
});
test('五神音色各異，同一幀多段命中只響一次且不接管其他職業',()=>{
  const tones=[],param={setValueAtTime(n){tones.push(n);},exponentialRampToValueAtTime:quiet,linearRampToValueAtTime:quiet};
  const node=()=>({connect:quiet,frequency:param,gain:param,start:quiet,stop:quiet});
  const ctx={currentTime:3,sampleRate:8000,createGain:node,createOscillator:node,createBiquadFilter:node,
    createBufferSource:node,createBuffer:()=>({getChannelData:()=>new Float32Array(2880)})};
  const heard=new Set();
  for(const g of masks) {
    const {p}=encounter(g.id);
    ctx.currentTime+=1;
    const hit=shrineSoundCue(p,'hit');
    assert.ok(playShrineSound(ctx,{},hit));
    const n=tones.length;
    heard.add(tones.at(-2));
    assert.ok(playShrineSound(ctx,{},shrineSoundCue(p,'critical')));
    assert.equal(tones.length,n);
  }
  assert.equal(heard.size,5);
  assert.equal(shrineSoundCue({},'swing'),undefined);
  assert.equal(playShrineSound(ctx,{},'swing'),false);
});
test('第二層對話、筆記和回顧包含 O 大招與關羽蓄力說明',()=>{
  const {state}=encounter('guan',0),steps=floorCourses[1].steps;
  const line=noteAction(state,steps.find(o=>o.id==='keys')).line;
  for(const text of [errandStories[2].ask,steps.find(o=>o.id==='role').text,line]) {
    assert.ok(text.includes(godHint));
    assert.match(text,/演神（扮演）30 秒、化神 60 秒、成神 3 分鐘/);
    assert.match(text,/每 10 香火可抵 1 秒/);
    assert.match(text,/O 為降神大招/);
    assert.match(text,/關羽按住 J/);
  }
});
test('關羽觸發斬殺時會畫出終結飄字，原本未知來源也能安全顯示',t=>{
  const before=globalThis.document;
  t.after(()=>{if(before===undefined) delete globalThis.document;else globalThis.document=before;});
  globalThis.document={createElement:()=>({getContext:()=>({canvas:{},fillRect:quiet})})};
  const {state}=encounter('guan'),match=beginRaid(state,{tier:9}),boss=match.battle.floor.enemies[0];
  boss.hp=boss.max*.18;
  const hits=[],emit=(event,msg,x,y,cue,n)=>{if(n) hits.push({...n,x,y,age:.03,life:.84,count:1});};
  advanceRaid(match,{attack:true},emit,()=>.5);
  advanceRaid(match,{},emit,()=>.5);
  assert.ok(hits.some(n=>n.source==='finish'));
  const c=canvasProbe();
  let draws=0;c.drawImage=()=>draws++;
  for(const source of ['finish','other']) {
    draws=0;
    drawDamage(c,[{...hits.find(n=>n.source==='finish'),source}],boss.x-300,600,0);
    assert.ok(draws>0);
    c.end();
  }
});
