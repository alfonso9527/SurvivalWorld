import test from 'node:test';
import assert from 'node:assert/strict';
import { bloodArts, bloodKeys, bloodTree, bloodCap, bloodSP, validBlood, learnBlood } from '../src/blood-data.js';
import { bloodScene, bloodAmount, bloodLimit, readBlood, bloodTransfer, bloodDefense, bloodSnapshot, bloodHeal, addBlood } from '../src/blood-state.js';
import { bloodTrial } from '../src/blood-trial.js';
import { bloodTreePage } from '../src/blood-ui.js';
import { specialGauge } from '../src/vitals.js';
import { artsPage } from '../src/role-ui.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { fighterStep } from '../src/game.js';
import { afflict } from '../src/health.js';
import { advanceCondition } from '../src/wellness.js';
import { STEP } from '../src/data.js';
import { equipArt, known, recharge } from '../src/careers.js';
import { raidTrial, promotionTrial } from '../src/promotion-trial.js';
import { beginPromotion, advancePromotion, settlePromotion } from '../src/promotion.js';
import { beginRaid, advanceRaid, recordRaidVictory } from '../src/raid.js';
import { combatLab, selectLabBuild, labKeys } from '../src/combat-lab.js';
import { labPanel } from '../src/combat-lab-ui.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';
import { martialAttack, martialTempo } from '../src/combat-attributes.js';
import { rankLife } from '../src/talents.js';

const rng=()=>.99,noop=()=>{};
const tick=(s,i={},hit)=>fighterStep(s,i,STEP,noop,rng,hit);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);
function roundtrip(s) {
  const file=trialStore(),save=storage(()=>file,assert.fail);
  assert.ok(save.write(s));
  const copy=save.read();assert.deepEqual(copy,s);
  return copy;
}
test('噬血者全階血池依當下生命上限，沒有魔力，滿技的技能頁與合法存讀共用階級',()=>{
  for(const [t,n] of [2,5,10,20,30,50,80,100,150,200].entries()) {
    const s=bloodTrial(t),p=s.hero;
    assert.equal(p.career.job,9);assert.equal('mp' in p.blood,false);
    assert.deepEqual(specialGauge(p),{name:'血池',current:t?p.max*n:0,max:p.max*n});
    assert.ok(bloodSP(p)>=0);
    for(const d of Object.values(bloodTree)) assert.equal(!!p.blood.sp[d.key],d.tier<=t);
    assert.match(bloodTreePage(p,t),/噬血/);assert.match(artsPage(p,t),/血池/);
    assert.equal(known(p,'bnMoon'),t===9);roundtrip(s);
  }
});
test('獻血與回流等量，保留最後一點生命，連按不會產生額外血液',()=>{
  const s=bloodTrial(0),p=s.hero;
  assert.equal(tick(s,{skill:true}),'bnGive');
  for(let j=0;j<160;j++) tick(s,{heldArts:1});
  assert.equal(p.hp,1);assert.equal(p.blood.pool,p.max-1);assert.ok(!bloodTransfer(p,true));
  for(let j=0;j<120;j++) tick(s,{takeBlood:true});
  assert.equal(p.hp,p.max);assert.equal(p.blood.pool,0);
  const o=s.floor.enemies[0];tick(s,{attack:true});assert.equal(o.hp,o.max);
  assert.equal(tick(s,{second:true}),undefined);assert.ok(!p.career.timers.bnBite);
  roundtrip(s);
});
test('血爪先讀出手值，扣一次費用，兩段各恢復 1%，溢出只回存差額',()=>{
  const s=bloodTrial(0),p=s.hero,o=s.floor.enemies[0],a=p.blood;
  a.pool=100;p.hp=p.max-.5;
  const shot=bloodSnapshot(p);
  tick(s,{attack:true});close(o.max-o.hp,shot.power);close(a.pool,99+shot.power*.01-.5);
  for(let i=0;i<6;i++) tick(s);
  close(p.hp,p.max);close(o.max-o.hp,2*shot.power);
  close(a.pool,99+shot.power*.02-.5);roundtrip(s);
});
test('空揮、路障與無效命中不會噬血。攻擊消耗照扣，硬直期間不重複扣',()=>{
  for(const mode of ['空揮','路障','免傷']) {
    const s=bloodTrial(0),p=s.hero;
    p.blood.pool=25;p.hp=60;
    if(mode==='空揮') s.floor.enemies=[];
    if(mode==='路障') s.floor.blocks=[{x:p.x+30,w:12,h:90,hp:9}];
    const o=s.floor.enemies[0];
    for(let j=0;j<8;j++) tick(s,{attack:true},mode==='免傷'?noop:undefined);
    assert.equal(p.blood.pool,24);assert.equal(p.hp,60);if(o) assert.equal(o.hp,o.max);
    if(mode==='路障') assert.equal(s.floor.blocks[0].hp,8);
  }
});
test('基礎吸血以出手攻擊力計算，傷害倍率及暴擊不改變回復量',()=>{
  const s=bloodTrial(0),p=s.hero;
  p.hp=2;p.blood.pool=70;
  const shot=bloodSnapshot(p);
  fighterStep(s,{third:true},STEP,noop,()=>0);
  close(p.hp,2+shot.drain*3);close(shot.drain,shot.power*.01);
  const value=70-4;
  close(p.blood.pool,value);
  p.hp=p.max;bloodHeal(p,{drain:1e10});assert.equal(p.blood.pool,bloodCap(p));
});
test('血月降臨耗盡出手前整池，三個目標各受十二次十倍及一次百倍，固定三十秒',()=>{
  const s=bloodTrial(9,false),p=s.hero;
  learnBlood(p,'bnMoon');equipArt(p,4,'bnMoon');p.blood.pool=2000;
  const shot=bloodSnapshot(p),hits=new Map(s.floor.enemies.map(o=>[o,[]]));
  const land=(o,n)=>{hits.get(o).push(n);o.hp-=n;};
  assert.equal(tick(s,{fifth:true},land),'bnMoon');
  assert.equal(p.blood.pool,0);assert.equal(p.career.timers.bnMoon,30);
  for(let j=0;j<268;j++) tick(s,{},land);
  for(const values of hits.values()) assert.deepEqual(values,[...Array(12).fill(shot.power*10),shot.power*100]);
  close(p.blood.pool,shot.drain*39);
  assert.equal(readBlood(p.blood).moon,null);
  assert.equal(recharge(raidTrial(9,'clock','blood',true).hero,'bnMoon'),30);
  roundtrip(s);
});
test('血月沒有目標或血池時不扣款。血源解放的額外容量不寫入存檔',()=>{
  const s=bloodTrial(9),p=s.hero;
  s.floor.enemies=[];tick(s,{fifth:true});assert.equal(p.blood.pool,bloodCap(p));assert.ok(!p.career.timers.bnMoon);
  tick(s,{fourth:true});addBlood(p,1e10);assert.equal(bloodAmount(p),bloodCap(p)*2);
  const restored=roundtrip(s).hero;assert.equal(bloodAmount(restored),bloodCap(p));
  for(let i=0;i<901;i++) tick(s);
  assert.equal(bloodAmount(p),bloodCap(p));assert.equal(bloodLimit(p),bloodCap(p));
});
test('全主動及特殊技皆可換鍵，前置條件齊備時成功施放，熱鍵與冷卻依代號存讀',()=>{
  for(const [key,d] of Object.entries(bloodArts)) {
    const s=bloodTrial(9),p=s.hero,m=bloodScene(p,s.floor);
    if(key==='bnGive' || key==='bnSacrifice') p.blood.pool=1;
    if(key==='bnTake') p.hp=10;
    if(key==='bnPuppet') m.buff.remains=2;
    if(key==='bnGather') m.buff.bnCopies=2;
    if(p.career.slots[0]!==key) assert.ok(equipArt(p,0,key),key);
    assert.equal(tick(s,{skill:true}),key,d.name);
    assert.ok(p.career.timers[key]>0,key);
    roundtrip(s);
  }
});
test('噬血者只免感冒與骨折，毒與感染仍有期限。血池承傷與保命依序結算',()=>{
  const s=bloodTrial(9),p=s.hero,m=bloodScene(p,s.floor);
  assert.ok(!afflict(p,'fracture'));assert.ok(afflict(p,'poison'));assert.ok(afflict(p,'infection'));
  p.condition.body=p.condition.clothes=0;advanceCondition(s,1800,noop);assert.equal(p.condition.ill,false);
  const pool=p.blood.pool;m.buff.bnUndying=12;
  assert.equal(bloodDefense(p,90,noop),0);assert.equal(p.blood.pool,pool-90);
  delete m.buff.bnUndying;p.hp=10;
  assert.equal(bloodDefense(p,50,noop),0);assert.equal(p.hp,p.max);assert.equal(p.blood.eternal,90);
  assert.equal(bloodDefense(p,p.max+1,noop),p.max-1);assert.equal(p.blood.resist,60);
  assert.equal(bloodDefense(p,15,noop),15);roundtrip(s);
});
test('血池隨體質變更並截斷，力量與敏捷各自加成，拒絕非法職業資料及技能',()=>{
  const p=bloodTrial(0).hero,cap=bloodCap(p);
  Object.assign(p.attributes.spent,{vit:500,agi:500,str:500});rankLife(p);
  assert.ok(bloodCap(p)>cap && martialAttack(p)>1 && martialTempo(p)>1);
  p.blood.pool=bloodCap(p);p.attributes.spent.vit=0;rankLife(p);
  assert.equal(p.blood.pool,cap);
  for(const patch of [{mp:5},{pool:-1},{pool:Infinity},{pool:cap+1},{sp:{bnMoon:1}},{sp:{fake:1}},{resist:61}])
    assert.ok(!validBlood({...p,blood:{...p.blood,...patch}}));
  assert.ok(!validBlood({...p,career:{job:8}}));
});
test('試血九次轉階可完成，重複結算與失敗寫入不改動原角色',()=>{
  for(let t=0;t<9;t++) {
    const s=promotionTrial(t,'blood',true),original=structuredClone(s.hero),m=beginPromotion(s);
    assert.equal(m.opponent.hero.career.job,9);
    for(let n=0;n<125;n++) advancePromotion(m,{},noop,rng);
    assert.ok(m.battle.duel.pattern);
    const foe=m.opponent.hero;
    for(let j=0;j<2000 && !m.battle.duel.result;j++) {
      const hero=m.battle.hero;
      advancePromotion(m,{giveBlood:t===0 && j<50,axis:Math.abs(foe.x-hero.x)>45?Math.sign(foe.x-hero.x):0,attack:true},noop,rng);
    }
    assert.equal(m.battle.duel.result,'won','階級 '+t);
    assert.ok(!settlePromotion(s,m,()=>false));assert.deepEqual(s.hero,original);
    assert.ok(settlePromotion(s,m,()=>true));assert.ok(!settlePromotion(s,m,()=>true));
    assert.equal(s.hero.rank,original.rank+1);assert.equal(s.hero.blood.pool,original.blood.pool);roundtrip(s);
  }
});
test('九階體驗卡沿用本人屬性生命和原有血池，通關給經驗，試用招式與血池異動不帶回',()=>{
  const s=raidTrial(0,'','blood',false),p=s.hero;
  p.raidCards=1;p.rank=1;p.attributes.spent.str=p.attributes.spent.agi=p.attributes.spent.int=0;
  p.blood.pool=70;
  const m=beginRaid(s,{tier:0,useCard:true},()=>true),q=m.battle.hero;
  assert.deepEqual(q.career.slots,bloodKeys);assert.equal(q.max,p.max);assert.equal(q.blood.pool,70);
  assert.deepEqual(q.attributes,p.attributes);assert.equal(q.blood.mp,undefined);
  assert.equal(bloodCap(q),200*p.max);assert.ok(known(q,'bnMoon'));
  m.battle.floor.enemies[0].hp=1;
  for(let j=0;j<300 && !m.battle.duel.result;j++) advanceRaid(m,{fifth:j===0},noop,rng);
  assert.equal(m.battle.duel.result,'won');assert.equal(readBlood(q.blood).beat,13);
  assert.ok(recordRaidVictory(s,m,()=>true,rng));assert.equal(s.hero.blood.pool,70);
  assert.equal(s.hero.raidCards,0);assert.ok(!known(s.hero,'bnMoon'));assert.ok(s.hero.xp || s.hero.rank>1);
});
test('五職試打兩種噬血者配置均可實戰，試打隔離。二樓教學和回顧都有獻血提示',()=>{
  const lab=combatLab();
  for(const id of ['moon','royal']) {
    assert.ok(selectLabBuild(lab,id));const p=lab.state.hero,original=structuredClone(p);
    assert.match(labPanel(lab,false)[1],/噬血者/);
    assert.equal(labKeys(p).length,6);
    const m=beginRaid(lab.state),o=m.battle.floor.enemies[0];
    for(let n=0;n<300 && !m.battle.duel.result;n++)
      advanceRaid(m,{skill:n===0,second:n===4,third:n===5,fifth:n===9,attack:n>15},noop,rng);
    assert.ok(o.hp<o.max);assert.deepEqual(p,original);
  }
  assert.match(JSON.stringify(floorCourses[1]),/噬血者/);
  assert.match(JSON.stringify(errandStories),/獻血/);
  assert.match(JSON.stringify(noteAction(bloodTrial(0),{id:'keys'})),/獻血/);
});
test('耗盡血池且剩 1 HP 時可再獻血，生命上限也只剩 1 時仍有一次出手機會',()=>{
  const s=bloodTrial(0),p=s.hero;
  p.hp=1;
  for(let i=0;i<90;i++) tick(s);
  assert.ok(p.hp>=2);assert.equal(p.blood.pool,0);assert.ok(bloodTransfer(p,true));
  p.hp=p.max=1;p.blood.pool=0;
  for(let i=0;i<90;i++) tick(s);
  assert.equal(p.blood.pool,1);tick(s,{attack:true});
  assert.ok(s.floor.enemies[0].hp<s.floor.enemies[0].max);assert.equal(p.hp,1);
});
test('血祭只存可容納的量，暫時血池和續攻不能跨地圖或重讀',()=>{
  const s=bloodTrial(9),p=s.hero;
  p.blood.pool-=22;const old=p.hp;
  equipArt(p,1,'bnSacrifice');tick(s,{second:true});
  assert.equal(p.hp,old-22);assert.equal(p.blood.pool,bloodCap(p));
  tick(s,{fourth:true});addBlood(p,1000);tick(s,{fifth:true});
  assert.ok(readBlood(p.blood).moon);
  s.floor=bloodTrial(0).floor;
  for(let i=0;i<100;i++) tick(s);
  assert.ok(!readBlood(p.blood).moon);
  assert.ok(s.floor.enemies.every(o=>o.hp===o.max));assert.equal(p.blood.pool,0);
});
test('星門滿池普攻在正式與體驗共用傷害，跨階可一擊擊破低階王',()=>{
  const s=raidTrial(9,'fang','blood',true);
  s.hero.raidCards=1;
  const normal=beginRaid(s),card=beginRaid(s,{tier:9,useCard:true},()=>true);
  const low=beginRaid(s,{tier:0});
  const first=match=>{
    const {hero,floor}=match.battle,m=floor.enemies[0];
    hero.x=m.x-40;
    advanceRaid(match,{attack:true},noop,()=>.42);
    return m.max-m.hp;
  };
  const hit=first(normal);
  assert.ok(hit>low.battle.floor.enemies[0].max);
  assert.equal(first(card),hit);
  assert.equal(first(low),low.battle.floor.enemies[0].max);
  assert.equal(low.battle.duel.result,'won');
});
