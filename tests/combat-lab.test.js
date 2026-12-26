import test from 'node:test';
import assert from 'node:assert/strict';
import { combatLab, labBuilds, labKeys, selectLabBuild, beginLabRun, recordLabFrame, labStats, finishLabRun } from '../src/combat-lab.js';
import { labPanel } from '../src/combat-lab-ui.js';
import { beginRaid, advanceRaid } from '../src/raid.js';
import { raidLife } from '../src/raid-data.js';
import { raidStats } from '../src/raid-gear.js';
import { summonLevel } from '../src/summon-data.js';
import { timeStop } from '../src/blade-end.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { equipArt } from '../src/careers.js';

const noEffect=()=>{},seed=()=>.31;
test('七職十四套預設都能進入相同的九階星門、同配裝同補給，來回切換可通過暫存檢查',()=>{
  const lab=combatLab(true),db=trialStore(),save=storage(()=>db,assert.fail);
  assert.equal(lab.id,'boost');
  const spent=structuredClone(lab.state.hero.attributes.spent);
  for(const id of Object.keys(labBuilds)) {
    assert.ok(selectLabBuild(lab,id));
    const p=lab.state.hero,m=beginRaid(lab.state,{tier:lab.room});
    assert.equal(m.battle.duel.tier,9);
    assert.equal(m.battle.floor.enemies[0].hp,raidLife(9));
    assert.equal(summonLevel(p.rank).level,p.divine?1:999);
    assert.equal(raidStats(p).counts.fang,6);
    if(p.divine) assert.equal(p.attributes.spent.str,1);
    else assert.deepEqual(p.attributes.spent,spent);
    assert.equal(p.food+p.kits,8);
    assert.equal(labKeys(p).length,6);
    if(p.pack) assert.equal(p.pack.units.filter(u=>u.out).length,11);
    assert.ok(save.write(lab.state));
    assert.deepEqual(save.read(),lab.state);
  }
  assert.equal(selectLabBuild(lab,'__proto__'),false);
});
test('各配置獨立保留按鍵，還原只影響當前組，戰鬥中禁止換人',()=>{
  const l=combatLab();
  assert.deepEqual(labKeys(l.state.hero),['無影連劍','劍心解放','疾風連斬','無間居合','一線天','無極劍']);
  assert.ok(equipArt(l.state.hero,0,'bladeEnd'));
  selectLabBuild(l,'boost');
  assert.deepEqual(labKeys(l.state.hero),['神罰靈彈','萬靈解放','魔力灌注','萬靈神域','群獸狂暴','魔力超載']);
  selectLabBuild(l,'manual');assert.equal(labKeys(l.state.hero)[1],'終焉');
  selectLabBuild(l,'manual',true);assert.equal(labKeys(l.state.hero)[1],'劍心解放');
  selectLabBuild(l,'finish');assert.equal(labKeys(l.state.hero)[5],'終焉');
  selectLabBuild(l,'scroll');assert.equal(labKeys(l.state.hero)[0],'疾風連牙');
  beginLabRun(l);assert.equal(selectLabBuild(l,'boost'),false);
  finishLabRun(l,'leave');assert.equal(l.scores.size,0);
});
test('每幀以血量差計算，最佳連續十秒跨過整秒邊界，計時滿六十秒才停止',()=>{
  const l=combatLab(),b=beginRaid(l.state).battle,m=b.floor.enemies[0];
  l.limit=60;beginLabRun(l);
  assert.equal(labStats(l.run).dps,0);
  for(let n=1;n<=3600;n++) {
    if([1,601,1200,1800].includes(n)) m.hp-=n===601?300:100;
    b.duel.ticks++;
    assert.equal(recordLabFrame(l,b),n===3600);
    if(n===599) assert.equal(labStats(l.run).peak,null);
    if(n===600) assert.equal(labStats(l.run).peak,100);
  }
  assert.deepEqual(labStats(l.run),{seconds:60,game:60,damage:600,dps:10,peak:400});
  finishLabRun(l,'timed');
  selectLabBuild(l,'boost');
  beginLabRun(l);recordLabFrame(l,b);finishLabRun(l,'lost');
  assert.equal(l.scores.get(60).length,2);
  assert.match(labPanel(l,false)[1],/召喚師 · 全軍增益.*落敗.*刀客 · 手動連招.*滿 60 秒/);
  l.limit=0;assert.doesNotMatch(labPanel(l,false)[1],/滿 60 秒/);
});
test('實際終焉收刀只計一次，時停計入試打、副本計時凍結，重試不繼承傷害或消耗',()=>{
  const l=combatLab();selectLabBuild(l,'finish');
  const before=structuredClone(l.state),m=beginRaid(l.state),p=m.battle.hero,boss=m.battle.floor.enemies[0];
  beginLabRun(l);
  function tick(keys) {advanceRaid(m,keys,noEffect,seed);recordLabFrame(l,m.battle);}
  for(let i=0;i<60 && !p.swordplay.focus;i++) tick({attack:true});
  const prior=boss.hp;
  tick({fifth:true});
  const stop=timeStop(p);
  assert.ok(stop);
  const at=m.battle.duel.ticks;
  for(let i=0;i<400 && timeStop(p);i++) tick({});
  assert.ok(!timeStop(p));
  assert.equal(m.battle.duel.ticks,at);
  const stat=labStats(l.run);
  assert.ok(stat.seconds-stat.game>=5.94);
  assert.equal(m.battle.duel.result,'won');
  assert.equal(stop.burst,stop.total*100);
  assert.ok(stop.total+stop.burst>prior);
  assert.equal(boss.hp,0);
  assert.equal(stat.damage,Math.round(boss.max-boss.hp));
  assert.equal(stat.dps,Math.round((boss.max-boss.hp)/stat.seconds));
  finishLabRun(l,'won');
  assert.equal(l.scores.get(0)[0].damage,stat.damage);
  assert.deepEqual(before,l.state);
  assert.equal(beginRaid(l.state).battle.floor.enemies[0].hp,boss.max);
});
test('終焉百倍收刀擊破殘血首領，試打不把溢傷算入成績',()=>{
  const l=combatLab();selectLabBuild(l,'finish');
  const m=beginRaid(l.state),boss=m.battle.floor.enemies[0];
  beginLabRun(l);
  boss.hp=10000;
  m.battle.hero.swordplay.focus=10;
  advanceRaid(m,{fifth:true},noEffect,seed);
  recordLabFrame(l,m.battle);
  const stop=timeStop(m.battle.hero);
  assert.ok(stop);
  for(let i=0;i<400 && !m.battle.duel.result;i++) {
    advanceRaid(m,{},noEffect,seed);
    recordLabFrame(l,m.battle);
  }
  assert.equal(m.battle.duel.result,'won');
  assert.ok(stop.burst>10000);
  assert.equal(boss.hp,0);
  const stat=labStats(l.run);
  assert.equal(stat.dps,Math.round(boss.max/stat.seconds));
  finishLabRun(l,'won');
  assert.equal(l.scores.get(0)[0].damage,boss.max);
});
test('召喚師不操作也計入出戰成員傷害，首領倒下即結算，提前結束保留完整紀錄',()=>{
  const l=combatLab(true),m=beginRaid(l.state),before=structuredClone(l.state);
  beginLabRun(l);
  for(let i=0;i<120;i++){advanceRaid(m,{},noEffect,seed);recordLabFrame(l,m.battle);}
  assert.ok(labStats(l.run).damage>0);
  const b=m.battle.floor.enemies[0];
  b.hp=1;
  for(let i=0;i<180 && !m.battle.duel.result;i++) {
    advanceRaid(m,{attack:true},noEffect,seed);
    recordLabFrame(l,m.battle);
  }
  assert.equal(m.battle.duel.result,'won');
  finishLabRun(l,'won');
  assert.equal(l.scores.get(0)[0].damage,b.max);
  assert.deepEqual(before,l.state);
  beginLabRun(l);recordLabFrame(l,beginRaid(l.state).battle);finishLabRun(l,'leave');
  assert.deepEqual(l.scores.get(0).map(r=>r.result),['leave','won']);
});
