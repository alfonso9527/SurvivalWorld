import test from 'node:test';
import assert from 'node:assert/strict';
import { combatLab, selectLabBuild, beginLabRun, recordLabFrame, finishLabRun } from '../src/combat-lab.js';
import { labPanel } from '../src/combat-lab-ui.js';
import { fitLabSet, deployLab } from '../src/lab-options.js';
import { soulLoad, soulCount } from '../src/legion.js';
import { raidSets, raidStats, validRaidGear } from '../src/raid-gear.js';
import { beginRaid, advanceRaid, recordRaidVictory, settleRaid } from '../src/raid.js';
import { raidTrial } from '../src/promotion-trial.js';
import { clockCenter } from '../src/raid-data.js';
import { starDamage, starOpening } from '../src/star-armor.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';

const silent=()=>{},fixed=()=>.999;
test('六職業可換四種六件套並挑戰十座星門，不動技能與投入點數',()=>{
  const l=combatLab();
  for(const id of ['boost','manual','sun','list','moon','abyss']) {
    selectLabBuild(l,id);
    const p=l.state.hero,spent=structuredClone(p.attributes.spent);
    for(const key of Object.keys(raidSets)) {
      assert.ok(fitLabSet(p,key));
      assert.equal(raidStats(p).counts[key],6);assert.ok(validRaidGear(p));
      assert.deepEqual(p.attributes.spent,spent);
    }
    assert.equal(fitLabSet(p,'wrong'),false);
    for(let tier=0;tier<=9;tier++) {
      const m=beginRaid(l.state,{tier,deep:true});
      assert.equal(m.tier,tier);assert.ok(m.battle.duel.deep);
      advanceRaid(m,{attack:true,attackStart:true},silent,fixed);
    }
  }
});
test('軍團名單檢查單位槽重、單一首領、試打中禁止替換與全滿編',()=>{
  const l=combatLab();
  assert.equal(deployLab(l,'mix',0),false);selectLabBuild(l,'abyss');
  for(const n of [0,122,1000,18000,30900]) {
    assert.ok(deployLab(l,'mix',n));assert.equal(soulLoad(l.state.hero.legion,true),n);
  }
  const p=l.state.hero,a=p.legion;
  assert.equal(soulCount(a),30248);assert.equal(a.rows.length,14);
  assert.deepEqual(a.rows.filter(r=>r.d.grade===3 && r.out).map(r=>r.d.tier),[0,1,2,3,4,5,6,7,8,9]);
  for(const [kind,n] of [['mix',30901],['lynx',1.1],['lynx',NaN],['clock',2],['unlisted',1],['toad',-2]]) {
    assert.equal(deployLab(l,kind,n),false);assert.equal(p.legion,a);
  }
  assert.ok(deployLab(l,'zero',1));assert.equal(soulLoad(p.legion),110);
  beginLabRun(l);assert.equal(deployLab(l,'mix',0),false);
});
test('星門不二次壓低本體、軍團、持續傷害或終焉結算，溢傷不計入成績',()=>{
  for(const deep of [false,true]) {
    const d={deep,ticks:1,breach:0,sources:{hero:0,spirit:0,status:0,finish:0}};
    const m={hp:1000000,max:1000000};
    for(const source of ['hero','spirit','status','finish']) {
      const loss=starDamage(d,m,240000,source);
      assert.equal(loss,240000);m.hp-=loss;
    }
    assert.equal(starDamage(d,m,1e10,'spirit'),40000);
    assert.deepEqual(d.sources,{hero:240000,spirit:280000,status:240000,finish:240000});
    m.hp=0;assert.equal(starDamage(d,m,1e10,'finish'),0);
  }
});
test('破綻只在深層成功閃避後生效，四秒後回復原傷害',()=>{
  const m={max:1000000,hp:1000000};
  const c={deep:true,ticks:2,dodges:1,breach:0,sources:{hero:0}};
  starOpening(c,0,silent);assert.equal(c.breach,242);
  assert.equal(starDamage(c,m,100),165);c.ticks=242;
  assert.equal(starDamage(c,m,100),100);
  const d={...c,deep:false};starOpening(d,0,assert.fail);
  assert.equal(starDamage(d,m,1e10),m.hp);
});
test('九階滿編沿用原本的爆發傷害，能在首個機關前擊倒首領。普通與深層試打分列',()=>{
  const l=combatLab();selectLabBuild(l,'abyss');deployLab(l,'mix',30900);
  for(const deep of [false,true]) {
    l.deep=deep;
    const m=beginRaid(l.state,{tier:9,deep}),b=m.battle;
    beginLabRun(l);
    for(let i=0;i<60 && !b.duel.result;i++) {
      advanceRaid(m,{},silent,fixed);recordLabFrame(l,b);
    }
    assert.equal(b.duel.result,'won');assert.equal(b.duel.ticks,17);
    assert.equal(b.duel.hits+b.duel.dodges,0);
    const sources=b.duel.sources;
    assert.ok(sources.spirit>0);
    assert.ok(Math.abs(Object.values(sources).reduce((a,b)=>a+b)-l.run.damage)<.01);
    finishLabRun(l,'won');
  }
  const rows=l.scores.get(0);
  assert.equal(rows.length,2);assert.notEqual(rows[0].deep,rows[1].deep);assert.equal(rows[0].seconds,rows[1].seconds);
  const panel=labPanel(l,false)[1];assert.match(panel,/召喚物／軍團/);assert.match(panel,/深層/);
});
function victory(s,ops,write) {
  const m=beginRaid(s,{tier:0,...ops},write),b=m.battle;
  b.floor.enemies[0].hp=.001;b.hero.x=clockCenter-24;
  for(let i=0;i<100 && !b.duel.result;i++) advanceRaid(m,{attack:true,attackStart:!i},silent,fixed);
  assert.equal(b.duel.result,'won');return m;
}
test('正式首勝、星印、待撿掉落原子寫入，寫入失敗可重試，體驗卡只有經驗',()=>{
  const s=raidTrial(0,'fang','blade',true),store=trialStore(),db=storage(()=>store,assert.fail);
  s.hero.raidCards=1;
  const card=victory(s,{deep:true,useCard:true},db.write);
  assert.ok(recordRaidVictory(s,card,db.write));assert.equal(s.home.outpost,undefined);
  assert.ok(card.battle.duel.xp);assert.equal(s.hero.raidCards,0);assert.ok(!s.hero.raidDrop);
  for(const deep of [false,true,true]) {
    const m=victory(s,{deep},db.write),before=structuredClone(s);
    assert.equal(recordRaidVictory(s,m,()=>false),false);assert.deepEqual(s,before);
    assert.ok(recordRaidVictory(s,m,db.write));
    assert.deepEqual(db.read().home.outpost.stars,deep?[0]:[]);
    assert.deepEqual(s.home.outpost.species,['raid-clock']);
    assert.equal(recordRaidVictory(s,m,assert.fail),false);
    m.battle.hero.x=s.hero.raidDrop.x;
    for(let i=0;i<85 && m.battle.duel.result==='loot';i++) advanceRaid(m,{pickup:true},silent,fixed);
    assert.ok(settleRaid(s,m,db.write));
  }
});
