import { godFront, godBack } from '../assets/divine-art.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { riftTrial } from '../src/rift-trial.js';
import { masks, mortalKeys, godWeapon, divineArts } from '../src/divine-data.js';
import { divineClock, divineWin, godSwitch, lotusSave, validDivine } from '../src/divine-state.js';
import { maskCommand, labMask, maskBook, maskSelector, setupGodBar } from '../src/divine-ui.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { courseTrial } from '../src/course-trial.js';
import { newArrival } from '../src/routes.js';
import { applyExperience } from '../src/workshop.js';
import { equipArt, equippedArt, known, removeArt, prayerSlot } from '../src/careers.js';
import { artInputs } from '../src/skill-bar.js';
import { input } from '../src/controls.js';
import { artsPage } from '../src/role-ui.js';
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
  assert.equal(a.rest,80);
  assert.equal(a.incense,100);
  assert.deepEqual(p.career,before);
  assert.equal(equippedArt(p,5),'gdHorse');
  assert.equal(maskCommand(s,'pick-guan',false,db.write),'');
  const q=db.read().hero;
  assert.match(godSwitch(q,'guan',2),/冷卻/);
  divineClock(q,80,quiet);
  assert.equal(godSwitch(q,'guan',2),'');
  assert.equal(q.divine.incense,0);
  assert.equal(godSwitch(q,'guan',0),'');
  assert.equal(q.divine.rest,60);
  divineClock(q,60,quiet);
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
  assert.equal(db.read().hero.divine.rest,30);
  advanceRaid(paid,{},quiet,seed);
  assert.ok(p.divine.rest<30 && p.divine.rest>29);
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

for(const [form,rest] of [[1,30],[2,60],[3,180]]) test('境界 '+form+' 從發動起共用 '+rest+' 秒，送神、換面具和讀檔不重置',()=>{
  const s=startMedium(),p=s.hero,a=p.divine,db=memory();
  a.owned.push('guan');a.incense=300;
  assert.equal(maskCommand(s,'form-'+form,false,db.write),'');
  assert.equal(a.rest,rest);assert.equal(a.incense,200);assert.equal(a.left,180);
  divineClock(p,4.25,quiet);
  assert.equal(maskCommand(s,'form-0',false,db.write),'');
  assert.equal(maskCommand(s,'pick-guan',false,db.write),'');
  const t=db.read(),b=t.hero.divine;
  assert.equal(b.rest,rest-4.25);
  assert.match(godSwitch(t.hero,'guan',1),/冷卻/);
  divineClock(t.hero,rest-4.26,quiet);
  assert.match(godSwitch(t.hero,'guan',1),/冷卻/);
  divineClock(t.hero,.01,quiet);
  assert.equal(b.rest,0);assert.equal(godSwitch(t.hero,'guan',1),'');
  assert.equal(b.incense,100);assert.equal(b.rest,30);
});
test('一場只取最高境界，切換不退計時，抵扣和超過低階冷卻的遊玩時間都能折抵',()=>{
  const s=startMedium(),p=s.hero,a=p.divine,db=memory();
  a.incense=1000;
  const run=cmd=>assert.equal(maskCommand(s,cmd,false,db.write),'');
  run('form-1');run('cut-10');divineClock(p,40,quiet);
  assert.equal(a.rest,0);assert.equal(a.left,140);
  run('form-2');assert.equal(a.rest,10);
  run('form-1');run('form-2');assert.equal(a.rest,10);
  run('cut-max');assert.equal(a.rest,0);
  run('form-3');assert.equal(a.rest,120);
  run('form-1');run('form-3');run('form-1');assert.equal(a.rest,120);
  assert.equal(a.left,140);assert.equal(a.incense,700);
  assert.deepEqual(db.read().hero.divine,a);
  run('form-0');assert.equal(a.rest,120);
});
test('成神倒數可分次抵扣，保留技能冷卻與降神時間，清除後不會連扣或自動請神',()=>{
  const s=startMedium(),p=s.hero,a=p.divine,db=memory();
  a.incense=2100;
  const run=cmd=>assert.equal(maskCommand(s,cmd,false,db.write),'');
  run('form-3');
  p.career.timers.gdGiant=5;
  assert.match(maskBook(p),/1800 香火/);
  run('cut-1');assert.equal(a.rest,179);assert.equal(a.incense,1990);
  run('cut-10');assert.equal(a.rest,169);assert.equal(a.incense,1890);
  run('cut-max');assert.equal(a.rest,0);assert.equal(a.incense,200);
  assert.equal(a.left,180);assert.equal(a.form,3);assert.equal(p.career.timers.gdGiant,5);
  assert.match(maskCommand(s,'cut-max',false,assert.fail),/已結束/);
  assert.equal(a.incense,200);assert.deepEqual(db.read().hero.divine,a);
  run('form-0');assert.equal(a.rest,0);run('form-2');assert.equal(a.incense,100);
});
test('香火不足可抵部分，拒絕多扣、無效操作、存檔失敗與免費試打',()=>{
  const s=startMedium(),a=s.hero.divine,db=memory();
  a.incense=135;
  assert.equal(maskCommand(s,'form-1',false,db.write),'');
  const initial=structuredClone(a);
  for(const cmd of ['cut-10','cut-0','cut--5','cut-1e1','cut-1-extra','cut-','cut-999']) assert.ok(maskCommand(s,cmd,false,assert.fail));
  assert.ok(maskCommand(s,'cut-max',true,assert.fail));
  assert.match(maskCommand(s,'cut-1',false,()=>false),/儲存失敗/);
  assert.deepEqual(a,initial);assert.deepEqual(db.read().hero.divine,a);
  assert.match(maskBook(s.hero),/減 3 秒/);assert.doesNotMatch(maskSelector(s.hero,true),/god-cut-/);
  assert.equal(maskCommand(s,'cut-max',false,db.write),'');
  assert.equal(a.incense,5);assert.equal(a.rest,27);
  assert.match(maskCommand(s,'cut-max',false,assert.fail),/香火不足/);
  assert.equal(a.incense,5);
});
test('倒數最後一小段按一秒收費，固定步進沒有額外一秒的誤差',()=>{
  const s=startMedium(),p=s.hero,db=memory();p.divine.incense=500;
  assert.equal(maskCommand(s,'form-1',false,db.write),'');
  for(let i=0;i<60;i++) divineClock(p,1/60,quiet);
  assert.equal(p.divine.rest,29);
  divineClock(p,28.8,quiet);
  assert.ok(p.divine.rest<1 && p.divine.rest>0);
  assert.equal(maskCommand(s,'cut-max',false,db.write),'');
  assert.equal(p.divine.incense,390);assert.equal(p.divine.rest,0);
});
test('正式副本抵扣與本尊、存檔共用，未寫入與戰鬥結束不扣香火',()=>{
  const s=mediumLab(),db=memory(),a=s.hero.divine;
  godSwitch(s.hero,a.god,0);a.incense=2100;
  const m=beginRaid(s,{tier:9},db.write);
  const run=(cmd,write=db.write)=>maskCommand(s,cmd,false,write,m.battle);
  assert.equal(run('form-3'),'');assert.equal(run('form-0'),'');
  assert.ok(run('cut-max',()=>false));assert.equal(a.rest,180);assert.equal(a.incense,2000);
  assert.equal(run('cut-10'),'');
  assert.equal(m.battle.hero.divine,a);assert.equal(a.rest,170);assert.equal(a.incense,1900);
  assert.deepEqual(db.read().hero.divine,a);
  m.battle.duel.result='leave';
  assert.ok(run('cut-max',assert.fail));assert.equal(a.rest,170);
});
test('既有三十分鐘存檔依境界抵回已過時間，無境界使用最低檔，重讀不重算',()=>{
  for(const [form,rest,expect] of [[1,1780,10],[2,1750,10],[3,1780,160],[0,1792,22],[0,1000,0],[0,121,0]]) {
    const s=startMedium(),mem=trialStore(),db=storage(()=>mem,assert.fail);
    Object.assign(s.hero.divine,{form,rest,left:form?45:0,incense:335});
    mem.setItem('survivalworld:prototype:v1',JSON.stringify({version:25,state:s}));
    const t=db.read();assert.ok(t);
    assert.equal(t.hero.divine.rest,expect);
    assert.equal(t.hero.divine.incense,335);assert.equal(t.hero.divine.left,s.hero.divine.left);
    assert.ok(db.write(t));assert.deepEqual(db.read(),t);
  }
});
test('請神使香火試演開放五神，原獵場與一般角色維持原有資源',()=>{
  const trial=riftTrial(new URLSearchParams('job=medium&start=incense'));
  assert.equal(trial.hero.divine.incense,3000);
  assert.equal(trial.hero.divine.owned.length,5);
  assert.equal(maskCommand(trial,'form-3',false,memory().write),'');
  assert.equal(trial.hero.divine.rest,180);
  assert.equal(trial.hero.divine.incense,2900);
  for(const s of [startMedium(),riftTrial(new URLSearchParams('job=medium'))]) {
    assert.equal(s.hero.divine.incense,100);
    assert.equal(s.hero.divine.owned.length,1);
  }
  assert.equal(riftTrial(new URLSearchParams('job=blade&start=incense')).hero.divine,undefined);
});
test('不接受超額倒數、矛盾的境界記錄或負的抵扣時間',()=>{
  const p=startMedium().hero;
  godSwitch(p,p.divine.god,3);
  for(const bad of [{rest:181},{rest:179},{recast:null},{recast:{passed:-5,peak:3}},{recast:{passed:20,peak:2}},{recast:{passed:Infinity,peak:3}}])
    assert.equal(validDivine({...p,divine:{...p.divine,...bad}}),false);
});

test('凡人燒香拜佛按剩餘秒數整筆支付，三境共用，保留借招與個別技能冷卻',()=>{
  for(const [form,seconds] of [[1,30],[2,60],[3,180]]){
    const s=startMedium(),p=s.hero,a=p.divine,db=memory();
    a.incense=3000;
    const cast=cmd=>maskCommand(s,cmd,false,db.write);
    assert.equal(cast('form-'+form),'');
    assert.match(maskCommand(s,'pray',false,assert.fail),/先送神/);
    divineClock(p,5.4,quiet);
    assert.equal(cast('form-0'),'');
    p.career.timers.gdGiant=6;
    const before=structuredClone(p.career);
    assert.match(maskBook(p),/data-act="god-pray"/);
    assert.equal(cast('pray'),'');
    assert.equal(a.incense,2900-(seconds-5)*10);
    assert.equal(a.rest,0);assert.equal(a.recast,null);assert.equal(a.form,0);assert.equal(a.left,0);
    assert.deepEqual(p.career,before);
    assert.deepEqual(db.read().hero.divine,a);
    assert.match(maskCommand(s,'pray',false,assert.fail),/已結束/);
    assert.equal(cast('form-2'),'');
    assert.equal(a.rest,60);assert.equal(a.incense,2800-(seconds-5)*10);
  }
});
test('燒香拜佛不足不扣、失敗回滾，保留原有按秒抵扣並處理最後不足一秒',()=>{
  const s=startMedium(),a=s.hero.divine,db=memory();
  a.incense=399;
  for(const cmd of ['form-1','form-0'])assert.equal(maskCommand(s,cmd,false,db.write),'');
  for(const cmd of ['pray','pray-max','pray-1','pray-'])assert.ok(maskCommand(s,cmd,false,assert.fail));
  assert.equal(a.incense,299);assert.equal(a.rest,30);
  assert.match(maskBook(s.hero),/data-act="god-pray"[^>]* disabled/);
  assert.equal(maskCommand(s,'cut-10',false,db.write),'');
  divineClock(s.hero,19.85,quiet);
  const before=structuredClone(a);
  assert.ok(maskCommand(s,'pray',true,assert.fail));
  assert.match(maskCommand(s,'pray',false,()=>false),/儲存失敗/);
  assert.deepEqual(a,before);
  assert.equal(maskCommand(s,'pray',false,db.write),'');
  assert.equal(a.rest,0);assert.equal(a.incense,189);
});
test('星門凡人技共用本人香火，免冷卻分身、已結束的戰鬥和其他職業不能代扣',()=>{
  const s=mediumLab(),db=memory(),a=s.hero.divine;
  godSwitch(s.hero,a.god,0);a.incense=700;
  const m=beginRaid(s,{tier:1},db.write);
  for(const cmd of ['form-2','form-0'])assert.equal(maskCommand(s,cmd,false,db.write,m.battle),'');
  assert.ok(maskCommand(s,'pray',false,assert.fail,structuredClone(m.battle)));
  assert.ok(maskCommand(s,'pray',true,assert.fail,m.battle));
  m.battle.duel.result='lost';
  assert.ok(maskCommand(s,'pray',false,assert.fail,m.battle));
  m.battle.duel.result='';
  assert.equal(maskCommand(s,'pray',false,db.write,m.battle),'');
  assert.equal(m.battle.hero.divine,a);assert.equal(a.rest,0);assert.equal(a.incense,0);
  assert.deepEqual(db.read().hero.divine,a);
  assert.ok(maskCommand(courseTrial(1),'pray',false,assert.fail));
});

test('五神共用凡人 O 燒香拜佛，成神換成各自大招，送神與讀檔後復原',()=>{
  for(const [i,g] of masks.entries()){
    const s=startMedium(i),p=s.hero,db=memory();
    p.divine.incense=2200;
    const cast=cmd=>assert.equal(maskCommand(s,cmd,false,db.write),'');
    assert.ok(prayerSlot(p,4));
    assert.match(artsPage(p),/<kbd>O<\/kbd>燒香拜佛/);
    cast('form-3');
    assert.ok(!prayerSlot(p,4));
    assert.equal(equippedArt(p,4),g.arts[4]);
    cast('form-0');
    assert.ok(prayerSlot(p,4));
    assert.ok(prayerSlot(db.read().hero,4));
    cast('pray');
    assert.equal(p.divine.incense,300);
    assert.equal(p.divine.rest,0);
  }
});
test('凡人 O 尊重舊配招，卸下才恢復燒香拜佛，其他欄位與非請神使不套用',()=>{
  const s=startMedium(),p=s.hero,db=memory(),key=masks[0].arts[0];
  assert.ok(!prayerSlot(courseTrial(1).hero,4));
  assert.ok(!prayerSlot(p,3));
  assert.ok(equipArt(p,4,key));
  assert.ok(!prayerSlot(p,4));
  assert.equal(maskCommand(s,'form-1',false,db.write),'');
  assert.equal(maskCommand(s,'form-0',false,db.write),'');
  const hero=db.read().hero;
  assert.equal(equippedArt(hero,4),key);
  assert.ok(!prayerSlot(hero,4));
  assert.ok(removeArt(hero,4));
  assert.ok(prayerSlot(hero,4));
});
test('神明列常駐送神，數字 9 送神，數字 0 無作用，鍵盤 O 與觸控第五格各只施放一次',()=>{
  const s=startMedium(),p=s.hero,db=memory(),calls=[];
  p.divine.incense=3000;
  const cmd=k=>{calls.push(k);assert.equal(maskCommand(s,k,false,db.write),'');};
  const fifth=Object.assign(new EventTarget(),{dataset:{key:'fifth'},classList:{add:quiet,remove:quiet},setPointerCapture:quiet});
  const bar=Object.assign(new EventTarget(),{style:{setProperty:quiet},firstChild:{}});
  globalThis.window=new EventTarget();
  globalThis.document={querySelectorAll:()=>[fifth]};
  try{
    const sync=setupGodBar(bar,()=>s,()=>false,false,cmd);
    const controls=input(quiet,()=>true,{unlock:quiet},key=>{
      if(key!=='fifth' || !prayerSlot(p,4))return false;
      cmd('pray');return true;
    });
    const press=(code,repeat=false)=>window.dispatchEvent(Object.assign(new Event('keydown'),{code,repeat}));
    sync();
    assert.match(bar.innerHTML,/title="送神 \(9\)" disabled>送神/);
    press('Digit8');sync();
    assert.match(bar.innerHTML,/title="送神 \(9\)">送神/);
    press('KeyO');assert.equal(controls.poll().fifth,true);
    window.dispatchEvent(Object.assign(new Event('keyup'),{code:'KeyO'}));
    press('Digit9');press('Digit0');sync();
    assert.match(bar.innerHTML,/disabled>送神/);
    assert.deepEqual(calls,['form-3','form-0']);
    press('KeyO');press('KeyO',true);
    assert.equal(controls.poll().fifth,undefined);
    press('Digit6');press('Digit9');
    fifth.dispatchEvent(Object.assign(new Event('pointerdown'),{button:0,pointerId:1}));
    fifth.dispatchEvent(Object.assign(new Event('click'),{detail:1}));
    assert.deepEqual(calls,['form-3','form-0','pray','form-1','form-0','pray']);
    assert.equal(p.divine.incense,700);
  }finally{
    delete globalThis.document;delete globalThis.window;
  }
});
