import test from 'node:test';
import assert from 'node:assert/strict';
import { beginRaid, advanceRaid, raidDamage } from '../src/raid.js';
import { raidLife, clockCenter, raidDamageHint } from '../src/raid-data.js';
import { signalTrial } from '../src/disaster-trial.js';
import { raidTrial } from '../src/promotion-trial.js';
import { combatLab, selectLabBuild, beginLabRun, recordLabFrame, finishLabRun } from '../src/combat-lab.js';
import { raidPanel } from '../src/raid-ui.js';
import { labPanel } from '../src/combat-lab-ui.js';
import { soulSpec, validSoulSpec } from '../src/soul-index.js';
import { keepSoul, leaveSoul } from '../src/legion.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';
import { errandStories } from '../src/errand-data.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';

const quiet=()=>{},rng=()=>.6;
function battle(tier,deep=false) {
  const {battle:{floor,duel:d}}=beginRaid(raidTrial(9,'fang',false),{tier,deep});
  return {d,m:floor.enemies[0],hit:raidDamage(d,quiet)};
}
test('十階各用固定生命，七職在相同機關下逐段等額扣血，不按角色和累積傷害縮放',()=>{
  const l=combatLab();
  for(const id of ['manual','boost','sun','list','moon','abyss','divine']) {
    assert.ok(selectLabBuild(l,id));
    for(let tier=0;tier<10;tier++) {
      const {battle:{duel:d,floor}}=beginRaid(l.state,{tier});
      const m=floor.enemies[0],amounts=[],hit=raidDamage(d,(a,b,x,y,c,h)=>amounts.push(h.amount));
      assert.equal(m.max,raidLife(tier));
      assert.ok(!tier || raidLife(tier)>raidLife(tier-1));
      const multiplier=tier===1?.835:tier===6?.76:1;
      for(const source of ['hero','spirit','status']) hit(m,100,null,source);
      d.ticks=60;
      hit(m,100);
      assert.deepEqual(amounts,Array(4).fill(100*multiplier));
      assert.ok(Math.abs(m.max-m.hp-400*multiplier)<1e-7);
    }
  }
});
test('同一名九階召喚師跨階普攻，召喚物與本體不互相壓低傷害',()=>{
  const s=raidTrial(9),before=structuredClone(s);
  const first=tier=>{
    const match=beginRaid(s,{tier}),hits=[];
    match.battle.hero.x=clockCenter-40;
    advanceRaid(match,{attack:true,attackStart:true},(a,b,x,y,c,h)=>{
      if(h?.amount) hits.push([h.source,h.amount]);
    },rng);
    return hits;
  };
  const a=first(0),b=first(9);
  assert.ok(a.some(([k,n])=>k==='spirit' && n>1000));
  assert.deepEqual(a.slice(0,6),b.slice(0,6));
  assert.deepEqual(s,before);
});
test('同一筆 1412 傷害跨階一致，拆段、同秒重擊與終焉預結算不衰減',()=>{
  for(const tier of [0,9]) {
    const {d,m,hit}=battle(tier);
    assert.equal(hit.mitigate(m,1412),1412);
    hit(m,1412);
    for(let i=0;i<4;i++) hit(m,353,null,'spirit');
    assert.equal(d.sources.hero,1412);
    assert.equal(d.sources.spirit,1412);
    m.ice=.6;
    hit(m,1412,null,'status');
    assert.equal(d.sources.status,1412*1.06);
    const remain=m.hp;
    hit(m,1e9,null,'finish');hit(m,1e9,null,'finish');
    assert.equal(d.sources.finish,remain);assert.equal(m.hp,0);
  }
});
test('鐵甲、鏡像、電盾、穿透、反擊、冰凍與深層破綻只計一次',()=>{
  const rail=battle(1),mirror=battle(3),dragon=battle(6,true);
  assert.equal(rail.hit.mitigate(rail.m,100),83.5);
  rail.d.open=1;assert.equal(rail.hit.mitigate(rail.m,100),150);
  mirror.d.room.mirrors={index:1};
  for(const kind of ['','god','shadow']) assert.equal(mirror.hit.mitigate(mirror.m,100,kind),0);
  assert.equal(mirror.hit.mitigate(mirror.m,100,'pierce'),100);
  const {m,d,hit}=dragon;
  assert.equal(hit.mitigate(m,100),76);
  assert.equal(hit.mitigate(m,100,'shadow'),82);
  assert.equal(hit.mitigate(m,100,'execute'),100);
  d.room.shield=0;d.open=2;m.ice=.5;d.breach=240;
  hit(m,100);
  assert.equal(d.sources.hero,100*1.5*1.06*1.65);
  assert.equal(hit.mitigate.final(m,100),165);
});
test('舊版副本亡靈、殘魂與受傷狀態可原值存讀，仍拒絕非歷史值和錯誤招式',()=>{
  const s=raidTrial(9,'fang','reaper'),p=s.hero,a=p.legion;
  a.rows=[];a.guard=0;
  for(let tier=0;tier<10;tier++) {
    const base=soulSpec({},tier,true),legacy={...base,max:21600*(tier+1)**2};
    assert.equal(base.max,raidLife(tier));assert.ok(validSoulSpec(base));
    assert.ok(!validSoulSpec({...legacy,max:legacy.max+1}));
    assert.ok(!validSoulSpec({...legacy,moves:[]}));
    if(tier%2) {
      assert.ok(keepSoul(p,legacy));
      a.rows.at(-1).hp-=23;
    } else {
      leaveSoul(p,{x:710,hp:0},s.floor,tier);
      a.souls.at(-1).d=legacy;
    }
  }
  const mem=trialStore(),db=storage(()=>mem,assert.fail);
  assert.ok(db.write(s));assert.deepEqual(db.read(),s);
});
test('七職試打、第八層回顧與第十層交件都能查到現行星門規則',()=>{
  const l=combatLab(),lesson=floorCourses[7].steps.find(o=>o.id==='navigation');
  assert.ok(labPanel(l,false)[1].includes(raidDamageHint));
  assert.ok(lesson.text.includes(raidDamageHint));
  assert.ok(noteAction(signalTrial('future'),lesson).line.includes(raidDamageHint));
  assert.ok(errandStories[10].end.includes(raidDamageHint));
});
test('跨階首幀擊殺顯示毫秒精度，正式與試打的傷害不計溢出',()=>{
  const l=combatLab(true);l.room=0;
  const m=beginRaid(l.state,{tier:0});
  beginLabRun(l);
  advanceRaid(m,{},quiet,rng);
  recordLabFrame(l,m.battle);
  assert.equal(m.battle.duel.result,'won');
  finishLabRun(l,'won');
  assert.equal(l.scores.get(0)[0].damage,raidLife(0));
  assert.match(labPanel(l,false)[1],/0\.017 秒/);
  const report={ticks:1,hits:0,dodges:0,tier:0,result:'won',useCard:true,xp:10};
  assert.match(raidPanel(l.state,'raidResult',report,false)[1],/用時 0\.017 秒/);
});
