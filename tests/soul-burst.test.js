import test from 'node:test';
import assert from 'node:assert/strict';
import { contractTrial, trialStore } from '../src/contract-trial.js';
import { activeUnits, spiritStats, summonAction, soulBurstStats } from '../src/contract.js';
import { beginArt, equipArt, remaining, advanceArts, removeArt } from '../src/careers.js';
import { contractPage } from '../src/contract-ui.js';
import { storage } from '../src/save.js';
import { combatLab, selectLabBuild, labKeys } from '../src/combat-lab.js';
import { labPanel } from '../src/combat-lab-ui.js';
import { beginRaid, advanceRaid } from '../src/raid.js';
import { attackPower } from '../src/workshop.js';
import { raidPower } from '../src/raid-gear.js';

const noop=()=>{};
function group(ids=[],tier=9) {
  const s=contractTrial(tier),p=s.hero;
  for(const id of ids) summonAction(p,'on',id);
  if(tier!==7) assert.ok(equipArt(p,2,'soulBurst'));
  return s;
}
function blast(p,count=1) {
  const hits=[],events=[],foes=Array.from({length:count},(_,i)=>({hp:1000000,x:p.x+20+i,y:p.y}));
  const hit=(m,n)=>{m.hp-=n;hits.push(n);};
  const result=beginArt(p,2,(...args)=>events.push(args),{foes,hit});
  return {result,hits,events};
}
test('七階爆發每點靈魂造成出戰主攻總和的十倍傷害，無額外技能等級倍率，每個目標各結算一次',()=>{
  for(const souls of [1,37,100]) for(const level of [1,2,3]) {
    const p=group([0,2,3,5],7).hero,a=p.pack;
    a.sp.soulBurst=level;a.souls=souls;
    summonAction(p,'off',3);
    const attack=spiritStats(p,a.units[0]).physical+spiritStats(p,a.units[2]).magic+spiritStats(p,a.units[5]).physical;
    assert.equal(soulBurstStats(p).power,attack*(souls*10));
    const {hits,result}=blast(p,3);
    assert.equal(result,'soulBurst');
    assert.deepEqual(hits,Array(3).fill(attack*(souls*10)));
    assert.ok(a.units[3].hp && !a.units[3].out);
    assert.equal(activeUnits(p).length,0);
    assert.equal(remaining(p,'soulBurst'),11-level);
  }
});
test('空隊、零魂、無目標和冷卻時拒絕施放，不消耗資源、不改陣容',()=>{
  for(const reason of ['空隊','零魂','無目標','冷卻']) {
    const p=group(reason==='空隊'?[]:[2]).hero;
    if(reason==='零魂') p.pack.souls=0;
    if(reason==='冷卻') p.career.timers.soulBurst=2;
    const before=structuredClone(p);
    const {hits,result}=blast(p,reason==='無目標'?0:1);
    assert.equal(result,undefined);
    assert.equal(hits.length,0);
    assert.deepEqual(p,before);
  }
});
test('出戰化身獨立貢獻一次，待命本體、鳳凰蛋與陣亡者不參與',()=>{
  const p=group([0]).hero,a=p.pack;
  a.units[1].hp=0;a.units[9].hp=0;a.units[9].egg=6;
  assert.ok(equipArt(p,0,'avatar'));
  assert.equal(beginArt(p,0,noop,{id:2}),'avatar');
  const power=(spiritStats(p,a.units[0]).physical+spiritStats(p,a.avatar).magic)*(a.souls*10);
  assert.deepEqual(blast(p).hits,[power]);
  assert.equal(a.avatar,null);assert.equal(a.buff.avatar,undefined);
  assert.equal(a.souls,a.sp.recycle);
  assert.ok(a.units[2].hp && !a.units[2].out);
  assert.equal(a.units[9].egg,6);
});
test('附生後只取目前出戰者的同步主攻，額外獲得的靈魂留給下一發',()=>{
  const p=group([0,1,2]).hero,a=p.pack;
  assert.ok(equipArt(p,4,'possession'));
  assert.equal(beginArt(p,4,noop),'possession');
  summonAction(p,'off',0);summonAction(p,'off',1);summonAction(p,'on',4);
  a.souls=21;
  const power=attackPower(p)*2*210;
  const hits=[];
  assert.equal(beginArt(p,2,noop,{foes:[{hp:9},{hp:9}],hit:(m,n)=>{
    hits.push(n);a.souls+=3;
  }}),'soulBurst');
  assert.deepEqual(hits,[power,power]);
  assert.equal(a.souls,6+2*a.sp.recycle);
  assert.ok(!a.units[0].out && a.units[0].hp);
});
test('九階試打契約頁與實戰共用傷害，附生、鳳凰共生和套裝各算一次',()=>{
  const lab=combatLab(true);
  assert.ok(selectLabBuild(lab,'burst'));
  assert.deepEqual(labKeys(lab.state.hero).slice(1),['萬靈契約','靈魂復甦','靈魂爆發','靈界躍遷','萬靈附生']);
  const original=structuredClone(lab.state);
  for(const enhanced of [false,true]) {
    const r=beginRaid(lab.state),p=r.battle.hero;
    if(enhanced) assert.equal(beginArt(p,4,noop),'possession');
    // 將首領血量設為足夠容納整次爆發的測試值，以實際扣血驗證倍率。
    const boss=r.battle.floor.enemies[0];
    boss.hp=boss.max=1e9;
    const power=soulBurstStats(p).power;
    assert.equal(Math.round(power),enhanced?78460384:7130762);
    assert.ok(contractPage(p).includes(Math.round(power).toLocaleString('zh-TW')));
    const hits=[];
    advanceRaid(r,{third:true},(k,t,x,y,c,data)=>{if(data?.source==='hero') hits.push(data.amount);},()=>.73);
    assert.equal(hits.length,1);assert.ok(hits[0]>0);
    const expected=Math.round(power*1.3)*raidPower(p);
    assert.equal(hits[0],expected);
    assert.equal(r.battle.duel.sources.hero,expected);
    assert.ok(Math.abs(boss.max-boss.hp-expected)<1e-6);
    assert.equal(p.pack.souls,33);
    assert.equal(activeUnits(p).length,0);
    assert.deepEqual(lab.state,original);
  }
});
test('獻祭在所有目標結算後生效，不滅契約無法擋下，涅槃、復甦、存檔與附生解除各自正常',()=>{
  const s=group([0,4,8,9,10]),p=s.hero,a=p.pack,base=p.max;
  assert.ok(equipArt(p,0,'ride'));
  assert.equal(beginArt(p,0,noop),'ride');
  assert.ok(equipArt(p,4,'possession'));
  assert.equal(beginArt(p,4,noop),'possession');
  const expected=soulBurstStats(p).power*1.1;
  a.buff.immortal=3;
  const {hits,events}=blast(p,2);
  assert.deepEqual(hits,[expected,expected]);
  assert.equal(events.find(v=>v[0]==='place')[4].xs.length,5);
  assert.equal(a.souls,5);
  assert.ok(!a.riding && !a.active && a.possession);
  for(const id of [0,4,8,9,10]) assert.equal(a.units[id].hp,0);
  assert.equal(a.units[9].egg,7);
  const db=trialStore();
  assert.ok(storage(()=>db,assert.fail).write(s));
  const restored=storage(()=>db,assert.fail).read();
  assert.deepEqual(restored,s);
  const h=restored.hero;
  advanceArts(h,30);
  assert.ok(!h.pack.active && !h.pack.possession && h.max<base);
  assert.ok(equipArt(h,1,'revive'));
  assert.equal(beginArt(h,1,noop),'revive');
  assert.deepEqual(activeUnits(h).map(u=>u.id),[0,4,8,10]);
  assert.equal(h.max,base);
});
test('試打提示跟隨換鍵，卸下爆發後不誤導',()=>{
  const l=combatLab(true);selectLabBuild(l,'burst');
  assert.match(labPanel(l,false)[1],/先按 O 附生，再按 U 引爆.*按 L 復甦/);
  assert.ok(equipArt(l.state.hero,5,'soulBurst'));
  assert.match(labPanel(l,false)[1],/再按 J 引爆/);
  removeArt(l.state.hero,5);
  assert.match(labPanel(l,false)[1],/已換下靈魂爆發/);
});
