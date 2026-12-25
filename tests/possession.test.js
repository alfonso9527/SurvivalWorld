import test from 'node:test';
import assert from 'node:assert/strict';
import { contractTrial, trialStore } from '../src/contract-trial.js';
import { contractTree } from '../src/contract-data.js';
import { summonAction, activeUnits, spiritStats, manaDrain, spLeft, learnContract } from '../src/contract.js';
import { contractPage } from '../src/contract-ui.js';
import { validPack } from '../src/contract-save.js';
import { equipArt, removeArt, beginArt, advanceArts, recharge, known, remaining } from '../src/careers.js';
import { attackPower } from '../src/workshop.js';
import { sacrificeCost } from '../src/talents.js';
import { storage } from '../src/save.js';
import { STEP } from '../src/data.js';
import { fighterStep, settleHealth } from '../src/game.js';
import { labPanel } from '../src/combat-lab-ui.js';
import { combatLab, selectLabBuild, labKeys } from '../src/combat-lab.js';
import { raidTrial } from '../src/promotion-trial.js';
import { beginRaid, advanceRaid } from '../src/raid.js';
import { possessionBack, possessionCrown } from '../assets/possession.js';

const quiet=()=>{},random=()=>.73;
function squad() {
  const s=contractTrial(9),p=s.hero;
  summonAction(p,'allOn');
  assert.ok(equipArt(p,4,'possession'));
  return s;
}
function roundTrip(s) {
  const db=trialStore(),store=()=>storage(()=>db,assert.fail);
  assert.ok(store().write(s));
  const restored=store().read();
  assert.deepEqual(restored,s);
  return restored;
}
function cast(p) {
  assert.equal(beginArt(p,4,quiet),'possession');
  assert.equal(remaining(p,'possession'),30);
  assert.equal(activeUnits(p).length,0);
}
test('附生僅限九階，舊角色須學習，空隊施放不收費或進冷卻',()=>{
  const lower=contractTrial(8).hero;
  assert.equal(known(lower,'possession'),false);
  assert.equal(equipArt(lower,4,'possession'),false);
  assert.equal(learnContract(lower,'possession'),'尚未開放');
  const s=contractTrial(9);
  delete s.hero.pack.sp.possession;
  const p=roundTrip(s).hero,points=spLeft(p);
  assert.ok(!known(p,'possession'));
  assert.match(learnContract(p,'possession'),/萬靈附生/);
  assert.equal(points-spLeft(p),45);
  assert.equal(contractTree.possession.max,1);
  equipArt(p,4,'possession');
  const before=structuredClone(p);
  assert.equal(beginArt(p,4,quiet),undefined);
  assert.deepEqual(p,before);
});
test('十一隻出戰夥伴各取物攻或魔攻，生命按實際剩餘合併，不重複算分身或土螻共生',()=>{
  const s=squad(),p=s.hero,a=p.pack;
  p.hp-=30;a.units[3].hp-=9;
  a.riding=true;
  assert.ok(equipArt(p,1,'avatar'));
  beginArt(p,1,quiet,{id:9});assert.ok(a.avatar);
  const cost=sacrificeCost(p),mp=a.mp;
  let power=attackPower(p),hp=p.hp,life=p.max;
  for(const u of a.units) {
    const stat=spiritStats(p,u);
    power+=[2,4,6,7,9,10].includes(u.id)?stat.magic:stat.physical;
    hp+=u.hp;life+=stat.max;
  }
  cast(p);
  assert.equal(a.possession.ids.length,11);
  assert.ok(Math.abs(attackPower(p)-power)<1e-8);
  assert.equal(p.hp,hp);assert.equal(p.max,life);
  assert.equal(sacrificeCost(p),cost);
  assert.equal(a.mp,mp);assert.equal(manaDrain(p),0);
  assert.equal(a.avatar,null);assert.ok(!a.riding);
  assert.match(contractPage(p),/萬靈附生 30 秒 · 11 隻/);
  roundTrip(s);
});
test('僅附生出戰者，換鍵與讀檔不重置，冷卻套也在第 1800 幀同時解體、歸隊與再施放',()=>{
  const s=raidTrial(9,'clock'),p=s.hero;
  summonAction(p,'allOff');
  for(const id of [1,3,8]) summonAction(p,'on',id);
  p.pack.units[2].hp=0;
  const prior=attackPower(p),hp=p.hp,max=p.max,values=activeUnits(p).map(u=>u.hp);
  equipArt(p,4,'possession');assert.equal(recharge(p,'possession'),30);
  cast(p);
  assert.deepEqual(p.pack.possession.ids,[1,3,8]);
  removeArt(p,4);equipArt(p,5,'possession');
  for(let i=0;i<900;i++) advanceArts(p,STEP);
  const h=roundTrip(s).hero;
  h.hp/=2;
  for(let i=0;i<899;i++) advanceArts(h,STEP);
  assert.ok(h.pack.possession);assert.ok(!beginArt(h,5,quiet));
  advanceArts(h,STEP);
  assert.equal(remaining(h,'possession'),0);
  assert.equal(h.pack.possession,undefined);
  assert.equal(h.max,max);assert.equal(h.hp,hp/2);assert.equal(attackPower(h),prior);
  assert.deepEqual(activeUnits(h).map(u=>u.hp),values.map(x=>x/2));
  assert.equal(h.pack.units[2].hp,0);
  const pool=h.hp+activeUnits(h).reduce((n,u)=>n+u.hp,0);
  assert.equal(beginArt(h,5,quiet),'possession');
  assert.equal(h.hp,pool);
});
test('禁止重複召喚、復甦或解放偷出第二隊，鳳凰涅槃於附生解除後歸隊',()=>{
  const s=squad(),p=s.hero,a=p.pack;
  for(const id of [1,9]) {summonAction(p,'off',id);a.units[id].hp=0;}
  a.units[9].egg=STEP;
  cast(p);
  const mp=a.mp;
  for(const op of ['allOn','allOff','revive','on']) assert.match(summonAction(p,op,1),/附生/);
  for(const key of ['rallyPack','avatar','revive','remake']) {
    equipArt(p,1,key);
    assert.ok(!beginArt(p,1,quiet,{id:3}));
    assert.equal(remaining(p,key),0);
  }
  assert.equal(a.mp,mp);
  fighterStep(s,{},STEP,quiet,random);
  assert.equal(a.units[9].lives,1);assert.equal(activeUnits(p).length,0);
  const h=roundTrip(s).hero;
  advanceArts(h,30);
  assert.ok(h.pack.units[9].out);assert.ok(!h.pack.units[1].out);
  assert.ok(validPack(h));
});
test('附生期間治療不溢出或複製，讀檔拒絕偽造名單、數值或倒數',()=>{
  const p=squad().hero;
  p.hp=p.max-12;p.pack.units[0].hp-=30;
  cast(p);
  for(const change of [
    h=>h.pack.possession.ids.push(10),h=>h.pack.possession.ids.push(99),
    h=>h.pack.possession.attack*=2,h=>h.pack.possession.life++,
    h=>h.career.timers.possession=31,h=>h.career.timers.possession=0,
    h=>h.pack.units[0].out=h.pack.active=true,h=>delete h.pack.sp.possession
  ]) {
    const h=structuredClone(p);change(h);assert.equal(validPack(h),false);
  }
  p.hp+=20;const total=p.hp;
  advanceArts(p,30);assert.equal(p.hp,p.max);
  assert.equal(p.hp+activeUnits(p).reduce((n,u)=>n+u.hp,0),total);
});
test('九階試打按 O 收回十一隻夥伴，只有本人的靈彈命中，戰鬥分身與正式角色各自結算',()=>{
  const l=combatLab(true);selectLabBuild(l,'possession');
  const s=l.state,before=structuredClone(s),r=beginRaid(s),p=r.battle.hero;
  assert.equal(labKeys(p)[5],'萬靈附生');
  const hits=[];
  function tick(input) {
    advanceRaid(r,input,(_type,_text,_x,_y,_cue,data)=>{if(data?.amount) hits.push(data);},random);
  }
  tick({fifth:true});assert.equal(hits.length,0);
  tick({attack:true});assert.ok(hits.length>0);
  assert.ok(hits.every(hit=>hit.source==='hero'));
  assert.ok(attackPower(p)>attackPower(s.hero));
  assert.deepEqual(s,before);
  const base=s.hero.max;cast(s.hero);
  const frozen=structuredClone(s),duel=beginRaid(s).battle;
  assert.equal(duel.hero.max,base);assert.equal(activeUnits(duel.hero).length,11);
  assert.ok(!duel.hero.pack.possession);assert.deepEqual(s,frozen);
});
test('附生外觀隨每隻成員增減，正反向繪製不改角色或留下畫布狀態',()=>{
  const p=squad().hero;cast(p);
  for(const u of p.pack.units) for(const dir of [-1,1]) {
    const actor=structuredClone(p);
    actor.pack.possession.ids=[u.id];actor.dir=dir;
    const before=structuredClone(actor);
    let depth=0,marks=0;
    const brush={save(){depth++;},restore(){depth--;},scale:quiet,translate:quiet,
      createRadialGradient(){return {addColorStop:quiet};},
      fillRect(...numbers){assert.ok(numbers.every(Number.isFinite));marks++;}};
    possessionBack(brush,actor,.33,1,.5);possessionCrown(brush,actor,.33,1);
    assert.ok(marks>1);assert.equal(depth,0);assert.deepEqual(before,actor);
  }
});
test('附生不能抵銷致命疾病或把臨時生命留在死亡存檔',()=>{
  const s=squad(),p=s.hero;
  cast(p);p.health.poison=1234;
  settleHealth(s,1234,quiet);
  assert.ok(s.dead);
  assert.equal(p.hp,0);
  assert.equal(p.pack.possession,undefined);
  assert.ok(!p.pack.active);
  assert.equal(remaining(p,'possession'),0);
  roundTrip(s);
});
test('試打的萬靈附生按鍵提示跟隨換鍵與卸下',()=>{
  const lab=combatLab(true);
  selectLabBuild(lab,'possession');
  assert.match(labPanel(lab,false)[1],/按 O 召回夥伴/);
  equipArt(lab.state.hero,5,'possession');
  assert.match(labPanel(lab,false)[1],/按 J 召回夥伴/);
  removeArt(lab.state.hero,5);
  assert.match(labPanel(lab,false)[1],/已換下萬靈附生/);
});
