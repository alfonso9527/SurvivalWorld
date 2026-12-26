import { reaperArts } from '../src/reaper-data.js';
import { hunterTrial, resetHunterTrial } from '../src/hunter-trial.js';
import { fieldTrial, resetFieldTrial } from '../src/disaster-trial.js';
import { courseTrial } from '../src/course-trial.js';
import { SWORDSMAN } from '../src/sword-data.js';
import { assassinArts } from '../src/assassin-data.js';
import { bowArts } from '../src/bow-data.js';
import { summonAction } from '../src/contract.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { start, step } from '../src/game.js';
import { STEP, BASE, monster, drop } from '../src/data.js';
import { newArrival, routeAction } from '../src/routes.js';
import { fixtureJob, jobScreen } from './role-fixture.js';
import { jobCombat, newJobArts, basicAttack } from '../src/job-combat.js';
import { ART, selectableJobs, known, equipArt, removeArt, remaining, recharge } from '../src/careers.js';
import { artInputs } from '../src/skill-bar.js';
import { storage } from '../src/save.js';
import { attackPower } from '../src/workshop.js';
import { artsPage, arrivalPage } from '../src/role-ui.js';

const rng=()=>.31,key='survivalworld:prototype:v1';
function scenario(job) {
  const s=jobScreen(start(rng));
  assert.ok(fixtureJob(s,job));
  for(const cmd of ['route-2','start']) assert.ok(newArrival(s,cmd));
  s.hero.x=600;s.hero.dir=1;s.hero.hp=20;
  Object.assign(s.floor,{blocks:[],enemies:[],loot:[],ledges:[],objects:[],open:true});
  return s;
}
const target=x=>({...monster(x),hp:100,max:100});
const run=(s,i)=>step(s,i,STEP,()=>{},rng);
for(const [job,kit] of jobCombat.entries()) {
  test('本職預設招式皆可施放、互不刷新冷卻：'+kit.basic.name,()=>{
    const s=scenario(job),p=s.hero;
    if(p.swordplay) p.swordplay.focus=10;
    assert.deepEqual(p.career.slots,kit.arts);
    assert.match(artsPage(p),new RegExp(kit.basic.name));
    assert.equal(new Set(kit.arts).size,5);
    for(const other of jobCombat.filter(j=>j!==kit)) for(const k of other.arts) assert.ok(!known(p,k));
    for(const [slot,k] of kit.arts.entries()) {
      if(!k) {assert.equal(slot,p.assassin || p.divine?4:2);continue;}
      if(k==='summon') {run(s,{skill:true});assert.equal(p.pack.active,false);summonAction(p,'allOn');continue;}
      p.hp=20;
      const m=target(650),rear=target(550);
      s.floor.enemies=[m,rear];s.floor.loot=[drop(760,BASE,'gem')];
      const oldPower=attackPower(p),spec=newJobArts[k],hp=p.hp;
      if(k==='recallArrows') {
        run(s,{attack:true});
        assert.ok(m.hp<m.max || rear.hp<rear.max,'先在本次測試的新目標上留下箭');
      }
      if(k==='mendPack') {
        p.pack.units[0].hp-=5;
      }
      run(s,{[artInputs[slot]]:true});
      assert.equal(remaining(p,k),recharge(p,k),k);
      if(spec?.hit) {
        assert.equal(m.hp,100-oldPower*spec.scale,k);
        assert.equal(rear.hp,spec.radial?100-oldPower*spec.scale:100,k);
        if(spec.freeze) assert.ok(m.ice>=spec.freeze-STEP-.0001,k);
        if(spec.heal) assert.equal(p.hp,hp+Math.min(spec.cap,(spec.radial?2:1)*spec.heal),k);
      }
      if(spec?.restore) assert.equal(p.hp,Math.min(p.max,hp+spec.restore),k);
      if(spec?.guard) assert.ok(p.career.ward>=spec.guard,k);
      if(spec?.speed) assert.equal(p.career.sprint,spec.speed,k);
      run(s,{[artInputs[slot]]:true});
      assert.ok(remaining(p,k)<recharge(p,k),k);
    }
    const timers={...p.career.timers},focus=p.swordplay?.focus;
    assert.ok(removeArt(p,p.assassin || p.divine?3:4));assert.ok(routeAction(s,'jobDefaults'));
    assert.equal(p.swordplay?.focus,focus);
    assert.deepEqual(p.career.slots,kit.arts);assert.deepEqual(p.career.timers,timers);
  });
}
test('J 各職業的射程、單體/群體、回血、控場與擊退皆依本職生效',()=>{
  for(const [job,kit] of jobCombat.entries()) {
    const s=scenario(job),p=s.hero,basic=basicAttack(p);
    const close=target(640),far=target(600+basic.range-1),out=target(600+basic.range+1);
    if(p.blood) p.blood.pool=10;
    s.floor.enemies=[far,out,close];const hp=p.hp,damage=p.blood?attackPower(p)+10:attackPower(p)*(p.assassin ? .68*2 : p.bow ? 0.25 : p.legion ? basic.scale : 1);
    run(s,{attack:true});
    assert.equal(close.hp,100-damage,kit.basic.name);
    assert.equal(far.hp,basic.limit?100:100-damage,kit.basic.name);
    assert.equal(out.hp,100);
    assert.equal(p.hp,hp+(p.blood?damage*.01:basic.heal??0));
    if(basic.freeze) assert.ok(close.ice>0);
    if(basic.push) assert.ok(close.knock>130);
    p.swing=0;
    const isolated=target(600+basic.range-1);s.floor.enemies=[isolated];
    p.dir=-1;run(s,{attack:true});
    assert.ok(isolated.hp<100,'自動面向本職射程內的敵人');
  }
});
test('所有新傷害技能及 J 遵守牆壁、電梯門和搬運限制',()=>{
  for(const [job,kit] of jobCombat.entries()) {
    for(const [slot,key] of kit.arts.entries()) {
      if(!reaperArts[key]?.range && !newJobArts[key]?.hit && !bowArts[key]?.hit && !assassinArts[key]?.attack) continue;
      const s=scenario(job),p=s.hero,m=target(655);
      s.floor.enemies=[m];s.floor.blocks=[{x:630,w:10,h:150,hp:4,max:4}];
      run(s,{[artInputs[slot]]:true});assert.equal(m.hp,100,key);
      p.career.timers[key]=0;p.carry={type:'box',id:'測試',x:p.x};
      run(s,{[artInputs[slot]]:true});assert.equal(remaining(p,key),0,key);
    }
    const s=scenario(job),p=s.hero,m=target(215);
    p.x=170;s.floor.open=false;s.floor.enemies=[m];run(s,{attack:true});
    assert.equal(m.hp,100);
  }
});
test('新角色就職前不能使用本職招式；就職選單顯示六職的六鍵或請神使的隨機面具',()=>{
  const s=start(rng);assert.equal(basicAttack(s.hero).name,'攻擊');
  for(const k of Object.keys(newJobArts)) assert.ok(!known(s.hero,k));
  for(const id of artInputs.slice(1)) run(s,{[id]:true});
  assert.deepEqual(s.hero.career.timers,{});
  jobScreen(s);
  for(const id of selectableJobs) {
    if(id===11) {assert.match(arrivalPage(s),/請神使.*萬神錄.*孫悟空、楊戩、哪吒、關羽、刑天/);continue;}
    const kit=jobCombat[id];
    assert.ok(arrivalPage(s).includes(kit.basic.name));
    for(const k of kit.arts) assert.ok(arrivalPage(s).includes(ART[k]?.name??'空位'));
  }
});
test('怪物場、世界、重試及後段教學均使用正式刀客，二樓保留自由選職',()=>{
  const a=hunterTrial('boar'),b=fieldTrial('outbreak',17,9);
  const verify=s=>{
    assert.equal(s.hero.career.job,SWORDSMAN);
    assert.ok(s.hero.swordplay);
    assert.deepEqual(s.hero.career.slots,jobCombat[SWORDSMAN].arts);
  };
  verify(a);verify(b);
  resetHunterTrial(a,'king');resetFieldTrial(b,{id:'outbreak',seed:18,tier:1});
  verify(a);verify(b);
  assert.equal(courseTrial(2).hero.career.job,null);
  for(let i=3;i<=10;i++) verify(courseTrial(i));
});
test('第 12 版舊角色補空格、原技能和冷卻保留；第 13 版手動卸下不會重填',()=>{
  const s=scenario(0),p=s.hero;
  p.career.slots=[null,'wave',null,null,null];p.career.timers.wave=2.7;
  const raw=JSON.stringify({version:12,state:s}),files=new Map([[key,raw]]);
  const db=()=>storage(()=>({getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)}),assert.fail);
  const open=db(),next=open.read();
  assert.deepEqual(next.hero.career.slots,jobCombat[0].arts);
  assert.equal(remaining(next.hero,'wave'),2.7);
  assert.ok(removeArt(next.hero,4));assert.ok(open.write(next));assert.equal(files.get(key+':backup-v12'),raw);
  assert.deepEqual(db().read(),next);
});
