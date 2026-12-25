import { swordTrial } from '../src/sword-trial.js';
import { practiceBlade, swordCombo, swordWarning } from '../assets/sword.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { step } from '../src/game.js';
import { monster, STEP } from '../src/data.js';
import { contractTrial, readyTrial } from '../src/contract-trial.js';
import { contractArts } from '../src/contract-data.js';
import { summonCommands } from '../src/summon-data.js';
import { summonAction } from '../src/contract.js';
import { selectionCasts } from '../src/contract-cast.js';
import { equipArt, beginArt } from '../src/careers.js';
import { makeCombatFeedback } from '../src/combat-feedback.js';
import { numberLayout, hitLabel } from '../assets/damage.js';
import { drawPactCast, pactColor } from '../assets/pact-cast.js';
import { artEffect } from '../assets/powers.js';
import { jobCombat } from '../src/job-combat.js';

function field(s=readyTrial(0),xs=[540]) {
  s.hero.x=500;s.hero.dir=1;
  Object.assign(s.floor,{loot:[],objects:[],ledges:[],blocks:[],
    enemies:xs.map(x=>({...monster(x),hp:10000,max:10000}))});
  return s;
}
function tick(s,i={},roll=.99) {
  const numbers=[],casts=[];
  step(s,i,STEP,(k,_,x,y,cue,n)=>{
    if(n) numbers.push(n);
    if(k==='place' && cue) casts.push(cue);
  },()=>roll);
  return {numbers,casts};
}
test('雙犬、主人與暴擊各自回報，飄字總數值等於同一隻怪的扣血',()=>{
  for(const roll of [0,.99]) {
    const s=field(),m=s.floor.enemies[0];
    for(const u of s.hero.pack.units) u.dx=22;
    const {numbers}=tick(s,{attack:true},roll);
    assert.deepEqual(numbers.map(n=>n.source),['hero','spirit','spirit']);
    assert.ok(numbers.every(n=>n.critical===(roll===0)));
    assert.equal(numbers.reduce((n,v)=>n+v.amount,0),10000-m.hp);
  }
});
test('神罰靈彈的連鎖與追加段帶入暴擊結果，印記仍只落在原目標',()=>{
  const s=field(contractTrial(9),[540,606]),[a,b]=s.floor.enemies;
  const {numbers}=tick(s,{attack:true},0);
  assert.equal(numbers.length,4);
  assert.ok(numbers.every(n=>n.source==='hero'&&n.critical));
  for(const m of [a,b]) assert.equal(numbers.filter(n=>n.target===m).reduce((t,v)=>t+v.amount,0),10000-m.hp);
  assert.equal(a.seal,1);assert.ok(!b.seal);
});
test('窮奇撕裂確實顯示三段，流血另算，沒有多算一次技能或暴擊',()=>{
  const s=field(readyTrial(4)),m=s.floor.enemies[0];
  const first=tick(s,{},0).numbers;
  assert.equal(first.length,3);
  assert.ok(first.every(n=>n.critical&&n.source==='spirit'));
  s.hero.pack.clock=1;
  const second=tick(s).numbers;
  assert.equal(second.length,1);assert.equal(second[0].source,'status');
  assert.equal([...first,...second].reduce((n,v)=>n+v.amount,0),10000-m.hp);
});
test('柱面命中沿用實扣耐久，牆後敵人不出數字，失敗施法沒有殘影',()=>{
  const s=field(contractTrial(7),[600]);
  s.floor.blocks=[{x:556,w:24,h:150,hp:1,max:4}];
  const {numbers,casts}=tick(s,{third:true});
  assert.deepEqual(casts[0].targets.map(v=>v.x),[544]);
  assert.equal(numbers.length,1);assert.equal(numbers[0].amount,1);
  assert.equal(numbers[0].kind,'pillar');
  assert.deepEqual(tick(s,{third:true}).casts,[]);
  const empty=field(contractTrial(7),[]);
  assert.deepEqual(tick(empty,{third:true}),{numbers:[],casts:[]});
});
test('指定夥伴在選擇成功時才播一次，躍遷與束縛保留施放時位置',()=>{
  const s=field(readyTrial(8)),p=s.hero,events=[];
  const emit=(k,_,x,y,cue)=>{if(k==='place') events.push(cue);};
  beginArt(p,2,emit);beginArt(p,2,emit,{id:3});
  assert.equal(events.length,0);
  p.pack.units[9].dx=27;
  beginArt(p,2,emit,{id:9});beginArt(p,2,emit,{id:9});
  assert.equal(events.length,1);assert.equal(events[0].chosen,527);
  assert.ok(equipArt(p,2,'bind'));
  const bind=tick(s,{third:true}).casts[0];
  s.floor.enemies[0].x=900;assert.equal(bind.targets[0].x,540);
  assert.ok(equipArt(p,2,'blink'));
  const blink=tick(s,{third:true}).casts[0];
  assert.equal(blink.from,500);assert.equal(blink.x,p.x);assert.ok(blink.x>500);
});
test('飄字錯開、合計、分流、不混入同座標的其他敵人，暫停及清除不留殘影',()=>{
  const q=makeCombatFeedback(),a={},b={};
  for(const target of [a,b]) for(let i=0;i<7;i++) q.hit(123,244,{amount:3,source:'spirit',target});
  q.hit(123,244,{amount:5,source:'spirit',critical:true,target:a});
  q.hit(125,244,{amount:0,source:'hurt'});
  assert.deepEqual(q.numbers.map(n=>n.count),[1,1,5,1,1,5,1]);
  assert.equal(q.numbers.reduce((t,v)=>t+v.amount,0),47);
  assert.equal(numberLayout(q.numbers,0,360,0).length,1);
  q.advance(.2);
  q.cast({key:'bind',targets:[]});
  const before=structuredClone([q.numbers,q.casts]);
  const labels=numberLayout(q.numbers,0,360,0);
  assert.equal(labels.length,7);
  for(const [i,v] of labels.entries()) for(const w of labels.slice(i+1)) {
    assert.ok(Math.abs(v.x-w.x)>=v.half+w.half||v.y-w.y>=v.height);
  }
  q.advance(0);assert.deepEqual([q.numbers,q.casts],before);
  q.advance(2);assert.equal(q.numbers.length+q.casts.length,0);
  for(let j=0;j<100;j++) {q.hit(j,200,{amount:1,source:'hero'});q.cast({key:'bind'});}
  assert.equal(q.numbers.length,40);assert.equal(q.casts.length,6);
  q.clear();assert.equal(q.numbers.length+q.casts.length,0);
  assert.equal(hitLabel(1.5999999),'1.6');
});
test('大量同時命中依來源及目標合計，總傷害和段數不變',()=>{
  const q=makeCombatFeedback();
  for(let i=0;i<4;i++) {
    const target={};
    for(let j=0;j<6;j++) q.hit(180+45*i,245,{source:'spirit',target,amount:j+1});
  }
  q.advance(.2);
  const bars=numberLayout(q.numbers,0,580,0);
  assert.equal(bars.length,4);assert.ok(bars.every(v=>v.n.amount===21&&v.n.count===6));
  assert.equal(q.numbers.length,12);
});

function brush() {
  let depth=0,marks=0;
  const c=new Proxy({save(){depth++;},restore(){depth--;},createRadialGradient:gradient,
    createLinearGradient:gradient,globalAlpha:1},{get:(v,k)=>v[k]??((...args)=>{
      if(['fill','stroke','fillRect'].includes(k)) marks++;
      for(const n of args) if(typeof n==='number') assert.ok(Number.isFinite(n),k);
    })});
  function gradient(){return {addColorStop(){}};}
  return {c,check:key=>{assert.equal(depth,0,key);assert.ok(marks>0,key);}};
}
test('所有契約實戰招式與四指令都有獨立演出，畫筆收回且不修改施法資料',()=>{
  for(const key of [...Object.keys(contractArts),...Object.keys(summonCommands)]) {
    const s=field(readyTrial(9)),p=s.hero;
    summonAction(p,'allOn');p.pack.units[0].hp=0;p.pack.units[0].out=false;
    s.floor.enemies[0].seal=2;
    for(const u of p.pack.units) u.attack=3;
    if(!['awaken','summon'].includes(key)) assert.ok(equipArt(p,2,key),key);
    let fx;
    if(key==='summon') fx={key,x:p.x,y:p.y,xs:[p.x]};
    else if(selectionCasts.includes(key)) beginArt(p,2,(_,msg,x,y,cue)=>fx=cue,{id:4});
    else fx=tick(s,{third:true}).casts[0];
    assert.equal(fx?.key,key,key);assert.ok(pactColor(fx),key);
    const {c,check}=brush(),before=structuredClone(fx);
    for(const age of [0,.28,.56]) for(const front of [false,true]) drawPactCast(c,{...fx,life:.57,age},front);
    check(key);assert.deepEqual(fx,before);
  }
});
test('其餘五職的 25 個技能在左右方向都能繪製',()=>{
  for(const job of jobCombat.slice(0,5)) for(const fx of job.arts) for(const dir of [-1,1]) {
    const {c,check}=brush();
    artEffect(c,{x:80,y:230,dir,career:{fx,flash:.3}},.1);check(fx);
  }
});
test('刀客五招雙向演出、練習劍、三段揮劍與試煉預警不改戰鬥資料',()=>{
  const p=swordTrial(4).hero;
  for(const dir of [-1,1]) for(const fx of p.career.slots) {
    Object.assign(p.career,{fx,flash:.3});
    p.dir=dir;p.swordplay.guard=fx==='bladeGuard'?.5:0;
    const before=structuredClone(p),{c,check}=brush();
    artEffect(c,p,.1);check(fx);
    practiceBlade(c);
    for(const chain of [1,2,3]) swordCombo(c,{...p.swordplay,chain},.3);
    swordWarning(c,{mark:{left:450,right:620},decision:.5,duration:1});
    check(fx);assert.deepEqual(p,before);
  }
});
test('受傷顯示扣除護盾後的傷害，完全吸收不跳零',()=>{
  for(const shield of [4,30]) {
    const s=field(contractTrial(0),[518]),p=s.hero,hp=p.hp;
    p.pack.shield=shield;
    Object.assign(s.floor.enemies[0],{wind:STEP,target:'hero'});
    const q=makeCombatFeedback();
    for(const n of tick(s).numbers) q.hit(p.x,p.y,n);
    assert.equal(hp-p.hp,Math.max(0,14-shield));
    if(shield>14) assert.equal(q.numbers.length,0);
    else {
      assert.equal(q.numbers[0].source,'hurt');
      assert.equal(q.numbers[0].amount,hp-p.hp);
    }
  }
});
