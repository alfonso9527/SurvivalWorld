import test from 'node:test';
import assert from 'node:assert/strict';
import { storage } from '../src/save.js';
import { trialStore, contractTrial } from '../src/contract-trial.js';
import { swordTrial } from '../src/sword-trial.js';
import { beginPromotion, advancePromotion, settlePromotion } from '../src/promotion.js';
import { beginRaid, advanceRaid } from '../src/raid.js';
import { promotionTrial, raidTrial } from '../src/promotion-trial.js';
import { artTitle, equipArt, known, defaultJobArts, removeArt, beginArt, advanceArts, recharge } from '../src/careers.js';
import { skillTreePage } from '../src/contract-ui.js';
import { artsPage } from '../src/role-ui.js';
import { swordSP, learnSword, swordLearnReason, swordTree, advancedSwordArts } from '../src/sword-tree.js';
import { swordPoints, trainSword, validSword, parrySword } from '../src/sword.js';
import { basicAttack } from '../src/job-combat.js';
import { bladeCost, bladeTempo } from '../src/sword-focus.js';
import { swordStrike, bladeShape } from '../src/sword-combat.js';
import { contractTree } from '../src/contract-data.js';
import { summonTierEnd } from '../src/summon-data.js';
import { award, needed } from '../src/workshop.js';
import { fighterStep } from '../src/game.js';
import { monster, STEP } from '../src/data.js';
import { artEffect } from '../assets/powers.js';
const none=()=>{},rng=()=>.82;
function roundTrip(s) {
  const store=trialStore(),db=()=>storage(()=>store,assert.fail);
  assert.ok(db().write(s));assert.deepEqual(db().read(),s);
}
function learn(p,...keys) {
  for(const k of keys) assert.match(learnSword(p,k),/已學習/,k);
}
const subjects=(tree,t)=>Object.values(tree).filter(d=>d.tier===t);
test('刀客 1～8 階對照召喚師項目，九階六招，逐級驗證 SP 費用、解鎖和等級上限',()=>{
  const p=swordTrial(0).hero;
  assert.equal(swordSP(p),98);
  for(let t=1;t<=9;t++) {
    const rows=subjects(swordTree,t);
    if(t<9) assert.deepEqual(rows.map(d=>d.kind).sort(),subjects(contractTree,t).map(d=>d.kind).sort());
    else assert.deepEqual(rows.filter(d=>d.art).map(d=>d.name),['疾風連牙','流影裂空','破曉','百影斬','終式・寂滅','終焉']);
    assert.ok(rows.every(d=>swordLearnReason(p,d.key)==='尚未開放'));
    p.rank=summonTierEnd(t-1)+1;
    for(const d of rows) {
      assert.equal(d.cost,t*5);
      for(let i=1;i<=d.max;i++) {
        const left=swordSP(p);
        learn(p,d.key);
        assert.equal(p.swordplay.sp[d.key],i);
        assert.equal(swordSP(p),left-t*5);
      }
      assert.equal(learnSword(p,d.key),'已滿級');
      assert.equal(known(p,d.key),!!d.art);
    }
    p.rank=summonTierEnd(t);
  }
  assert.equal(Object.keys(p.swordplay.sp).length,65);
  assert.equal(swordSP(p),1269);
  assert.ok(validSword(p));
});
test('既有刀客按累計等級取得 SP，原有三路點數、配置、冷卻和劍心保持',()=>{
  const s=swordTrial(3),p=s.hero;
  assert.ok(trainSword(p,'reach'));assert.ok(equipArt(p,5,'moonCut'));
  p.career.timers.moonCut=1.5;p.swordplay.focus=4;
  const before=structuredClone(p.career),a=p.swordplay;
  assert.ok(!Object.hasOwn(a,'sp'));roundTrip(s);
  const n=swordSP(p);learn(p,'twinStar','moonSpirit','roundMoon');
  assert.equal(swordSP(p),n-20);assert.equal(swordPoints(p),2);
  assert.deepEqual(p.career,before);assert.equal(a.focus,4);assert.equal(a.tree.reach,1);
  assert.equal(basicAttack(p).name,'雙星連劍');assert.equal(artTitle(p,'moonCut'),'圓月斬');
  assert.match(artsPage(p),/圓月斬/);roundTrip(s);
  p.rank--;p.xp=0;award(p,needed(p));assert.equal(swordSP(p),n-20);
});
test('不跳過前置、不跨職，拒收超階、畸形、冒用技能及無效劍式',()=>{
  const s=swordTrial(1),p=s.hero;
  assert.equal(learnSword(p,'tripleStar'),'尚未開放');
  assert.match(learnSword(swordTrial(9).hero,'worldCut'),/定心/);
  assert.equal(learnSword(p,'__proto__'),'尚未開放');
  assert.equal(learnSword(contractTrial(9).hero,'swiftPierce'),'尚未開放');
  assert.ok(!equipArt(p,5,'swiftPierce'));
  for(const sp of [[],null,{worldCut:1},{swiftPierce:4},{swiftForm:-1},{skyBlade:1},{fake:1},{keenEdge:1.2}]) {
    const v=structuredClone(s);v.hero.swordplay.sp=sp;
    assert.ok(!storage(trialStore,none).write(v));
  }
  for(const invalid of [q=>q.stance='swiftForm',q=>q.focus=101,q=>q.mp=-1,q=>q.mp=101,q=>q.buff={starArray:7}]) {
    const v=structuredClone(s);invalid(v.hero.swordplay);assert.ok(!storage(trialStore,none).write(v));
  }
  p.career.timers.worldCut=3;assert.ok(!storage(trialStore,none).write(s));
});
test('技能樹顯示本階與鎖定招式，九階試招覆蓋全部項目，正式待就職不送技能',()=>{
  for(let t=0;t<=9;t++) {
    const s=swordTrial(t,false,true),p=s.hero,html=skillTreePage(p);
    const pages=Array.from({length:10},(_,n)=>skillTreePage(p,n));
    assert.equal(html,pages[t]);
    assert.equal(html.match(/role="tab"/g).length,10);
    assert.equal(html.match(/data-tier=/g).length,1);
    assert.equal(pages.join('').match(/data-act="learn-/g).length,65);
    assert.doesNotMatch(pages.join(''),/undefined|NaN/);
    for(const d of Object.values(swordTree)) {
      assert.equal(p.swordplay.sp?.[d.key],d.tier<=t?d.max:undefined);
      assert.ok(pages[d.tier].includes(d.name));
    }
    roundTrip(s);
  }
  assert.equal(swordTrial(9,true,true).hero.swordplay,undefined);
});
for(const [key,art] of Object.entries(advancedSwordArts)) {
  test('高階刀術實戰、左右特效與讀檔 · '+art.name,()=>{
    const s=swordTrial(9,false,true),p=s.hero,a=p.swordplay;
    defaultJobArts(p);assert.ok(equipArt(p,1,key));
    if(key==='firstScroll' || key==='secondScroll') a.focus=20;
    p.x=600;p.dir=1;p.hp=50;
    const m={...monster(636),hp:500,max:500};
    Object.assign(s.floor,{blocks:[],enemies:[m],ledges:[],open:true,started:true,aperture:1});
    if(key==='storedEdge') a.mp=0;
    if(art.mp) {
      a.mp=art.mp-1;
      assert.equal(beginArt(p,1,none),undefined);
      assert.equal(a.mp,art.mp-1);assert.equal(p.career.timers[key],undefined);
      a.mp=100;
    }
    const atCast=recharge(p,key);
    const result=fighterStep(s,{second:true},STEP,none,rng);
    assert.equal(result,key);
    // 解放本身先給增益再計冷卻。寂滅先計合招冷卻，才由內部第一刀啟動解放。
    assert.equal(p.career.timers[key],key==='edgeDomain'?atCast*.8:atCast);
    // 先支付劍心，首擊重新蓄滿後的下一段才有額外回魔。
    if(art.mp) assert.equal(a.mp,100-art.mp);
    if(art.finish) {
      assert.ok(m.hp<500);
      for(let i=0;i<70;i++) fighterStep(s,{},STEP,none,rng);
      assert.ok(p.x>m.x);
    }
    if(art.hit) assert.ok(m.hp<500,key);
    if(art.kind==='開關') assert.equal(a.stance,key);
    if(key==='storedEdge') assert.equal(a.mp,50+7*STEP);
    if(key==='lotusGuard') assert.ok(a.guard>1.4);
    if(key==='starArray'||key==='edgeDomain') assert.ok(a.buff[key]>0);
    for(const dir of [-1,1]) {
      let depth=0,marks=0;
      const c=new Proxy({save(){depth++;},restore(){depth--;},createRadialGradient(){return {addColorStop(){}};}},{get:(o,k)=>o[k]??((...args)=>{
        for(const n of args) if(typeof n==='number') assert.ok(Number.isFinite(n),key);
        if(['fill','stroke','fillRect'].includes(k)) marks++;
      })});
      p.dir=dir;
      for(const flash of [.39,.21,.04]) {p.career.flash=flash;artEffect(c,p,.4);}
      assert.ok(marks>0);assert.equal(depth,0);
    }
    roundTrip(s);
  });
}
test('兩種劍式互斥，換鍵保留開關，卸下後停止；進化保留原冷卻',()=>{
  const p=swordTrial(9,false,true).hero,a=p.swordplay;
  a.focus=10;assert.ok(equipArt(p,1,'swiftForm'));assert.ok(equipArt(p,2,'flyingForm'));
  beginArt(p,1,none);assert.equal(bladeTempo(a),1.24);
  beginArt(p,2,none);assert.equal(bladeTempo(a),1);assert.equal(basicAttack(p).range,158);
  assert.ok(equipArt(p,5,'flyingForm'));assert.equal(a.stance,'flyingForm');
  removeArt(p,5);assert.equal(a.stance,undefined);
  assert.equal(basicAttack(p).name,'無影連劍');
  assert.equal(artTitle(p,'thousandCuts'),'無極劍');assert.equal(bladeCost(a,'thousandCuts'),14);
});
test('劍舞、解放、三連進化及格擋按時限生效，不重複回復',()=>{
  const p=swordTrial(9,false,true).hero,a=p.swordplay;
  assert.equal(a.focus,100);assert.ok(bladeShape(a,'cragCut').radial);
  assert.equal(bladeShape(a,'flyingBlade').limit,undefined);
  assert.equal(bladeShape(a,'rainBlades').freeze,1.65);
  a.chain=2;a.window=1;assert.ok(basicAttack(p).radial);
  const power=()=>swordStrike(p,null,basicAttack(p)).scale;
  const old=power();equipArt(p,1,'starArray');beginArt(p,1,none);
  assert.ok(power()>old);advanceArts(p,10);assert.ok(!a.buff.starArray);
  p.hp=31;a.focus=5;equipArt(p,3,'bladeGuard');beginArt(p,3,none);assert.ok(parrySword(p,none));
  assert.equal(a.riposte,4.5);assert.equal(p.hp,37);assert.equal(a.focus,26);
  assert.ok(!parrySword(p,none));assert.equal(p.hp,37);
});
test('每階試煉先預告當階招，轉階結算原配點保留，副本不帶場外增益',()=>{
  for(let t=0;t<9;t++) {
    const s=promotionTrial(t,true,true),p=s.hero,sp=swordSP(p);
    const m=beginPromotion(s),d=m.battle.duel;
    for(let i=0;i<360&&!d.mark;i++) advancePromotion(m,{},none,rng);
    assert.equal(swordTree[d.mark.key].tier,t+1);
    assert.equal(swordSP(m.battle.hero),sp);assert.equal(m.battle.hero.swordplay.focus,0);
    d.result='won';assert.ok(settlePromotion(s,m,()=>true));
    assert.equal(swordSP(s.hero),sp+1);assert.deepEqual(p.swordplay.sp,s.hero.swordplay.sp);
    roundTrip(s);
  }
  const s=raidTrial(9,'fang',true,true),a=s.hero.swordplay;
  a.buff={starArray:4};
  const m=beginRaid(s);
  assert.ok(!m.battle.hero.swordplay.buff);assert.equal(m.battle.hero.swordplay.sp.worldCut,3);
  advanceRaid(m,{attack:true},none,rng);
  assert.equal(a.buff.starArray,4);roundTrip(s);
});
