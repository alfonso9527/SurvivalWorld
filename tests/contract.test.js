import test from 'node:test';
import assert from 'node:assert/strict';
import { contractTrial, trialStore } from '../src/contract-trial.js';
import { summonAction, feedSpirit, learnContract, spLeft, maxMana, manaGain, manaDrain, activeUnits, entryCost, sustain, maxSpirit, syncPack } from '../src/contract.js';
import { contractTree, contractArts, spiritList } from '../src/contract-data.js';
import { validPack } from '../src/contract-save.js';
import { skillTreePage, contractPage } from '../src/contract-ui.js';
import { packEncounter, updatePack } from '../src/summons.js';
import { shareDamage } from '../src/pack-defense.js';
import { step } from '../src/game.js';
import { storage } from '../src/save.js';
import { beginArt, equipArt, removeArt, known, remaining } from '../src/careers.js';
import { selectionCasts } from '../src/contract-cast.js';
import { STEP, monster } from '../src/data.js';
import { basicAttack } from '../src/job-combat.js';

const note=()=>{},rng=()=>.33;
function cycle(s) {
  const db=trialStore(),load=()=>storage(()=>db,assert.fail);
  assert.ok(load().write(s));const restored=load().read();assert.deepEqual(restored,s);return restored;
}
function field() {
  const s=contractTrial(),p=s.hero;
  p.x=400;p.dir=1;
  Object.assign(s.floor,{ledges:[],objects:[],events:[],blocks:[],enemies:[440,465].map(x=>({...monster(x),hp:9000,max:9000,seal:3}))});
  summonAction(p,'allOn');
  return s;
}
test('試演隔離、各轉技能樹與所有前置條件、SP 及升級上限',()=>{
  const s=contractTrial(),p=s.hero,a=p.pack;
  const first=trialStore(),second=trialStore(); first.setItem('slot','1');assert.equal(second.getItem('slot'),null);
  assert.equal(a.units.length,11);assert.equal(Object.keys(a.sp).length,Object.keys(contractTree).length-1);
  assert.equal(basicAttack(p).name,'神罰靈彈');
  assert.match(contractPage(p),/全部召喚/);
  assert.match(skillTreePage(p,8),/靈魂契約Ⅲ/);
  for(const d of spiritList) assert.ok(d.skills.length<=3&&d.passives.split('、').length<=3);
  a.sp={};p.career.slots[2]=null;
  assert.equal(known(p,'awaken'),false);assert.match(learnContract(p,'thunderBolt'),/先學/);
  for(const d of Object.values(contractTree).filter(d=>d.tier)) {
    for(let i=0;i<d.max;i++) {
      const left=spLeft(p);
      assert.match(learnContract(p,d.key),/已學習/);
      assert.equal(spLeft(p),left-d.cost);
    }
    assert.match(learnContract(p,d.key),/已滿/);
  }
  assert.ok(spLeft(p)>=0);cycle(s);
});
test('解放可從空場全召喚，保留陣亡與冷卻，到期恢復耗魔',()=>{
  const s=contractTrial(),p=s.hero,a=p.pack;
  a.units[0].hp=0;a.units[1].skill=3;
  step(s,{fifth:true},STEP,note,rng);
  assert.equal(activeUnits(p).length,10);assert.equal(manaDrain(p),0);
  assert.ok(activeUnits(p).every(u=>u.awake));assert.ok(a.units[1].skill>0);
  const saved=cycle(s);
  for(let i=0;i<370;i++) step(saved,{},STEP,note,rng);
  assert.ok(manaDrain(saved.hero)>0);assert.equal(saved.hero.pack.units[0].hp,0);
});
test('逐隻與全體收放、復甦費、魔力不足不扣款及收回順序',()=>{
  const s=contractTrial(),p=s.hero,a=p.pack;
  a.mp=1;assert.match(summonAction(p,'allOn'),/魔力不足/);assert.equal(a.mp,1);assert.equal(a.active,false);
  a.mp=maxMana(p);summonAction(p,'on',0);summonAction(p,'on',1);summonAction(p,'off',0);
  assert.deepEqual(activeUnits(p).map(v=>v.id),[1]);
  a.units[0].hp=0;summonAction(p,'allOn');assert.equal(a.units[0].out,false);
  const before=a.mp,cost=entryCost(p,a.units[0]);summonAction(p,'revive',0);
  assert.equal(a.mp,before-cost);assert.ok(a.units[0].out);
  summonAction(p,'priority',1);a.mp=.01;sustain(p,STEP,note);
  assert.equal(a.units[1].out,false);assert.ok(a.active);assert.ok(manaDrain(p)<=manaGain(p));
  cycle(s);
});
test('未滿轉與錯誤快照不可越級、重複契約或取得非法資源',()=>{
  for(const change of [a=>a.mp=-1,a=>a.souls=101,a=>a.order.fill(1),a=>a.sp.awaken=4,a=>delete a.sp.reservoir,
    a=>a.buff.legacy99=3,a=>a.buff.fake=1,a=>a.units[4].id=0,a=>a.units[6].hp=Infinity]) {
    const p=contractTrial().hero;change(p.pack);assert.ok(!validPack(p));
  }
  const p=contractTrial().hero;
  p.rank=1;delete p.pack;syncPack(p);
  assert.match(learnContract(p,'spring'),/尚未/);
  assert.match(summonAction(p,'on',10),/無法/);
});
for(const [key,d] of Object.entries(contractArts)) test(d.tier+' 轉可配置、施放與重讀 · '+d.name,()=>{
  const s=field(),p=s.hero,a=p.pack;
  if(key==='revive'||key==='remake') {summonAction(p,'off',0);a.units[0].hp=0;}
  if(key!=='awaken') assert.ok(equipArt(p,2,key));
  const events=[],emit=(...args)=>events.push(args);
  step(s,{third:true},STEP,emit,rng);
  if(selectionCasts.includes(key)) {
    assert.deepEqual(events[0],['contract',key]);
    assert.equal(remaining(p,key),0);
    assert.equal(beginArt(p,2,emit,{id:4}),key);
  }
  assert.ok(remaining(p,key)>0,JSON.stringify(events[0]));
  assert.equal(p.career.fx,key);cycle(s);
  if(d.kind==='開關') {assert.equal(a[key],true);removeArt(p,2);assert.equal(a[key],false);}
  if(['revive','remake'].includes(key)) assert.ok(a.units[0].hp&&a.units[0].out);
  if(key==='balance') assert.ok(a.shield);
  if(key==='avatar') assert.equal(a.avatar.id,4);
  if(key==='awaken') assert.ok(a.units[4].awake);
  if(key==='ride') assert.equal(a.riding,true);
  if(key==='blink') assert.ok(p.x>400);
  if(key==='soulBurst') {
    assert.equal(activeUnits(p).length,0);
    assert.equal(s.floor.enemies.length,0);
    assert.equal(a.souls,a.sp.recycle*a.units.length+2*(1+a.sp.harvest));
  }
  if(key==='sacrifice') assert.equal(a.souls,95);
});
test('目標取消、資源不足或相同冷卻中的技能都不扣款',()=>{
  const s=contractTrial(),p=s.hero,a=p.pack;
  const before=a.mp;beginArt(p,2,note,{id:9});assert.equal(a.mp,before);assert.equal(remaining(p,'awaken'),0);
  summonAction(p,'on',9);a.mp=1;beginArt(p,2,note,{id:9});assert.equal(a.mp,1);
  a.mp=500;beginArt(p,2,note,{id:9});equipArt(p,0,'awaken');beginArt(p,0,note,{id:9});
  assert.equal(a.mp,410);cycle(s);
});
test('土螻餵食保護穿戴中裝備，材料與成長一同存讀，重複召喚不能回血',()=>{
  const s=field(),p=s.hero,a=p.pack,life=p.max;
  p.owned.blade=p.wear.blade=true;feedSpirit(p,'blade');assert.ok(p.owned.blade);
  p.wear.blade=false;feedSpirit(p,'blade');assert.equal(p.owned.blade,false);
  assert.equal(a.food.power,4);feedSpirit(p,'wood');assert.equal(p.wood,9);
  p.hp=50;summonAction(p,'off',8);assert.ok(p.max<life);
  summonAction(p,'on',8);assert.equal(p.max,life);assert.equal(p.hp,50);cycle(s);
});
test('鳳凰最多五次涅槃與蛋倒數，玉兔以命換命，永久死亡機制獨立',()=>{
  const s=contractTrial(),p=s.hero,a=p.pack,u=a.units[9];summonAction(p,'on',9);
  for(let i=0;i<6;i++) {
    u.hp=1;shareDamage(p,100,note);
    if(i===5) break;
    assert.ok(u.egg);cycle(s);assert.match(summonAction(p,'revive',9),/無法/);
    for(let j=0;j<430;j++) step(s,{},STEP,note,rng);
    assert.equal(u.lives,i+1);assert.equal(u.hp,maxSpirit(p,u));a.mp=maxMana(p);
  }
  assert.equal(u.egg,0);assert.equal(u.hp,0);
  summonAction(p,'on',6);p.hp=1;a.buff.refuge=5;
  assert.equal(shareDamage(p,20,note),0);assert.ok(p.hp>1);assert.equal(a.units[6].hp,0);cycle(s);
});
test('每隻召喚物能自行選用所有主動技，技能冷卻中仍可普攻',()=>{
  for(const d of spiritList) {
    const s=contractTrial(),p=s.hero,a=p.pack,u=a.units[d.id];summonAction(p,'on',u.id);
    const enemies=[20,24].map(x=>({...monster(p.x+x),max:1000000,hp:200000,dragon:2,venom:5,fire:4}));
    a.devour=1;u.stack=4;u.hp*=.5;
    const ctx=packEncounter(p,enemies,[],[0,1000],(m,n)=>m.hp-=n);
    for(let i=d.skills.length;i>=0;i--) {
      u.attack=0;updatePack(ctx,STEP,note,rng);assert.equal(u.cast,i,d.name);
    }
    cycle(s);
  }
});
test('長時交戰可連續存讀，召喚、技能追擊與玩家共用唯一擊殺結算',()=>{
  const s=contractTrial(),p=s.hero;
  summonAction(p,'allOn');
  const count=s.floor.enemies.length;
  for(let i=0;i<600;i++) {
    step(s,{door:i===0,fifth:i===65,axis:i<94?1:0,attack:i>65},STEP,note,rng);
    if(i%30===0) cycle(s);
  }
  assert.ok(p.kills>0);assert.equal(p.kills+s.floor.enemies.length,count);cycle(s);
});
test('異常、淨化與防禦皆由召喚師契約處理，首領衝擊波可被吞噬',()=>{
  const s=field(),p=s.hero,a=p.pack;
  shareDamage(p,12,note,{kind:'runner'});
  assert.ok(a.buff.poison>0);
  assert.equal(shareDamage(p,30,note,{kind:'king'},true),0);assert.equal(a.devour,1);
  shareDamage(p,30,note,{kind:'king'},true);assert.ok(a.units[3].slow);
  step(s,{},STEP,note,rng);
  assert.ok(!a.buff.poison&&!a.units[3].slow);cycle(s);
});
test('全員覺醒後白犬可群體凍結，收回不重置招式',()=>{
  const s=field(),p=s.hero;
  summonAction(p,'allOff');summonAction(p,'on',1);p.pack.units[1].awake=5;
  const enemies=[monster(415),monster(450)];
  const ctx=packEncounter(p,enemies,[],[0,1000],note);
  updatePack(ctx,STEP,note,rng);assert.ok(enemies.every(m=>m.ice>0));
  summonAction(p,'off',1);summonAction(p,'on',1);assert.ok(p.pack.units[1].skill>0);
});
