import test from 'node:test';
import assert from 'node:assert/strict';
import { assassinKit, assassinTree, assassinArts, learnAssassin, validAssassin, intentLimit, assassinSP } from '../src/assassin-data.js';
import { assassinTrial, listKeys, swarmKeys } from '../src/assassin-trial.js';
import { hiddenAssassin, shadowDefense, readShadows, shadeCount, shadowMark } from '../src/assassin-state.js';
import { shadowPower } from '../src/assassin-hits.js';
import { assassinTreePage } from '../src/assassin-ui.js';
import { specialGauge } from '../src/vitals.js';
import { artsPage } from '../src/role-ui.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { step, fighterStep } from '../src/game.js';
import { STEP, monster, BASE, GATE } from '../src/data.js';
import { martialMana } from '../src/combat-attributes.js';
import { equipArt, known, recharge } from '../src/careers.js';
import { raidTrial, promotionTrial } from '../src/promotion-trial.js';
import { beginPromotion, advancePromotion, settlePromotion } from '../src/promotion.js';
import { raidLife } from '../src/raid-data.js';
import { beginRaid, advanceRaid } from '../src/raid.js';
import { combatLab, selectLabBuild, labKeys, beginLabRun, recordLabFrame, labStats } from '../src/combat-lab.js';
import { labPanel } from '../src/combat-lab-ui.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';

const rng=()=>.87,noop=()=>{};
function tick(s,input={},times=1) {
  for(let n=0;n<times;n++) fighterStep(s,input,STEP,noop,rng);
}
function roundtrip(s) {
  const file=trialStore(),save=storage(()=>file,assert.fail);
  assert.ok(save.write(s));
  const copy=save.read();assert.deepEqual(copy,s);
  return copy;
}
function single(tier=9,life=1e10) {
  const s=assassinTrial(tier),o={...monster(470),hp:life,max:life};
  s.floor.enemies=[o];return {s,o,p:s.hero,a:s.hero.assassin};
}
function cast(s,key) {
  const p=s.hero;
  if(p.career.slots[0]!==key) assert.ok(equipArt(p,0,key),key);
  tick(s,{skill:true});
}
test('刺客沿用正式就職、分階技能預覽、學習門檻及所有冷卻存檔',()=>{
  for(let t=0;t<=9;t++) {
    const s=assassinTrial(t),p=s.hero;
    assert.equal(p.career.job,8);assert(validAssassin(p));assert(assassinSP(p)>=0);
    assert.match(assassinTreePage(p,t),/技能階級/);
    assert.match(artsPage(p,t),/刺客/);
    assert.deepEqual(specialGauge(p),{name:'殺意',current:0,max:intentLimit(p)});
    for(const [k,d] of Object.entries(assassinTree)) assert.equal(!!p.assassin.sp[k],d.tier<=t);
    roundtrip(s);
  }
  const full=assassinTrial(9).hero;
  assert.match(artsPage(full,0),/亂舞提升至 100 段/);
  assert.match(artsPage(full,2),/召出 3 影.*繼承 100%/);
  const s=assassinTrial(1,false),p=s.hero;
  assert.deepEqual(p.career.slots,assassinKit.arts);
  assert.match(assassinTreePage(p,9),/死亡名單/);
  assert.match(learnAssassin(p,'deathList'),/尚未開放/);
  assert.match(learnAssassin(p,'weakPoint'),/已學習/);
  assert.match(learnAssassin(p,'weakPoint'),/已滿級/);
  assert(!known(p,'sunShot'));assert(!known(p,'deathList'));
  p.assassin.intent=Infinity;assert(!validAssassin(p));
  p.assassin.intent=0;p.assassin.sp.deathList=1;assert(!validAssassin(p));
  const other=raidTrial(8,'fang','archer',true).hero;
  other.assassin={mp:1,intent:0,sp:{}};assert(!validAssassin(other));
});
test('二層委託、筆記與回顧都能教會隱身背刺和擊殺刷新',()=>{
  const s=assassinTrial(0),keys=floorCourses.find(v=>v.n===2).steps.find(v=>v.id==='keys');
  for(const line of [errandStories[2].ask,keys.text,noteAction(s,keys).line]) assert.match(line,/刺客.*隱匿.*背刺.*擊殺.*刷新/);
});
test('隱匿脫離仇恨，背刺每段 6 殺意，擊殺當下刷新攻擊招，保留防禦、移動與大絕冷卻',()=>{
  const {s,o,p,a}=single(0,3);
  o.alert=true;step(s,{skill:true},STEP,noop,rng);
  assert(hiddenAssassin(p));assert.equal(o.alert,false);
  p.career.timers.knifeDance=3;p.career.timers.mistStep=2;
  step(s,{second:true},STEP,noop,rng);
  assert(!hiddenAssassin(p));assert(p.x>o.x);assert.equal(p.kills,1);assert.equal(a.intent,22);
  assert.equal(p.career.timers.ambush,0);assert.equal(p.career.timers.knifeDance,0);
  assert(p.career.timers.veil>8 && p.career.timers.mistStep>1);
  assert.equal(s.floor.enemies.length,0);roundtrip(s);
  const x=single(9,2);x.p.career.timers.deathList=17;
  x.p.career.timers.calamity=8;x.p.career.timers.deathPact=12;
  tick(x.s,{attack:true});
  assert.equal(x.p.career.timers.calamity,0);assert(x.p.career.timers.deathList>16);assert(x.p.career.timers.deathPact>11);
});
test('連殺場十二隻敵人可連續瞬身刺擊殺，沒有重複經驗或重複結算',()=>{
  const s=assassinTrial(9,true,false,true),p=s.hero;
  for(let i=0;i<12;i++) {
    tick(s,{second:true});
    assert.equal(p.kills,i+1);assert.equal(p.career.timers.ambush,0);
  }
  tick(s,{second:true},5);assert.equal(p.kills,12);assert.equal(s.floor.enemies.length,0);
  assert.equal(readShadows(p.assassin).streak,12);
});
test('關門、路障、搬運與定身時不可用位移穿越，無目標、殺意不足或無分身不偷扣資源',()=>{
  const {s,p,o,a}=single();
  p.x=GATE-32;o.x=GATE+50;s.floor.open=false;a.intent=500;
  const mp=a.mp;tick(s,{fifth:true});assert.equal(a.intent,500);assert(!p.career.timers.deathList);
  tick(s,{skill:true});assert(!p.career.timers.mergeShades);
  s.floor.open=true;p.x=410;o.x=530;p.ice=1;
  cast(s,'ambush');assert.equal(p.x,410);assert.equal(a.mp,mp);
  p.ice=0;p.carry={type:'box',x:p.x};tick(s,{skill:true});assert.equal(p.x,410);assert.equal(a.mp,mp);delete p.carry;
  s.floor.blocks=[{x:450,w:12,h:98,hp:12,max:12}];tick(s,{skill:true});assert.equal(p.x,410);assert.equal(o.hp,o.max);
  a.intent=0;tick(s,{fifth:true});assert(!p.career.timers.deathList);
});
test('十二影衛複製雙刃、疊印、替死、融合與自動重生不重複計數',()=>{
  const {s,p,a,o}=single();
  cast(s,'shade12');const m=readShadows(a);
  assert.equal(shadeCount(m),12);
  tick(s,{attack:true});assert.equal(m.marks.get(o).count,52);assert.equal(a.intent,312);
  assert.equal(shadowDefense(p,p.hp,noop),0);assert.equal(shadeCount(m),11);
  tick(s,{},181);assert.equal(shadeCount(m),12);
  cast(s,'mergeShades');assert.equal(shadeCount(m),0);assert.equal(m.fusion,12);
  tick(s,{},601);assert.equal(m.fusion,0);assert.equal(shadeCount(m),0);
});
test('死亡名單鎖定原有敵人，每敵千刀、獨立印記乘消耗殺意，收招只引爆一次',()=>{
  const {s,p,o,a}=single(),other={...monster(620),max:1e10,hp:1e10};
  s.floor.enemies.push(other);tick(s);const m=readShadows(a);
  a.intent=10000;shadowMark(m,o).count=100;shadowMark(m,other).count=30;
  cast(s,'shade12');tick(s,{fifth:true});
  const q=m.list;assert(q);assert.equal(q.intent,10000);assert.equal(a.intent,0);
  assert.equal(p.career.timers.deathList,30);assert.equal(q.power,shadowPower(p,m));
  const late=monster(500);s.floor.enemies.push(late);
  tick(s,{attack:true},330);
  assert.equal(q.wave,25);assert.equal(m.marks.get(o).count,1100);assert.equal(m.marks.get(other).count,1030);
  const before=o.hp,before2=other.hp;
  tick(s,{},8);assert(q.paid);
  assert(Math.abs(before-o.hp-1100*q.power*10000)<.001);
  assert(Math.abs(before2-other.hp-1030*q.power*10000)<.001);
  assert.equal(m.marks.get(o).count,0);assert.equal(m.marks.get(other).count,0);
  const end=o.hp;tick(s,{},30);assert.equal(o.hp,end);assert.equal(late.hp,late.max);
  assert.equal(a.intent,0);assert(!m.list);
});
test('死亡名單不受冷卻套影響，換鍵與讀檔保留剩餘冷卻，不回放印記與分身',()=>{
  const s=assassinTrial(9),p=s.hero;p.assassin.intent=350;
  tick(s,{fifth:true});tick(s,{},50);assert(readShadows(p.assassin).list);
  assert.ok(equipArt(p,5,'deathList'));const read=roundtrip(s);
  assert.equal(read.hero.career.timers.deathList,p.career.timers.deathList);
  assert.equal(read.hero.assassin.intent,0);assert(!readShadows(read.hero.assassin));
  assert.equal(recharge(raidTrial(9,'clock','assassin',true).hero,'deathList'),30);
});
test('轉階複製角色、九次試影都能挑戰，結算失敗不升階，成功僅領一次',()=>{
  for(let t=0;t<9;t++) {
    const s=promotionTrial(t,'assassin',true),rank=s.hero.rank,m=beginPromotion(s);
    assert(m);assert.equal(m.opponent.hero.career.job,8);
    const rival=m.opponent.hero;
    for(let n=0;n<140;n++) advancePromotion(m,{},noop,rng);
    assert(m.battle.duel.pattern>0);
    rival.hp=1;
    for(let n=0;n<180 && !m.battle.duel.result;n++) advancePromotion(m,{attack:true,axis:Math.sign(rival.x-m.battle.hero.x)},noop,rng);
    assert.equal(m.battle.duel.result,'won');
    assert(!settlePromotion(s,m,()=>false));assert.equal(s.hero.rank,rank);
    assert(settlePromotion(s,m,()=>true));assert(!settlePromotion(s,m,()=>true));
    assert.equal(s.hero.rank,rank+1);roundtrip(s);
  }
});
test('四職試打兩套刺客鍵位與首領實戰，原角色、冷卻、結果及分身皆隔離',()=>{
  const swapped=combatLab();
  selectLabBuild(swapped,'list');equipArt(swapped.state.hero,0,'deathList');
  assert.match(labPanel(swapped,false)[1],/K 死亡名單/);
  const l=combatLab();for(const id of ['list','swarm']) {
    assert.ok(selectLabBuild(l,id));
    const p=l.state.hero,copy=structuredClone(p);
    assert.deepEqual(p.career.slots,id==='list'?listKeys:swarmKeys);
    assert.equal(labKeys(p)[5],'死亡名單');
    assert.match(labPanel(l,false)[1],/四職|刺客/);
    const r=beginRaid(l.state);beginLabRun(l);
    assert.equal(r.battle.hero.assassin.mp,martialMana(r.battle.hero));
    for(let j=0;j<900 && !r.battle.duel.result;j++) {
      const i=id==='list'?{fourth:j===0,second:j===16,skill:j===230}:{skill:j===0,fourth:j===16,third:j===33,second:j===150};
      advanceRaid(r,{...i,attack:true,fifth:j===270},noop,rng);recordLabFrame(l,r.battle);
    }
    assert.equal(r.battle.duel.result,'won');
    assert(!readShadows(r.battle.hero.assassin).list);
    assert.equal(labStats(l.run).damage,raidLife(l.room));assert.deepEqual(p,copy);l.run=null;
  }
});
test('每個主動技能都能從快捷欄施放，消耗與冷卻不因裝在其他鍵改變',()=>{
  for(const [key,d] of Object.entries(assassinArts)) {
    const {s,p,a,o}=single();
    if(['switchShade','pincer','sixSides','shadowSwarm','mergeShades'].includes(key)) cast(s,'shade12');
    if(key==='reap') o.hp=o.max*.2;
    tick(s);const m=readShadows(a);
    if(key==='detonate') shadowMark(m,o).count=2;
    a.intent=500;a.mp=martialMana(p);
    const mp=a.mp;
    assert(equipArt(p,5,key));
    tick(s,{attack:true,attackStart:true});
    const execution=key==='reap';
    if(execution) assert.equal(p.kills,1);
    assert.equal(p.career.timers[key],execution?0:recharge(p,key),key);
    assert.equal(a.mp,execution?mp:mp-d.mp,key);
    tick(s,{},24);
    assert(Number.isFinite(p.x) && Number.isFinite(o.hp) && o.hp<=o.max && validAssassin(p),key);
    roundtrip(s);
  }
});
