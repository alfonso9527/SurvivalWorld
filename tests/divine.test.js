import { godFront, godBack } from '../assets/divine-art.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { masks, mortalKeys, godWeapon, divineArts } from '../src/divine-data.js';
import { divineClock, divineWin, godSwitch, lotusSave, validDivine } from '../src/divine-state.js';
import { maskCommand, labMask } from '../src/divine-ui.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { courseTrial } from '../src/course-trial.js';
import { newArrival } from '../src/routes.js';
import { applyExperience } from '../src/workshop.js';
import { equipArt, equippedArt, known } from '../src/careers.js';
import { artInputs } from '../src/skill-bar.js';
import { combatLab, selectLabBuild, beginLabRun, recordLabFrame, finishLabRun } from '../src/combat-lab.js';
import { beginRaid, advanceRaid, raidHit } from '../src/raid.js';

const quiet=()=>{},seed=()=>.99;
function startMedium(index=0) {
  const s=courseTrial(2);
  for(const cmd of ['job-11','route-0','start']) assert.ok(newArrival(s,cmd,()=>(index+.5)/5));
  return s;
}
function memory() {
  const db=trialStore();
  return storage(()=>db,assert.fail);
}
function mediumLab() {
  const lab=combatLab();
  assert.ok(selectLabBuild(lab,'divine'));
  return lab.state;
}
test('首趟換樓後五種隨機結果各得一張，固定零階一級，能存讀且不能重抽',()=>{
  assert.equal(masks.length,5);
  for(const [i,g] of masks.entries()) {
    const s=startMedium(i),p=s.hero,db=memory();
    assert.deepEqual(p.divine.owned,[g.id]);
    assert.equal(godWeapon(p),g);
    assert.deepEqual(p.career.slots,mortalKeys(g));
    assert.ok(!known(p,g.arts[4]));
    assert.ok(!newArrival(s,'job-11'));
    p.xp=900000;
    assert.ok(!applyExperience(p));
    assert.equal(p.rank,1);
    assert.ok(db.write(s));
    assert.deepEqual(db.read(),s);
  }
});
test('正式請神扣一次香火，共用冷卻跨面具、跨存檔，送神恢復借招和 J 配置',()=>{
  const s=startMedium(),p=s.hero,db=memory(),a=p.divine;
  for(let i=0;i<20;i++) divineWin(p,{},quiet);
  assert.ok(equipArt(p,5,'gdHorse'));
  const before=structuredClone(p.career);
  assert.match(maskCommand(s,'form-1',false,()=>false),/儲存失敗/);
  assert.equal(a.incense,200);
  assert.equal(maskCommand(s,'form-1',false,db.write),'');
  assert.equal(a.incense,100);
  assert.equal(equippedArt(p,5),null);
  assert.equal(equippedArt(p,4),'gdGiant');
  assert.ok(!equipArt(p,5,'gdFear'));
  assert.match(maskCommand(s,'pick-guan',false,db.write),/送神/);
  divineClock(p,60,quiet);
  assert.equal(maskCommand(s,'form-2',false,db.write),'');
  divineClock(p,30,quiet);
  assert.equal(maskCommand(s,'form-3',false,db.write),'');
  assert.deepEqual(db.read().hero.divine,a);
  assert.equal(a.left,60);
  divineClock(p,10,quiet);
  assert.equal(a.form,0);
  assert.equal(a.rest,1700);
  assert.equal(a.incense,100);
  assert.deepEqual(p.career,before);
  assert.equal(equippedArt(p,5),'gdHorse');
  assert.equal(maskCommand(s,'pick-guan',false,db.write),'');
  const q=db.read().hero;
  assert.match(godSwitch(q,'guan',2),/冷卻/);
  divineClock(q,1700,quiet);
  assert.equal(godSwitch(q,'guan',2),'');
  assert.equal(q.divine.incense,0);
  assert.equal(godSwitch(q,'guan',0),'');
  divineClock(q,1800,quiet);
  assert.match(godSwitch(q,'wukong',1),/香火不足/);
});
test('擊殺試煉自動收錄，蓮花化身同層限一次，供奉失敗不消耗物資',()=>{
  const s=startMedium(3),p=s.hero,db=memory(),a=p.divine;
  divineWin(p,{practice:true},quiet);
  assert.equal(a.trials.kill,0);
  p.grounded=false;
  for(let i=0;i<100;i++) divineWin(p,{boss:i<3,big:i<8},quiet);
  p.grounded=true;
  assert.deepEqual(new Set(a.owned),new Set(masks.map(g=>g.id)));
  p.hp=0;
  assert.ok(lotusSave(p,2,quiet));
  p.hp=0;
  assert.ok(!lotusSave(p,2,quiet));
  assert.ok(lotusSave(p,3,quiet));
  p.food=2;
  const n=a.incense;
  assert.ok(maskCommand(s,'gift-food',false,()=>false));
  assert.equal(p.food,2);
  assert.equal(a.incense,n);
  assert.equal(maskCommand(s,'gift-food',false,db.write),'');
  assert.equal(p.food,1);
  assert.equal(a.incense,n+25);
  assert.deepEqual(db.read().hero.divine,a);
});
test('拒絕未持有面具、重複收錄、超時和非法境界',()=>{
  const p=startMedium().hero;
  assert.ok(godSwitch(p,'yang',1));
  for(const bad of [{owned:['wukong','wukong']},{weapon:'yang'},{god:'xing'},{form:4},{left:181},{form:1,left:0},{incense:-1},{rest:1801}]) {
    assert.equal(validDivine({...p,divine:{...p.divine,...bad}}),false);
  }
});
test('正式星門與角色共用請神時間；試打副本可自由換神，不改動原角色',()=>{
  const s=mediumLab(),p=s.hero,db=memory();
  assert.equal(godSwitch(p,'wukong',0),'');
  const copy=structuredClone(s);
  const free=beginRaid(s,{tier:9});
  for(const g of masks) for(const form of [1,2,3,0]) {
    assert.equal(maskCommand(s,'pick-'+g.id,true,assert.fail,free.battle),'');
    assert.equal(maskCommand(s,'form-'+form,true,assert.fail,free.battle),'');
    advanceRaid(free,{},quiet,seed);
    assert.equal(free.battle.hero.divine.god,g.id);
    assert.equal(free.battle.hero.divine.form,form);
    assert.equal(free.battle.hero.divine.rest,0);
  }
  assert.deepEqual(s,copy);
  const paid=beginRaid(s,{tier:9},db.write);
  assert.equal(maskCommand(s,'form-1',false,db.write,paid.battle),'');
  assert.equal(p.divine.incense,0);
  assert.equal(db.read().hero.divine.rest,1800);
  advanceRaid(paid,{},quiet,seed);
  assert.ok(p.divine.rest<1800 && p.divine.rest>1799);
  assert.ok(p.divine.left<180);
});
for(const g of masks) test(g.name+' · 三境界在九階星門實際使用神兵與五招，降神擋下首領致命攻擊',()=>{
  const s=mediumLab();
  for(const form of [1,2,3]) {
    assert.ok(labMask(s.hero,g.id,form));
    for(const input of ['attack',...artInputs]) {
      const m=beginRaid(s,{tier:9}),p=m.battle.hero,o=m.battle.floor.enemies[0];
      const key=g.arts[artInputs.indexOf(input)];
      const old=p.hp;
      raidHit(p,o,old*10,false,quiet);
      assert.equal(p.hp,old);
      advanceRaid(m,{[input]:true},quiet,seed);
      if(key) assert.ok(p.career.timers[key]>0,divineArts[key].name);
      for(let j=0;j<62;j++) advanceRaid(m,{},quiet,seed);
      if(['gdStop','gdFear'].includes(key)) assert.ok(o.ice>0);
      else assert.ok(o.hp>=0 && o.hp<o.max,g.name+' '+form+' '+input);
    }
  }
});
test('哪吒可同時出招，切境界不刷新招式冷卻',()=>{
  const s=mediumLab();
  labMask(s.hero,'nezha',1);
  const m=beginRaid(s,{tier:9}),p=m.battle.hero;
  advanceRaid(m,Object.fromEntries(artInputs.map(k=>[k,true])),quiet,seed);
  for(const k of masks[2].arts) assert.ok(p.career.timers[k]>0,k);
  const old=p.career.timers.gdRing;
  labMask(p,'nezha',3);
  advanceRaid(m,{skill:true},quiet,seed);
  assert.ok(p.career.timers.gdRing<old);
});
test('天眼標記與成神常駐的小型瞳環半徑有效，五神特效可連續重繪',()=>{
  let small=0;
  const c=new Proxy({
    arc(x,y,r){ assert.ok(Number.isFinite(r) && r>0);if(r<4) small++; },
    createRadialGradient(){return {addColorStop:quiet};}
  },{get:(ctx,k)=>ctx[k]??quiet});
  const s=mediumLab();
  for(const g of masks) for(const form of [1,3]) {
    labMask(s.hero,g.id,form);
    const m=beginRaid(s,{tier:9}),b=m.battle;
    for(const input of artInputs) {
      advanceRaid(m,{[input]:true},quiet,seed);
      godBack(c,b,b.hero,b.floor,1);
      godFront(c,b.hero,b.floor,1);
    }
  }
  assert.ok(small>0);
});
test('持續練招保留實扣傷害和境界倒數，換回一般試打或其他職業不會重生',()=>{
  const lab=combatLab();
  selectLabBuild(lab,'divine');
  lab.refill=true;
  const fight=beginRaid(lab.state,{tier:9}),b=fight.battle,o=b.floor.enemies[0];
  beginLabRun(lab);
  for(let i=1;i<=3;i++) {
    o.hp=1;b.hero.swing=0;
    advanceRaid(fight,{attack:true},quiet,seed);
    assert.equal(b.duel.result,'won');
    assert.ok(!recordLabFrame(lab,b));
    assert.equal(b.duel.result,'');
    assert.equal(o.hp,o.max);
    assert.equal(lab.run.rounds,i);
    assert.equal(lab.run.damage,i*o.max);
  }
  assert.ok(b.hero.divine.left<180);
  finishLabRun(lab,'leave');
  assert.equal(lab.scores.get(0)[0].rounds,3);
  lab.refill=false;
  beginLabRun(lab);
  o.hp=1;b.hero.swing=0;
  advanceRaid(fight,{attack:true},quiet,seed);
  recordLabFrame(lab,b);
  assert.equal(b.duel.result,'won');
  finishLabRun(lab,'won');
  assert.equal(lab.scores.get(0).length,2);
  lab.refill=true;
  selectLabBuild(lab,'sun');
  beginLabRun(lab);
  assert.equal(lab.run.refill,false);
});
