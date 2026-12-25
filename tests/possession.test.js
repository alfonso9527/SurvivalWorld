import test from 'node:test';
import assert from 'node:assert/strict';
import { contractTrial, trialStore } from '../src/contract-trial.js';
import { contractTree } from '../src/contract-data.js';
import { summonAction, activeUnits, spiritAttack, spiritStats, manaDrain, spLeft, learnContract } from '../src/contract.js';
import { contractPage } from '../src/contract-ui.js';
import { validPack } from '../src/contract-save.js';
import { equipArt, removeArt, beginArt, advanceArts, recharge, known, remaining } from '../src/careers.js';
import { toggleGear } from '../src/equipment.js';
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
const mainOf=(p,u)=>spiritAttack(u.id,spiritStats(p,u));
function cast(p) {
  const formation=structuredClone(activeUnits(p));
  assert.equal(beginArt(p,4,quiet),'possession');
  assert.equal(remaining(p,'possession'),30);
  assert.deepEqual(activeUnits(p),formation);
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
  assert.ok(equipArt(p,2,'ride'));
  assert.equal(beginArt(p,2,quiet),'ride');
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
  assert.ok(a.avatar);assert.ok(a.riding);
  for(const u of [...a.units,a.avatar]) assert.equal(mainOf(p,u),attackPower(p));
  assert.equal(contractPage(p).match(/出戰 · 同步中/g).length,11);
  assert.match(contractPage(p),/萬靈附生 30 秒 · 11 隻/);
  roundTrip(s);
});
test('僅附生出戰者，換鍵與讀檔不重置，冷卻套也在第 1800 幀同時解除同步與再施放',()=>{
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
test('同步套用物攻或魔攻，換裝即時生效，重複查詢和再次施放不疊乘',()=>{
  const p=squad().hero,a=p.pack;
  const original=a.units.map(u=>spiritStats(p,u));
  p.owned.blade=true;
  cast(p);
  const first=attackPower(p);
  for(let n=0;n<4;n++) {
    assert.ok(toggleGear(p,'blade'));
    assert.equal(attackPower(p),first+Number(p.wear.blade));
    for(const u of a.units) {
      const key=[2,4,6,7,9,10].includes(u.id)?'magic':'physical';
      assert.deepEqual(spiritStats(p,u),{...original[u.id],[key]:attackPower(p)});
    }
    assert.ok(validPack(p));
  }
  advanceArts(p,30);
  assert.deepEqual(a.units.map(u=>spiritStats(p,u)),original);
  cast(p);assert.equal(attackPower(p),first);
});
test('附生中可以指定夥伴、收回與復甦，涅槃和新出戰者同步但不回加攻擊',()=>{
  const s=squad(),p=s.hero,a=p.pack;
  for(const id of [1,9]) {summonAction(p,'off',id);a.units[id].hp=0;}
  a.units[9].egg=STEP;
  cast(p);
  const power=attackPower(p);
  for(const key of ['avatar','awaken','revive']) {
    equipArt(p,1,key);
    assert.equal(beginArt(p,1,quiet,{id:3}),key);
  }
  assert.equal(mainOf(p,a.avatar),power);
  assert.equal(mainOf(p,a.units[1]),power);
  fighterStep(s,{},STEP,quiet,random);
  assert.equal(a.units[9].lives,1);assert.equal(activeUnits(p).length,11);
  assert.equal(mainOf(p,a.units[9]),power);
  summonAction(p,'off',0);
  assert.notEqual(mainOf(p,a.units[0]),power);
  assert.equal(attackPower(p),power);
  const h=roundTrip(s).hero;
  advanceArts(h,30);
  assert.ok(h.pack.units[9].out);assert.ok(!h.pack.units[0].out);
  assert.ok(validPack(h));
});
test('場上夥伴另受傷或陣亡，讀檔及附生到期均不補回、不重置出戰狀態',()=>{
  const s=squad(),p=s.hero,a=p.pack,own=p.hp;
  cast(p);
  a.units[0].out=false;a.units[0].hp=0;
  const hurt=a.units[2].hp-=60;
  const h=roundTrip(s).hero;
  advanceArts(h,30);
  assert.equal(h.hp,own);
  assert.equal(h.pack.units[2].hp,hurt);
  assert.equal(h.pack.units[0].hp,0);assert.ok(!h.pack.units[0].out);
  assert.ok(validPack(h));
});
test('舊版附生存檔只在升級時還原隊伍與已涅槃鳳凰，手動收回後不再自動出戰',()=>{
  const s=squad(),p=s.hero,a=p.pack;
  summonAction(p,'off',9);
  cast(p);advanceArts(p,12);
  const hp=p.hp,attack=attackPower(p);
  summonAction(p,'allOff');
  delete a.possession.hp;
  a.units[9].lives=1;a.possession.phoenix=true;
  const db=trialStore(),key='survivalworld:prototype:v1';
  db.setItem(key,JSON.stringify({version:25,state:s}));
  const store=storage(()=>db,assert.fail),restored=store.read(),h=restored.hero;
  assert.equal(remaining(h,'possession'),18);
  assert.equal(activeUnits(h).length,11);
  assert.equal(h.hp,hp);assert.equal(attackPower(h),attack);
  assert.equal(mainOf(h,h.pack.units[9]),attack);
  summonAction(h,'allOff');
  assert.ok(store.write(restored));
  const next=storage(()=>db,assert.fail).read().hero;
  assert.equal(activeUnits(next).length,0);
  advanceArts(next,18);
  assert.equal(activeUnits(next).length,0);
});
test('生命平衡不重算附生生命或二次扣傷，平衡後讀檔解除仍保留實際總量',()=>{
  const s=squad(),p=s.hero;
  p.hp-=20;p.pack.units[1].hp-=40;
  cast(p);
  p.hp/=2;
  const real=p.hp;
  assert.ok(equipArt(p,2,'balance'));
  assert.equal(beginArt(p,2,quiet),'balance');
  const h=roundTrip(s).hero;
  for(const u of activeUnits(h)) assert.ok(Math.abs(u.hp/spiritStats(h,u).max-h.hp/h.max)<1e-8);
  advanceArts(h,30);
  const total=activeUnits(h).reduce((n,u)=>n+u.hp,h.hp);
  assert.ok(Math.abs(total-real)<1e-8);
});
test('附生期間治療不溢出或複製，讀檔拒絕偽造名單、數值或倒數',()=>{
  const p=squad().hero;
  p.hp=p.max-12;p.pack.units[0].hp-=30;
  cast(p);
  for(const change of [
    h=>h.pack.possession.ids.push(10),h=>h.pack.possession.ids.push(99),
    h=>h.pack.possession.attack*=2,h=>h.pack.possession.life++,
    h=>h.career.timers.possession=31,h=>h.career.timers.possession=0,
    h=>h.pack.possession.hp=0,h=>h.pack.possession.hp=h.pack.possession.life+1,
    h=>h.pack.possession.phoenix=true,h=>delete h.pack.sp.possession
  ]) {
    const h=structuredClone(p);change(h);assert.equal(validPack(h),false);
  }
  p.hp+=20;const total=p.hp;
  advanceArts(p,30);assert.equal(p.hp,p.max);
  assert.equal(p.hp+activeUnits(p).reduce((n,u)=>n+u.hp,0),total);
});
test('九階試打按 O 保留十一隻夥伴，主人與夥伴同場命中，戰鬥分身與正式角色各自結算',()=>{
  const l=combatLab(true);selectLabBuild(l,'possession');
  const s=l.state,before=structuredClone(s),r=beginRaid(s),p=r.battle.hero;
  assert.equal(labKeys(p)[5],'萬靈附生');
  const hits=[];
  function tick(input) {
    advanceRaid(r,input,(_type,_text,_x,_y,_cue,data)=>{if(data?.amount) hits.push(data);},random);
  }
  tick({fifth:true});
  assert.equal(activeUnits(p).length,11);
  const power=attackPower(p);
  assert.ok(hits.some(hit=>hit.source==='spirit' && hit.amount>power));
  for(let i=0;i<90;i++) tick({attack:true});
  assert.ok(hits.some(hit=>hit.source==='hero'));
  assert.equal(attackPower(p),power);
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
  assert.match(labPanel(lab,false)[1],/按 O 附生，夥伴留場同步攻擊力/);
  equipArt(lab.state.hero,5,'possession');
  assert.match(labPanel(lab,false)[1],/按 J 附生，夥伴留場同步攻擊力/);
  removeArt(lab.state.hero,5);
  assert.match(labPanel(lab,false)[1],/已換下萬靈附生/);
});
