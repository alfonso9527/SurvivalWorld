import assert from 'node:assert/strict';
import test from 'node:test';
import { abilityKeys, pointsLeft, pointBudget, validAttributes, commitAttributes } from '../src/attributes.js';
import { attributePlan, editAllocation, saveAllocation, canAllocate, resetPrice } from '../src/attribute-plan.js';
import { attributeEditor } from '../src/attribute-ui.js';
import { martialMana } from '../src/combat-attributes.js';
import { heroLifeLimit } from '../src/hero-life.js';
import { start } from '../src/game.js';
import { newArrival } from '../src/routes.js';
import { fixtureJob, jobScreen } from './role-fixture.js';
import { JOBS, equipArt, beginArt } from '../src/careers.js';
import { trialStore } from '../src/contract-trial.js';
import { validPack } from '../src/contract-save.js';
import { maxMana, maxSpirit } from '../src/contract.js';
import { endPossession } from '../src/possession.js';
import { storage } from '../src/save.js';
import { bladeMotion, readMotion } from '../src/sword-focus.js';
import { bowScene, readBow } from '../src/bow-state.js';
import { beginRaid } from '../src/raid.js';
import { combatLab, labBuilds, selectLabBuild, beginLabRun, recordLabFrame, finishLabRun } from '../src/combat-lab.js';
import { labPanel } from '../src/combat-lab-ui.js';
import { errandStories } from '../src/errand-data.js';
import { floorCourses } from '../src/course-data.js';
import { lessonFor } from '../src/field-guide.js';
import { noteAction } from '../src/quest-notes.js';

function file(db=trialStore()) {return storage(()=>db,assert.fail);}
function change(s,plan,...ops) {
  for(const op of ops) assert.ok(editAllocation(s,plan,'attr-'+op),op);
  return plan;
}
function setup(id='manual',coins=10) {
  const l=combatLab();
  selectLabBuild(l,id);
  l.state.home.elevatorCoins=coins;
  return l.state;
}
test('四職及舊職業皆能用剛好 10 幣退回創角及成長的六項投入，重讀不領第二次',()=>{
  assert.equal(resetPrice,10);
  for(const [job] of JOBS.entries()) {
    const s=start(()=>.4),p=s.hero;
    p.attributes.spent.str=3;
    jobScreen(s);
    assert.ok(fixtureJob(s,job));
    for(const cmd of ['route-0','start']) assert.ok(newArrival(s,cmd,()=>.4));
    if(!p.divine) p.rank=7;
    const bonus=p.divine?0:30;s.home.elevatorCoins=10;
    const db=file(),add=attributePlan(s);
    change(s,add,...abilityKeys.map(k=>'more-'+k));
    assert.ok(saveAllocation(s,add,db.write));
    assert.equal(s.home.elevatorCoins,10);
    const {base,free}=p.attributes,before=structuredClone(p.traits),plan=attributePlan(s);
    change(s,plan,'wash');
    assert.equal(pointsLeft({...p,attributes:plan.draft}),free+bonus);
    assert.ok(saveAllocation(s,plan,db.write),job);
    assert.equal(s.home.elevatorCoins,0);assert.deepEqual(p.attributes.base,base);
    assert.equal(p.attributes.free,free);assert.deepEqual(p.traits,before);
    assert.equal(pointsLeft(p),free+bonus);assert.ok(abilityKeys.every(k=>p.attributes.spent[k]===0));
    assert.equal(saveAllocation(s,plan,assert.fail),false);assert.deepEqual(db.read(),s);
  }
});
test('免費草稿、取消洗點與批次加減互不扣費，不足一步只動剩餘值',()=>{
  const s=setup(),p=s.hero,before=structuredClone(s),plan=attributePlan(s);
  assert.equal(pointsLeft(p),10);
  change(s,plan,'step-1000','more-vit');
  assert.equal(plan.draft.spent.vit,10);
  const saved=plan.draft;
  change(s,plan,'wash','more-agi','more-agi','step-100','less-agi');
  assert.equal(plan.draft.spent.agi,1900);
  change(s,plan,'reset');assert.equal(plan.draft.spent.agi,0);
  change(s,plan,'cancel');assert.equal(plan.draft,saved);
  assert.equal(editAllocation(s,plan,'attr-less-str'),false);
  assert.equal(editAllocation(s,plan,'attr-step-0'),false);
  assert.deepEqual(s,before);assert.ok(saveAllocation(s,plan,file().write));
  assert.equal(s.home.elevatorCoins,10);assert.equal(pointsLeft(p),0);
});
test('沒有投入、餘額不足、未完成創角、死亡、換樓或副本中不開放洗點',()=>{
  for(const tweak of [s=>s.home.elevatorCoins=9,s=>delete s.home.elevatorCoins,s=>s.home.elevatorCoins=Infinity,
    s=>s.dead='死亡',s=>s.travel=.3,s=>s.duel={},s=>s.hero.duel=true,s=>s.hero.career.stage='talent',
    s=>abilityKeys.forEach(k=>s.hero.attributes.spent[k]=0)]) {
    const s=setup();tweak(s);const plan=attributePlan(s);
    assert.equal(editAllocation(s,plan,'attr-wash'),false);
    assert.equal(saveAllocation(s,plan,assert.fail),false);
  }
  const s=setup('manual',9);
  assert.match(attributeEditor(s.hero,s.hero.attributes,s.home),/餘額不足.*attr-wash" disabled/);
  assert.doesNotMatch(attributeEditor(start(()=>.2,true).hero),/attr-wash/);
});
test('確認前重查金額、支出與本人，不能以假草稿或舊分頁扣款',()=>{
  for(const tweak of [(s,d)=>s.home.elevatorCoins=9,(s,d)=>d.draft.spent.int=-1,
    (s,d)=>d.draft.spent.agi=pointBudget(s.hero)+1,(s,d)=>d.draft.free++,
    (s,d)=>d.draft.base={...d.original.base},(s,d)=>d.draft=d.original,(s,d)=>s.hero=structuredClone(s.hero)]) {
    const s=setup(),d=change(s,attributePlan(s),'wash');tweak(s,d);
    assert.equal(saveAllocation(s,d,assert.fail),false);
  }
  const s=setup(),db=trialStore(),notices=[],a=storage(()=>db,m=>notices.push(m));
  assert.ok(a.write(s));
  const b=file(db),next=b.read(),plan=change(s,attributePlan(s),'wash');
  next.home.elevatorCoins++;assert.ok(b.write(next));
  const before=structuredClone(s);
  assert.equal(saveAllocation(s,plan,a.write),false);assert.deepEqual(s,before);
  assert.deepEqual(b.read(),next);assert.match(notices[0],/另一分頁/);
});
test('六項歸零後可直接重配，另一次確認仍需付費，原有草稿無法重播',()=>{
  const s=setup('manual',25),p=s.hero,db=file(),old=change(s,attributePlan(s),'max-agi').draft;
  const d=change(s,attributePlan(s),'wash','step-1000','more-int','max-str');
  assert.ok(saveAllocation(s,d,db.write));assert.equal(s.home.elevatorCoins,15);
  assert.equal(p.attributes.spent.str,pointBudget(p)-1000);
  assert.equal(p.attributes.spent.int,1000);assert.equal(p.attributes.spent.agi,0);
  assert.equal(saveAllocation(s,d,assert.fail),false);assert.equal(commitAttributes(s,old,assert.fail),false);
  assert.ok(saveAllocation(s,change(s,attributePlan(s),'wash','max-vit'),db.write));
  assert.equal(s.home.elevatorCoins,5);assert.deepEqual(db.read(),s);
});
for(const id of ['manual','sun']) test(id+' 洗點不重置技能點、裝備、未完成攻擊或職業資源，降低上限時截斷',()=>{
  const s=setup(id,20),p=s.hero,db=file(),a=p.bow||p.swordplay;
  const motion=p.bow?bowScene(p,s.floor):bladeMotion(a);
  const gear=structuredClone(p.raidGear),sp=structuredClone(a.sp),skills=structuredClone(p.career);
  if(p.bow) a.intent=421;else a.focus=77;
  assert.ok(saveAllocation(s,change(s,attributePlan(s),'wash','step-1000','more-vit','max-int'),db.write));
  p.hp=p.max;a.mp=martialMana(p);
  const before=structuredClone(s),plan=change(s,attributePlan(s),'wash');
  assert.equal(saveAllocation(s,plan,()=>false),false);assert.deepEqual(s,before);
  assert.ok(saveAllocation(s,plan,db.write));
  assert.equal(a.mp,100);assert.equal(p.max,heroLifeLimit(p));assert.equal(p.hp,p.max);
  assert.equal(p.bow?readBow(p.bow):readMotion(p.swordplay),motion);
  assert.equal(p.bow?a.intent:a.focus,p.bow?421:77);
  assert.deepEqual(a.sp,sp);assert.deepEqual(p.raidGear,gear);assert.deepEqual(p.career,skills);
  assert.deepEqual(db.read(),s);
});
test('召喚師洗點同步本體、化身、附生上限，不重召、不復活也不刷新冷卻',()=>{
  const s=setup('possession',20),p=s.hero,db=file();
  const first=change(s,attributePlan(s),'wash','step-1000','more-int','more-str','max-vit');
  assert.ok(saveAllocation(s,first,db.write));
  const a=p.pack;
  for(const u of a.units) u.hp=maxSpirit(p,u);
  a.mp=maxMana(p);a.avatar={...a.units[0]};a.buff.avatar=5;
  const slot=p.career.slots.indexOf('possession');
  if(slot<0) assert.ok(equipArt(p,4,'possession'));
  assert.equal(beginArt(p,slot<0?4:slot,()=>{}),'possession');
  a.units[1].hp=0;a.units[1].out=false;
  assert.ok(validPack(p));const before=structuredClone(s),plan=change(s,attributePlan(s),'wash');
  assert.equal(saveAllocation(s,plan,()=>false),false);assert.deepEqual(s,before);
  assert.ok(saveAllocation(s,plan,db.write));assert.ok(validPack(p));assert.deepEqual(db.read(),s);
  assert.equal(p.pack.mp,maxMana(p));assert.equal(p.pack.avatar.hp,maxSpirit(p,p.pack.avatar));
  assert.equal(p.pack.units[1].hp,0);assert.equal(p.pack.units[1].out,false);
  assert.equal(p.career.timers.possession,30);assert.ok(p.pack.possession.life<a.possession.life);
  assert.ok(p.pack.possession.attack<a.possession.attack);assert.deepEqual(p.pack.possession.ids,a.possession.ids);
  endPossession(p);assert.ok(validPack(p));assert.equal(p.pack.units[1].hp,0);
});
test('七職十四套預設都能洗點，互相切換保留分配，試打分身沿用當前配置',()=>{
  const lab=combatLab(),s=lab.state,db=file();
  assert.equal(s.home.elevatorCoins,1000);
  for(const [i,id] of Object.keys(labBuilds).entries()) {
    assert.ok(selectLabBuild(lab,id));const p=s.hero,plan=attributePlan(s,true),key=abilityKeys[i%6];
    assert.match(labPanel(lab,false)[1],/tab-attributes/);
    change(s,plan,'wash','max-'+key);
    assert.match(attributeEditor(p,plan.draft,s.home,plan),/僅扣試演幣/);
    assert.ok(canAllocate(p,plan));assert.ok(saveAllocation(s,plan,db.write));
    assert.equal(p.attributes.spent[key],pointBudget(p));assert.ok(validAttributes(p));
    assert.deepEqual(beginRaid(s).battle.hero.attributes,p.attributes);
  }
  assert.equal(s.home.elevatorCoins,1000-10*Object.keys(labBuilds).length);selectLabBuild(lab,'sun');
  assert.equal(s.hero.attributes.spent.str,pointBudget(s.hero));
  assert.equal(combatLab().state.home.elevatorCoins,1000);
});
test('同套技能、不同配點分開記錄，暫停不能改點',()=>{
  const l=combatLab(),s=l.state;
  for(const key of ['luk','str','str']) {
    if(!s.hero.attributes.spent[key] || pointsLeft(s.hero))
      assert.ok(saveAllocation(s,change(s,attributePlan(s),'wash','max-'+key),file().write));
    const b=beginRaid(s).battle;beginLabRun(l);
    assert.doesNotMatch(labPanel(l,true)[1],/tab-attributes/);
    recordLabFrame(l,b);finishLabRun(l,'won');
  }
  assert.equal(l.scores.get(0).length,2);
  assert.match(labPanel(l,false)[1],/力量 27,455.*幸運 27,455/);
});
test('教學、回顧與人物提示都標示 10 電梯幣，不強迫玩家付費',()=>{
  const lesson=floorCourses.find(c=>c.n===2).steps.find(t=>t.id==='role');
  for(const line of [lesson.text,lessonFor('attributes').hint,noteAction(setup(),lesson).line,errandStories[2].ask])
    assert.match(line,/10 電梯幣/);
});
