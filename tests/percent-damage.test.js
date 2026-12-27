import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP } from '../src/data.js';
import { step } from '../src/game.js';
import { metroTrial } from '../src/metro-trial.js';
import { spiritTurn, pulsePack } from '../src/spirit-ai.js';
import { packEncounter } from '../src/summons.js';
import { raidDamage } from '../src/raid.js';
import { raidPower } from '../src/raid-gear.js';
import { realmDamage } from '../src/promotion-combat.js';
import { assassinContext } from '../src/assassin-combat.js';
import { godSwitch } from '../src/divine-state.js';
import { godContext } from '../src/divine-combat.js';
import { martialAttack } from '../src/combat-attributes.js';
import { errandStories } from '../src/errand-data.js';
import { floorCourses } from '../src/course-data.js';
import { noteAction } from '../src/quest-notes.js';

const quiet=()=>{},fixed=()=>.99;
function trial(job) {
  const s=metroTrial(new URLSearchParams({job,mode:'boss'})),p=s.hero,z=s.floor.rooms[0],m=z.enemies[0];
  z.active=true;
  return {s,p,z,m};
}
// 同時開破綻、鐘甲、冰凍與護盾，檢查每段實扣與歸屬。
function room(job) {
  const {s,p,m}=trial(job),events=[];
  const d={deep:true,breach:120,ticks:4,room:{shield:true},open:2,sources:{hero:0,spirit:0,status:0,finish:0}};
  const hit=raidDamage(d,(_kind,_label,_x,_y,_cue,info)=>events.push(info));
  p.x=m.x-48;
  Object.assign(m,{ice:1,exposed:3,marked:true});
  return {s,p,m,hit,d,events};
}
function pact() {
  const scene=room('summoner'),{p,m,hit}=scene;
  Object.assign(p.pack,{rally:4,focus:3,souls:0,element:-1});
  const ctx=packEncounter(p,[m],[],[0,2000],hit);
  Object.assign(ctx,{emit:quiet,dt:STEP,random:()=>0});
  return {...scene,ctx};
}

test('亞當試演按 O，法相、易傷、四層龍印及攻擊套下的裁決只扣三千萬',()=>{
  const {s,p,m}=trial('summoner'),large=[];
  assert.equal(raidPower(p),3.48);
  let seed=12;
  const random=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
  for(let k=0;k<40;k++) step(s,{fifth:k===0},STEP,(_kind,_label,_x,_y,_cue,info)=>{
    if(info?.amount>1e6) large.push([info.source,info.amount,m.dragon,p.pack.units[10].form>0,m.exposed>0]);
  },random);
  assert.deepEqual(large,[['spirit',30000000,4,true,true]]);
  assert.ok(m.hp>260000000 && m.hp<270000000);
});

test('裁決按本次疊印後層數獨立結算，滿印仍有冰凍和額外攻擊',()=>{
  for(const [old,awake,layers] of [[2,0,3],[2,3,4],[4,3,5]]) {
    const {ctx,p,m,events,d}=pact(),u=p.pack.units[10];
    Object.assign(u,{form:8,awake});
    m.dragon=old;
    spiritTurn(ctx,u);
    assert.equal(u.cast,3);
    assert.equal(events[0].amount,7500000*layers);
    assert.equal(events[0].critical,false);
    assert.equal(m.dragon,layers===5?0:layers);
    assert.equal(events.length,layers===5?3:2);
    if(layers===5) assert.ok(m.ice>1);
    assert.ok(events[1].amount>0 && events[1].critical);
    assert.equal(d.sources.spirit,events.reduce((v,o)=>v+o.amount,0));
  }
});

test('鐘芯比例保留小數，鳳凰與鳳火來源分開，裁決致死只收魂一次',()=>{
  const {ctx,p,m,events,d}=pact();
  m.clockCore=100;m.dragon=2;
  spiritTurn(ctx,p.pack.units[10]);
  assert.equal(events[0].amount,7.5);
  events.length=0;
  const phoenix=p.pack.units[9];
  phoenix.lives=4;phoenix.second=1;
  spiritTurn(ctx,phoenix);
  assert.equal(events[0].amount,1);
  events.length=0;
  pulsePack(p,[m],ctx.hit,quiet);
  assert.ok(events.some(o=>o.source==='status' && o.amount===2));
  const end=pact();
  end.m.hp=13;end.m.dragon=4;
  spiritTurn(end.ctx,end.p.pack.units[10]);
  assert.equal(end.events.length,1);
  assert.equal(end.d.sources.spirit,13);
  assert.equal(end.p.pack.souls,5*(1+end.p.pack.sp.harvest));
  assert.ok(d.sources.status>2);
});

test('比例段仍受鏡像、結界與護盾保護，不進神域遞減餘數池',()=>{
  const {p,m,hit,d}=pact();
  d.room.mirrors=1;
  hit(m,25,null,'spirit',false,'percent');
  assert.equal(m.hp,m.max);
  const a=p.pack;
  for(const u of a.units) u.out=false;
  a.shield=2;a.buff.defense=4;p.career.ward=1;p.remainder=.7;
  const receive=realmDamage({id:1,weakness:2},{tier:9},quiet),before=p.hp;
  receive(p,7.5,null,'spirit',false,'percent');
  assert.equal(p.hp,before);
  p.career.ward=0;
  receive(p,7.5,null,'spirit',false,'percent');
  assert.equal(p.hp,before-5.5);
  assert.equal(p.remainder,.7);
});

test('刺客收割與撕裂的比例段不受破綻影響，撕裂沿用出手前已損生命與首領上限',()=>{
  for(const [key,hp,loss] of [['reap',60000000,15000000],['lastBreath',60000000,9000000],['lastBreath',290000000,1500000]]) {
    const {s,m,events,hit}=room('assassin');
    m.hp=hp;
    const ctx=assassinContext(s,{},STEP,quiet,fixed,hit);
    assert.equal(ctx.castShadow(key),'');
    ctx.release();
    assert.equal(events.at(-1).amount,loss);
    assert.equal(events.at(-1).critical,false);
    if(key==='lastBreath') assert.ok(events[0].amount<loss);
  }
});


test('五位神明三種境界各段傷害保底六十萬，凡人不享有保底',()=>{
  for(const id of trial('medium').p.divine.owned) for(const form of [0,1,2,3]) {
    const {s,p,m,events,hit}=room('medium');
    assert.equal(godSwitch(p,id,form,true),'');
    const ctx=godContext(s,STEP,quiet,fixed,hit);
    ctx.strike(m,.1);
    assert.ok(events.length>0);
    for(const e of events) assert.ok(form?e.amount===600000:e.amount<600000,id+' '+form+' '+e.amount);
    if(id==='yang' && form===3) {
      assert.equal(events.length,2);
      assert.ok(events.every(e=>!e.critical));
    }
  }
});

test('請神使先算一般傷害，再與保底取高，保留敵方攻擊、裝備、境界和破綻倍率',()=>{
  const {s,p,m,d,events,hit}=room('medium');
  godSwitch(p,'nezha',3,true);
  m.attack=7999;
  const ctx=godContext(s,STEP,quiet,fixed,hit);
  const power=8000*martialAttack(p)*raidPower(p)*2.6*1.25;
  const scale=800000/(power*.76*1.5*1.65);
  ctx.strike(m,scale);
  assert.ok(Math.abs(events[0].amount-800000)<.001);
  d.breach=0;
  ctx.strike(m,scale);
  assert.equal(events[1].amount,600000);
  d.room.mirrors=1;
  ctx.strike(m,scale);
  assert.equal(events.length,2);
  assert.ok(Math.abs(d.sources.hero-1400000)<.001);
});

test('降神取場上最高生命上限，單次命中的保底只套一次，尾刀只記實扣',()=>{
  const {s,p,z,m}=trial('medium'),events=[];
  z.enemies.push({...m,max:400000000,hp:400000000,x:m.x+200});
  godSwitch(p,'yang',1,true);
  step(s,{},STEP,(_kind,_label,_x,_y,_cue,info)=>{if(info?.target===m) events.push(info.amount);},fixed);
  assert.deepEqual(events,[800000]);
  const r=room('medium');
  godSwitch(r.p,'nezha',1,true);
  r.m.hp=7;
  godContext(r.s,STEP,quiet,fixed,r.hit).strike(r.m,.01);
  assert.equal(r.d.sources.hero,7);
});

test('第二層任務、課程與技能回顧都有比例段或降神保底說明',()=>{
  const text=floorCourses.find(c=>c.n===2).steps.map(t=>t.text).join('');
  for(const [job,term] of [['summoner','天地裁決每層龍印扣 2.5%'],['assassin','靈魂撕裂的比例扣血不吃倍率'],['medium','保底不吃倍率']]) {
    assert.ok(errandStories[2].ask.includes(term));
    assert.ok(text.includes(term));
    assert.ok(noteAction(trial(job).s,{id:'keys'}).line.includes(term));
  }
});
