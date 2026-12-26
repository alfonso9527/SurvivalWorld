import { reaperArts } from '../src/reaper-data.js';
import { assassinArts } from '../src/assassin-data.js';
import { bowArts } from '../src/bow-data.js';
import { SUMMONER } from '../src/summon-data.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { step, start } from '../src/game.js';
import { BASE, STEP, monster } from '../src/data.js';
import { newArrival } from '../src/routes.js';
import { fixtureJob, jobScreen } from './role-fixture.js';
import { readyTrial, trialStore, contractTrial } from '../src/contract-trial.js';
import { equipArt, remaining } from '../src/careers.js';
import { jobCombat, newJobArts } from '../src/job-combat.js';
import { artInputs, primarySlot } from '../src/skill-bar.js';
import { storage } from '../src/save.js';
import { barrierTargets } from '../src/barriers.js';

const roll=()=>.31;
const pillar=(x,hp=4)=>({x,h:150,w:32,hp,max:hp});
function field(s,blocks=[pillar(680)]) {
  Object.assign(s.hero,{x:600,dir:1});
  Object.assign(s.floor,{blocks,loot:[],enemies:[],ledges:[],objects:[]});
  return s;
}
function role(job,blocks) {
  const s=jobScreen(start(roll));
  assert.ok(fixtureJob(s,job));
  for(const command of ['route-2','start']) assert.ok(newArrival(s,command,roll));
  return field(s,blocks);
}
function tick(s,input={},count=1) {
  const events=[];
  for(let i=0;i<count;i++) step(s,i?{}:input,STEP,(...args)=>events.push(args),roll);
  return events;
}

test('傷害技能共用營造拆障加成，柱後敵人不受波及，治療與防護不拆柱',()=>{
  for(const [job,kit] of [...jobCombat.entries()].filter(([i])=>i!==SUMMONER)) for(const [n,key] of kit.arts.entries()) {
    const b=pillar(650),s=role(job,[b]),m=monster(710);
    s.floor.enemies=[m];s.hero.hp=10;
    if(s.hero.swordplay) s.hero.swordplay.focus=10;
    tick(s,{[artInputs[n]]:true});
    const hits=reaperArts[key]?.range || assassinArts[key]?.attack || bowArts[key]?.hit || newJobArts[key]?.hit || ['wave','frost'].includes(key);
    assert.equal(b.hp,hits?2:4,key);
    assert.equal(m.hp,m.max,key);
    if(hits) assert.equal(s.hero.hp,10,key);
  }
});

test('J 換技能後按一次只打一次，方向與柱面射程生效，穿甲砲不穿柱',()=>{
  const a=pillar(600+290+16),b=pillar(968),c=pillar(530),s=role(4,[b,c,a]);
  assert.ok(equipArt(s.hero,primarySlot,'railgun'));
  tick(s,{attack:true,attackStart:true});
  assert.deepEqual([a.hp,b.hp,c.hp],[2,4,4]);
  tick(s,{attack:true,attackStart:true});
  assert.equal(a.hp,2);
  s.hero.x--;s.hero.career.timers.railgun=0;
  tick(s,{attack:true,attackStart:true});
  assert.equal(a.hp,2);
});

test('範圍招式兩側各打第一根，頂部、門後與超出距離的柱子不算目標',()=>{
  const blocks=[500,550,650,700].map(x=>pillar(x)),s=role(0,blocks);
  tick(s,{third:true});
  assert.deepEqual(blocks.map(b=>b.hp),[4,2,2,4]);
  assert.deepEqual(barrierTargets({...s.hero,y:BASE-150},blocks,200,true),[]);
  assert.deepEqual(barrierTargets(s.hero,[...blocks,{x:618,w:6,door:true}],200),[]);
});

test('關門時射擊、攻擊技能和召喚物都不能碰到門後的柱子',()=>{
  for(const s of [role(4),field(readyTrial(7))]) {
    s.hero.x=162;s.floor.blocks=[pillar(264)];
    tick(s,{attack:true,third:true},100);
    assert.equal(s.floor.blocks[0].hp,4);
    if(s.hero.pack) assert.equal(s.hero.pack.souls,100);
  }
});

test('十階夥伴能主動接近拆柱，使用普攻節奏，沒有擊殺、靈魂或技能冷卻',()=>{
  for(let tier=0;tier<10;tier++) {
    const b=pillar(770),s=field(readyTrial(tier),[b]),p=s.hero;
    p.pack.souls=0;
    const events=tick(s,{},120);
    assert.ok(b.hp<4,'轉數 '+tier);
    assert.equal(p.kills,0);assert.equal(p.pack.souls,0);
    const hit=events.find(e=>e[0]==='hit' && e[4]?.unit);
    assert.equal(hit[2],754);assert.equal(hit[4].special,false);
    assert.equal(hit[4].unit.skill,0);
  }
});

test('優先打柱前怪物，沒有對手再拆柱，同一根密室柱只結算一次',()=>{
  const b={...pillar(690,1),secret:true},s=field(readyTrial(0),[b]),p=s.hero;
  const m={...monster(644),hp:500,max:500};s.floor.enemies=[m];
  tick(s,{},30);assert.ok(m.hp<500);assert.equal(b.hp,1);
  s.floor.enemies=[];p.career.branch=2;
  const events=tick(s,{},150);
  assert.equal(b.hp,0);assert.equal(s.floor.mission.counts[2],1);
  assert.equal(s.floor.loot.filter(x=>x.type==='gear').length,1);
  assert.equal(events.filter(e=>e[0]==='break'&&e[1].includes('密室')).length,1);
});

test('靈魂爆發能單獨打柱，成功才消耗魂力；同一發不傷柱後怪物',()=>{
  const s=field(readyTrial(7)),a=s.hero.pack;
  const u=a.units[8];u.attack=3;
  const b=s.floor.blocks[0];b.x=900;
  tick(s,{third:true});assert.equal(a.souls,100);assert.equal(remaining(s.hero,'soulBurst'),0);
  assert.ok(u.out && u.hp);
  b.x=680;s.floor.enemies=[monster(738)];
  tick(s,{third:true});
  assert.equal(a.souls,a.sp.recycle);assert.equal(b.hp,3);
  assert.equal(u.hp,0);assert.ok(!u.out);
  assert.equal(s.floor.enemies[0].hp,s.floor.enemies[0].max);
});

test('萬靈共振判定夥伴的範圍，萬靈歸一每柱只結算一次',()=>{
  for(const key of ['resonate','unite']) {
    const b=pillar(800),s=field(readyTrial(9),[b]),p=s.hero,u=p.pack.units[10];
    assert.ok(equipArt(p,primarySlot,key));u.attack=3;
    if(key==='resonate') {
      tick(s,{attack:true,attackStart:true});
      assert.equal(b.hp,4);assert.equal(remaining(p,key),0);
      u.dx=100;
    }
    tick(s,{attack:true,attackStart:true});assert.equal(b.hp,3);
  }
});

test('印記引爆只傷及印記附近的柱子，無印記時不消耗',()=>{
  const b=pillar(710),s=field(contractTrial(2),[b]),p=s.hero;
  assert.ok(equipArt(p,primarySlot,'explode'));
  tick(s,{attack:true,attackStart:true});assert.equal(b.hp,4);
  s.floor.enemies=[{...monster(666),seal:1}];
  tick(s,{attack:true,attackStart:true});assert.equal(b.hp,3);
});

test('柱子剩餘耐久可隨召喚師讀檔，讀取當下不重複扣血',()=>{
  const s=field(readyTrial(0)),db=trialStore();
  tick(s,{},27);
  const hp=s.floor.blocks[0].hp;
  assert.ok(hp>0 && hp<4);
  assert.ok(storage(()=>db,assert.fail).write(s));
  const restored=storage(()=>db,assert.fail).read();
  assert.equal(restored.floor.blocks[0].hp,hp);
  tick(restored);
  assert.equal(restored.floor.blocks[0].hp,hp);
});

test('靈魂彈和雙犬同時出手，拆柱任務與掉落只計一次',()=>{
  const b=pillar(667,3),s=field(readyTrial(0),[b]);
  s.hero.career.branch=2;
  for(const u of s.hero.pack.units) {u.dx=32;u.attack=0;}
  const events=tick(s,{attack:true,attackStart:true});
  assert.equal(b.hp,0);
  assert.equal(events.filter(e=>e[0]==='hit').length,2);
  assert.equal(events.filter(e=>e[0]==='hit'&&e[4]?.unit).length,1);
  assert.equal(s.floor.mission.counts[2],1);
  assert.equal(s.floor.loot.filter(x=>x.type==='gear').length,1);
});
