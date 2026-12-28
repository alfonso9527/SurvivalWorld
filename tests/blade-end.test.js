import test from 'node:test';
import assert from 'node:assert/strict';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';
import { swordTrial } from '../src/sword-trial.js';
import { step, fighterStep } from '../src/game.js';
import { STEP, BASE, monster, GATE } from '../src/data.js';
import { bindingInputs } from '../src/skill-bar.js';
import { bindRoute } from '../src/blade-combo.js';
import { bladeBooks, bladeRoutes, routeFor, routeSlots, finalBlade } from '../src/blade-routes.js';
import { timeStop, advanceEnd } from '../src/blade-end.js';
import { endCaption } from '../assets/blade-end.js';
import { recharge, equipArt, remaining } from '../src/careers.js';
import { readMotion } from '../src/sword-focus.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { beginRaid, advanceRaid, recordRaidVictory } from '../src/raid.js';
import { raidTrial } from '../src/promotion-trial.js';
import { swordArts } from '../src/sword-data.js';
import { learnSword } from '../src/sword-tree.js';
import { makeLook } from '../src/fashion.js';

const quiet=()=>{},rng=()=>.73;
const foe=x=>({...monster(x),hp:1e6,max:1e6,y:BASE});
const input=slot=>({[bindingInputs[slot]]:true,attackStart:slot===5});
function scene() {
  const s=swordTrial(9,false,true);
  Object.assign(s.hero,{x:500,y:BASE,dir:1});
  Object.assign(s.floor,{blocks:[],open:true,started:true,aperture:1,ledges:[],enemies:[foe(559),foe(2420)]});
  return s;
}
function reload(s) {
  const file=trialStore();
  assert.ok(storage(()=>file,assert.fail).write(s));
  return storage(()=>file,assert.fail).read();
}
const advance=(s,key={},emit=quiet)=>step(s,key,STEP,emit,rng);

test('零至八階的練習場能用實際按鍵逐段命中各自連招，包括兩次無間追斬',()=>{
  for(let t=0;t<9;t++) {
    const s=swordTrial(t,false,true,true),p=s.hero,a=p.swordplay,messages=[];
    const emit=(kind,msg)=>{if(kind==='note') messages.push(msg);};
    a.focus=10;
    for(const [i,k] of bladeRoutes[t].entries()) {
      if(i) assert.equal(readMotion(a).link?.next,k);
      const slot=routeSlots(t)[routeFor(t).indexOf(k)];
      advance(s,input(slot),emit);
      for(let j=0;j<16;j++) advance(s,{},emit);
    }
    assert.equal(messages.filter(x=>x.includes(t+' 階連招完成')).length,1,t+' 階');
    assert.equal(readMotion(a).link,null);
  }
});
test('超時、打空或非該組技能不能產生連招獎勵，配招不重置冷卻',()=>{
  const s=swordTrial(0,false,false,true),p=s.hero;
  p.swordplay.focus=5;advance(s,{skill:true});
  assert.equal(readMotion(p.swordplay).link.next,'drawCut');
  for(let i=0;i<99;i++) advance(s);
  assert.equal(readMotion(p.swordplay).link,null);
  advance(s,{second:true});advance(s,{fifth:true});
  assert.equal(p.swordplay.focus,21);
  const old=structuredClone(p.career);
  assert.ok(!bindRoute(p,9));assert.deepEqual(p.career,old);
  p.dir=-1;advance(s,{skill:true});
  assert.equal(readMotion(p.swordplay).link,null);
});
test('五套合招只按一次、逐段用原命中邏輯，僅扣一套消耗與冷卻',()=>{
  for(const [i,b] of bladeBooks.entries()) {
    const s=scene(),p=s.hero,a=p.swordplay,target=s.floor.enemies[0];
    const history=[],slot=routeSlots(9)[i];
    a.focus=20; // 避免七影與追加刀光在首幀觸發滿心回魔。
    const emit=k=>{if(k==='swing') history.push(readMotion(a).auto?.current);};
    const cd=recharge(p,b.key);
    assert.equal(fighterStep(s,input(slot),STEP,emit,rng),b.key);
    assert.equal(p.career.timers[b.key],cd);assert.equal(a.mp,100-swordArts[b.key].mp);
    for(let j=0;j<150;j++) fighterStep(s,{},STEP,emit,rng);
    assert.deepEqual(history,b.steps);assert.ok(target.hp<target.max);
    assert.deepEqual(Object.keys(p.career.timers),[b.key]);assert.ok(!readMotion(a).auto);
    assert.deepEqual(reload(s),s);
  }
});
test('只學合招仍可用，不寫入未學的增益和技能，換區中斷未施放段落',()=>{
  const s=swordTrial(9),p=s.hero;
  p.swordplay.focus=20;learnSword(p,'intentWell');learnSword(p,'worldCut');equipArt(p,0,'worldCut');
  s.floor.enemies=[foe(p.x+29)];
  fighterStep(s,{skill:true},STEP,quiet,rng);
  assert.ok(readMotion(p.swordplay).auto);assert.equal(p.swordplay.buff,undefined);assert.deepEqual(reload(s),s);
  const next=foe(p.x+26);
  s.floor={...s.floor,enemies:[next]};
  for(let n=0;n<80;n++) fighterStep(s,{},STEP,quiet,rng);
  assert.equal(next.hp,next.max);assert.ok(!readMotion(p.swordplay).auto);
});
test('第二層委託、技能筆記、回顧和終焉技能說明顯示百倍收刀',()=>{
  const s=swordTrial(9,false,true),steps=floorCourses.find(c=>c.n===2).steps;
  assert.match(errandStories[2].ask,/終焉.*收刀.*100 倍/);
  for(const line of [steps.find(t=>t.id==='keys').text,noteAction(s,{id:'keys'}).line,swordArts.bladeEnd.desc])
    assert.match(line,/五套合招各造成 10 倍.*收刀.*全體時停總傷害的 100 倍/);
});
test('終焉五套合招每段在減傷後各乘十，後續二十四擊亂斬維持原傷害，收刀按總和乘一百',()=>{
  const s=scene(),p=s.hero;
  s.floor.enemies.length=1;
  p.swordplay.focus=1;
  advance(s,{fifth:true});
  const q=timeStop(p),counts=Array(6).fill(0),captions=[];
  const brush={save:quiet,restore:quiet,fillRect:quiet,fillText:text=>captions.push(text)};
  let calls=0;
  for(let n=0;n<357;n++) {
    const before=q.total,index=q.index;
    // 每段固定回傳減傷後 2 點，避免暴擊、處決和副本曲線干擾倍率檢查。
    advanceEnd(s,STEP,quiet,rng,assert.fail,()=>{calls++;return 2;});
    if(q.index===index) continue;
    const book=q.book;
    counts[book]++;
    assert.equal(q.total-before,book<5?160:16);
    captions.length=0;
    endCaption(brush,q,320);
    if(book<5) assert.ok(captions[0].endsWith(swordArts[bladeBooks[book].key].name+' × 10'));
    else assert.equal(captions[0],'萬 刃');
  }
  assert.deepEqual(counts,[...bladeBooks.map(b=>b.steps.length),24]);
  assert.equal(calls,q.index);
  assert.equal(q.echoes,7);assert.equal(q.focus,1);
  assert.equal(q.total,(bladeBooks.flatMap(b=>b.steps).length*20+24*2)*8);
  assert.equal(q.burst,q.total*100);
  assert.equal(s.floor.enemies[0].hp,1e6-q.total*101-10000);
  captions.length=0;
  endCaption(brush,q,320);
  assert.equal(captions[0],'終焉　× 100');
});
test('終焉凍結角色、敵人、樓層與其他冷卻，五套齊發接亂斬，全區每人追加同一筆百倍終結',()=>{
  const s=scene(),p=s.hero,a=p.swordplay,f=s.floor;
  p.career.timers.worldCut=4;p.look=makeLook('moon');
  a.mp=33;a.focus=41;
  for(const [i,o] of f.enemies.entries()) o.hp=o.max=(1+i)*1e10;
  const log=[],emit=(kind,msg,x,y,cue,hit)=>{if(hit) log.push(hit);};
  advance(s,{fifth:true},emit);
  const q=timeStop(p),before=structuredClone(f),origin=p.x,seen=new Set();
  assert.equal(a.focus,0);assert.equal(a.mp,0);assert.equal(p.career.timers.bladeEnd,30);
  const prior=p.career.timers.worldCut;
  assert.ok(q && q.targets.length===2);
  for(let i=0;i<335;i++) {
    advance(s,{axis:1,door:true,next:true,attack:true,attackStart:true,jump:true},emit);
    if(i===13) assert.equal(a.focus,0);
    if(i===14) assert.equal(a.focus,20);
    if(q.book>=0) seen.add(q.book);
  }
  assert.deepEqual([...seen],[0,1,2,3,4,5]);assert.ok(q.total>0);
  assert.deepEqual(f,before);assert.equal(p.x,origin);
  assert.equal(p.career.timers.worldCut,prior);assert.equal(a.mp,0);assert.equal(a.focus,100);
  assert.equal(log.length,0);
  advance(s,{},emit);
  assert.equal(log.length,2);assert.equal(q.burst,q.total*100);
  for(const [n,o] of q.targets.entries()) {
    assert.equal(o.fixed,o.target.max*.41);
    assert.equal(log[n].amount,q.burst+o.fixed);
    assert.ok(Math.abs(o.target.hp-(o.target.max-o.loss-q.total*100-o.fixed))<.001);
  }
  for(let i=0;i<21;i++) advance(s,{},emit);
  assert.equal(log.length,2);assert.ok(!timeStop(p));
  assert.ok(Math.abs(remaining(p,finalBlade)-(30-357*STEP))<1e-8);
});
test('終焉有一點劍心和 MP 即可，缺任一資源、隔著關閉的門或無目標皆不扣款',()=>{
  for(const mode of ['mp','focus','empty','door']) {
    const s=scene(),p=s.hero,a=p.swordplay;
    if(mode==='mp'||mode==='focus') a[mode]=0;
    if(mode==='empty') s.floor.enemies=[];
    if(mode==='door') {s.floor.open=false;p.x=GATE-36;}
    advance(s,{fifth:true});
    assert.ok(!timeStop(p));assert.equal(remaining(p,finalBlade),0);
    assert.equal(a.focus,mode==='focus'?0:100);assert.equal(a.mp,mode==='mp'?7*STEP:100);
  }
  const s=scene(),p=s.hero;
  p.swordplay.mp=1;p.swordplay.focus=1;
  advance(s,{fifth:true});assert.ok(timeStop(p));
  const copy=reload(s);
  assert.ok(!timeStop(copy.hero));assert.equal(remaining(copy.hero,finalBlade),30);
  assert.equal(copy.hero.swordplay.mp,0);assert.equal(copy.hero.swordplay.focus,0);
});
test('終焉鎖定原有目標，一次擊殺結算，後來者不受傷，換場取消',()=>{
  const s=scene(),p=s.hero,before=p.kills;
  for(const m of s.floor.enemies) m.hp=1;
  advance(s,{fifth:true});
  const late=foe(567);
  s.floor.enemies.push(late);
  for(let i=0;i<357;i++) advance(s);
  assert.equal(p.kills,before+2);assert.deepEqual(s.floor.enemies,[late]);assert.equal(late.hp,late.max);
  const t=scene();
  advance(t,{fifth:true});t.floor={...t.floor};advance(t);
  assert.ok(!timeStop(t.hero));
});
test('終焉在冷卻套與滿心下仍固定 30 秒，副本機關、首領前搖與出招時鐘暫停，百倍不二次遞減',()=>{
  const r=beginRaid(raidTrial(9,'clock',true,true)),s=r.battle,d=s.duel,p=s.hero,m=s.floor.enemies[0];
  // 讓測試首領能撐過收刀，檢查完整扣血量與時停解除後的出招時鐘。
  m.hp=m.max=1e8;
  p.swordplay.focus=100;
  assert.equal(recharge(p,finalBlade),30);
  p.swordplay.focus=1;
  const run=(i={})=>advanceRaid(r,i,quiet,rng);
  run({fifth:true});
  const q=timeStop(p),room=structuredClone(d.room),ticks=d.ticks,rest=d.rest,before=m.hp;
  assert.ok(q);
  for(let i=0;i<357;i++) run();
  assert.ok(!timeStop(p));assert.deepEqual(d.room,room);
  assert.equal(d.ticks,ticks);assert.equal(d.rest,rest);assert.ok(q.total>0);
  assert.ok(Math.abs(m.hp-(before-q.total*101-before*.01))<1e-7);
  run();assert.equal(d.ticks,ticks+1);
});
test('首領倒下後只進一次拾取流程，舊檔可保留三個原九階鍵位',()=>{
  const s=raidTrial(9,'',true,true),p=s.hero;
  p.career.slots=['moonCut','worldCut','myriadSwords','bladeGuard','heavenGate'];delete p.career.primary;
  delete p.swordplay.sp.firstScroll;delete p.swordplay.sp.secondScroll;delete p.swordplay.sp.bladeEnd;
  assert.deepEqual(reload(s),s);
  const state=raidTrial(9,'',true,true),r=beginRaid(state);
  r.battle.hero.swordplay.focus=10;r.battle.floor.enemies[0].hp=1;
  advanceRaid(r,{fifth:true},quiet,rng);
  for(let i=0;i<357;i++) advanceRaid(r,{},quiet,rng);
  assert.equal(r.battle.duel.result,'won');assert.ok(recordRaidVictory(state,r,()=>true,rng));
  assert.ok(!recordRaidVictory(state,r,()=>true,rng));assert.equal(r.battle.floor.loot.length,1);
});
test('終焉共用原鍵冷卻，換到 J 或讀檔都要等滿三十秒',()=>{
  const s=swordTrial(9,false,true,true),p=s.hero;
  advance(s,{fifth:true});
  for(let i=0;i<357;i++) advance(s);
  assert.ok(equipArt(p,5,finalBlade));p.swordplay.focus=100;p.swordplay.mp=100;
  const copy=reload(s),hero=copy.hero;
  for(let i=357;i<1799;i++) fighterStep(copy,{},STEP,quiet,rng);
  assert.ok(remaining(hero,finalBlade)>0 && remaining(hero,finalBlade)<.017);
  assert.equal(fighterStep(copy,input(5),STEP,quiet,rng),finalBlade);
  assert.equal(remaining(hero,finalBlade),30);
});
