import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, STEP, monster } from '../src/data.js';
import { fighterStep, step } from '../src/game.js';
import { attackPower, award, needed } from '../src/workshop.js';
import { beginArt, advanceArts, remaining, equipArt } from '../src/careers.js';
import { primarySlot } from '../src/skill-bar.js';
import { newArrival, prepareRecreation } from '../src/routes.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { summonTierEnd, awaitingTrial, summonLevel } from '../src/summon-data.js';
import { swordTrial } from '../src/sword-trial.js';
import { swordPoints, trainSword, parrySword } from '../src/sword.js';
import { specialGauge } from '../src/vitals.js';
import { artsPage } from '../src/role-ui.js';
import { promotionTrial, raidTrial } from '../src/promotion-trial.js';
import { beginPromotion, advancePromotion, settlePromotion, promotionReason } from '../src/promotion.js';
import { promotionPanel } from '../src/promotion-ui.js';
import { beginRaid, advanceRaid, raidHit } from '../src/raid.js';
import { currentStory } from '../src/story.js';
import { SWORDSMAN, swordKit } from '../src/sword-data.js';

const rng=()=>.71,none=()=>{};
function reloadSword(s) {
  const file=trialStore(),db=()=>storage(()=>file,assert.fail);
  assert.ok(db().write(s));
  assert.deepEqual(db().read(),s);
}
function practice(tier=0) {
  const s=swordTrial(tier);
  Object.assign(s.hero,{x:520,y:BASE,dir:1});
  Object.assign(s.floor,{open:true,started:true,aperture:1,blocks:[],ledges:[],enemies:[552,573].map(x=>({...monster(x),hp:500,max:500}))});
  return s;
}
const press=(s,keys)=>fighterStep(s,keys,STEP,none,rng);
test('刀客就職、第二層引導、劍心與角色重建',()=>{
  const s=swordTrial(0,true),p=s.hero;
  for(const cmd of ['job-'+SWORDSMAN,'route-2','start']) assert.ok(newArrival(s,cmd));
  p.story={route:1};
  assert.match(currentStory(s)?.lines.join(''),/架劍/);
  assert.deepEqual(p.career.slots,swordKit.arts);
  assert.deepEqual(specialGauge(p),{name:'劍心',max:100,current:0});
  assert.equal(p.pack,undefined);
  assert.ok(!trainSword(p,'reach'));
  reloadSword(s);
  const next=prepareRecreation(s,rng);
  assert.equal(next.hero.swordplay,undefined);
  assert.deepEqual(next.home,s.home);
});
test('三連劍長按命中每次計一次，第三段雙倍，超時或打空不續段',()=>{
  const s=practice(),p=s.hero,a=p.swordplay,damage=attackPower(p);
  for(let i=0;i<46;i++) press(s,{attack:true});
  for(const m of s.floor.enemies) assert.equal(m.hp,500-4*damage);
  assert.equal(a.focus,22);assert.equal(a.chain,3);
  advanceArts(p,1.36);
  assert.equal(a.chain,0);
  s.floor.enemies=[];p.swing=0;press(s,{attack:true});
  assert.equal(a.chain,0);assert.equal(a.focus,22);
});
test('劍氣不穿障礙，資源不足不扣劍心或冷卻，換到 J 也要支付',()=>{
  const s=practice(),p=s.hero,a=p.swordplay;
  a.focus=5;s.floor.blocks=[{x:542,w:10,h:100,hp:8,max:8}];
  press(s,{skill:true});assert.equal(a.focus,0);
  assert.ok(s.floor.blocks[0].hp<8);
  assert.equal(s.floor.enemies[0].hp,500);
  assert.ok(equipArt(p,primarySlot,'drawCut'));
  const input={attack:true,attackStart:true};
  a.focus=5;a.mp=1;press(s,input);
  assert.equal(remaining(p,'drawCut'),0);assert.ok(a.mp>1 && a.mp<2);
  s.floor.blocks=[];p.career.timers.moonCut=0;a.mp=16;
  press(s,{skill:true});assert.equal(a.focus,16);
  press(s,input);assert.equal(a.focus,21);assert.ok(remaining(p,'drawCut')>0);
  press(s,{fifth:true});assert.equal(remaining(p,'thousandCuts'),0);
  a.mp=19;press(s,{fifth:true});assert.equal(a.focus,31);assert.ok(a.mp>9 && a.mp<10);
});
test('街頭格擋可防第一隻怪物，後續攻擊正常扣血',()=>{
  const s=practice(),p=s.hero,hp=p.hp;
  p.swordplay.focus=5;const m=monster(p.x+17);s.floor.enemies=[m];
  Object.assign(m,{wind:STEP,target:'hero'});
  step(s,{fourth:true},STEP,none,rng);
  assert.equal(p.hp,hp);assert.equal(p.swordplay.focus,20);
  Object.assign(m,{wind:STEP,target:'hero'});
  step(s,{},STEP,none,rng);
  assert.ok(p.hp<hp);
});
test('架劍只防一次，擋下擊退並強化下次有效命中，反擊可逾時',()=>{
  const s=practice(),p=s.hero,a=p.swordplay,hp=p.hp;
  a.focus=91;press(s,{fourth:true});
  raidHit(p,{dir:1},8,true,none,true);
  assert.equal(p.hp,hp);assert.equal(p.vx,0);assert.equal(a.focus,100);
  raidHit(p,{},8,false,none);assert.ok(p.hp<hp);
  const ms=s.floor.enemies;s.floor.enemies=[];press(s,{attack:true});assert.ok(a.riposte);
  s.floor.enemies=ms;p.swing=0;
  press(s,{attack:true});assert.equal(a.riposte,0);
  assert.equal(ms[0].hp,500-1.5*attackPower(p));
  advanceArts(p,6);beginArt(p,3,none);advanceArts(p,.66);
  assert.equal(parrySword(p,none),false);
  advanceArts(p,6);beginArt(p,3,none);assert.ok(parrySword(p,none));advanceArts(p,3);
  assert.equal(a.riposte,0);
});
test('三路刀術依角色階級限制配點，實際作用、存檔及非法點數保護',()=>{
  const s=swordTrial(9),p=s.hero,a=p.swordplay;
  assert.equal(swordPoints(p),9);
  assert.ok(!trainSword(p,'__proto__'));
  for(let i=0;i<5;i++) assert.ok(trainSword(p,'chain'));
  assert.ok(!trainSword(p,'chain'));
  for(const k of ['reach','guard','guard','guard']) assert.ok(trainSword(p,k));
  assert.ok(!trainSword(p,'reach'));assert.equal(swordPoints(p),0);
  assert.match(artsPage(p),/連鋒/);
  a.focus=5;beginArt(p,3,none);assert.equal(a.guard,.8);
  reloadSword(s);
  for(const change of [q=>q.focus=101,q=>q.chain=3,q=>q.guard=3,q=>q.tree.guard=4,q=>q.tree.reach=-1]) {
    const copy=structuredClone(s);change(copy.hero.swordplay);
    assert.equal(storage(trialStore,none).write(copy),false);
  }
  const arena=practice(9),hero=arena.hero,m=arena.floor.enemies[0];
  hero.swordplay.tree={...a.tree};hero.swordplay.focus=5;m.x=hero.x+185;
  press(arena,{second:true});assert.ok(m.hp<500);
});
test('刀客封頂保留超額經驗，問劍落敗或存檔失敗不改原角色',()=>{
  const s=promotionTrial(0,true),p=s.hero;
  p.rank--;assert.match(promotionReason(s),/99/);
  award(p,needed(p)+105);
  assert.ok(awaitingTrial(p));assert.equal(p.rank,99);assert.equal(p.xp,105);
  const before=structuredClone(s),match=beginPromotion(s);
  for(let i=0;i<6000 && !match.battle.duel.result;i++) advancePromotion(match,{},none,rng);
  assert.equal(match.battle.duel.result,'lost');assert.ok(!settlePromotion(s,match,assert.fail));
  assert.deepEqual(s,before);
  const retry=beginPromotion(s);retry.battle.duel.result='won';
  assert.ok(!settlePromotion(s,retry,()=>false));assert.deepEqual(s,before);
  assert.ok(settlePromotion(s,retry,()=>true));assert.equal(s.hero.rank,101);assert.equal(s.hero.xp,2);
  assert.ok(!settlePromotion(s,retry,assert.fail));reloadSword(s);
});
test('九次問刀實戰都能靠走位、跳躍和架劍晉階，保留場外配置',()=>{
  for(let n=0;n<9;n++) {
    const s=promotionTrial(n,true);
    s.hero.swordplay.focus=2;
    assert.match(promotionPanel(s,'promotion',n,true)[1],/刀痕/);
    const m=beginPromotion(s),d=m.battle.duel,p=m.battle.hero,r=m.opponent.hero;
    assert.equal(p.swordplay.focus,0);
    assert.ok(!trainSword(p,'guard'));
    let parried=false;
    while(!d.result) {
      const dx=r.x-p.x,a=p.swordplay,c=p.career.timers;
      const keys={attack:true,axis:Math.abs(dx)>70?Math.sign(dx):0,skill:!c.moonCut,
        fourth:d.mark && d.decision<.25 && !c.bladeGuard,jump:d.mark && d.decision<.22 && !a.guard && c.bladeGuard};
      if(a.mp>=18 && !c.thousandCuts) keys.fifth=true;
      else if(a.mp>=9 && !c.drawCut) keys.second=true;
      advancePromotion(m,keys,none,rng);
      if(a.riposte) parried=true;
    }
    assert.ok(parried);assert.equal(d.result,'won');assert.ok(settlePromotion(s,m,()=>true));
    assert.equal(s.hero.swordplay.focus,2);assert.equal(swordPoints(s.hero),n+1);
    assert.equal(s.hero.rank,summonTierEnd(n)+1);
    assert.equal(summonLevel(s.hero.rank).tier,n+1);reloadSword(s);
    if(n===8) assert.match(promotionReason(s),/最高階/);
  }
});
test('十階公會副本均能以刀客攻擊，鏡像保護不累積劍心',()=>{
  for(let n=0;n<10;n++) {
    const s=raidTrial(n,'fang',true),m=beginRaid(s),p=m.battle.hero,boss=m.battle.floor.enemies[0];
    assert.equal(m.battle.duel.tier,n);p.x=boss.x-40;
    const hp=boss.hp;
    advanceRaid(m,{attack:true},none,rng);
    assert.ok(boss.hp<hp);assert.equal(p.swordplay.focus,6);
    if(n===3) {
      m.battle.duel.room.mirrors={index:1};
      pressMirror(m,p);
    }
    assert.equal(s.hero.swordplay.focus,0);
  }
});
function pressMirror(m,p) {
  const hp=m.battle.floor.enemies[0].hp;
  advanceRaid(m,{skill:true},none,rng);
  assert.equal(p.swordplay.focus,1);assert.equal(m.battle.floor.enemies[0].hp,hp);
}
