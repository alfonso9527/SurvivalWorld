import test from 'node:test';
import assert from 'node:assert/strict';
import { hunterTrial, resetHunterTrial } from '../src/hunter-trial.js';
import { step } from '../src/game.js';
import { STEP, floorState } from '../src/data.js';
import { beastKind, bestiary } from '../src/enemy-types.js';
import { crownAction, crownZones, crownMoves } from '../src/crown.js';
import { expeditionTick } from '../src/expedition.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';

const rng=()=>.55;
function tick(s,n=1,input={}) {
  for(let i=0;i<n;i++) step(s,input,STEP,()=>{},rng);
}
function readyBoss() {
  const s=hunterTrial('king'),m=s.floor.enemies[0],p=s.hero;
  Object.assign(s.floor,{started:true,open:true,aperture:1});
  p.x=450;m.x=550;
  return {s,m,p};
}
test('各區僅配置七種一般怪和原守衛，舊外觀對應不更改舊檔',()=>{
  for(let i=0;i<24;i++) {
    const f=floorState(2,()=>i/24);
    const all=f.enemies.concat(...f.rooms.map(r=>r.enemies));
    assert.deepEqual(new Set(all.map(beastKind)),new Set(Object.keys(bestiary)));
    assert.ok(all.every(m=>m.kind && !['brute','runner'].includes(m.kind) && !m.duel));
    assert.equal(all.filter(m=>m.kind==='king' && m.hp===24).length,1);
  }
  const old=[{kind:'runner'},{kind:'brute',big:true},{big:false}];
  const copy=structuredClone(old);
  assert.deepEqual(old.map(beastKind),['lynx','ape','lynx']);
  assert.deepEqual(copy,old);
});
test('獸群追擊由霜牙豹與緋翼蝠組成，仍只生成兩隻',()=>{
  const s=hunterTrial('bat'),f=s.floor;
  f.events=[1];f.elapsed=45;
  expeditionTick(s,STEP,()=>{},rng);
  assert.deepEqual(f.enemies.slice(1).map(m=>m.kind),['lynx','bat']);
});
for(const kind of ['bat','mole']) {
  test(bestiary[kind].name+'移動途中讀檔與閃避，落點不追著玩家跑',()=>{
    const s=hunterTrial(kind),m=s.floor.enemies[0],p=s.hero,db=trialStore();
    Object.assign(s.floor,{started:true,open:true,aperture:1});
    p.x=450;m.x=550;
    tick(s,42);
    assert.ok(m.x<550 && m.x>450);
    assert.ok(storage(()=>db,assert.fail).write(s));
    const copy=storage(()=>db,assert.fail).read();
    for(const game of [s,copy]) {
      game.hero.x=380;
      tick(game,40);
      assert.equal(game.hero.hp,game.hero.max);
      assert.equal(game.floor.enemies[0].x,450);
    }
    assert.deepEqual(copy,s);
  });
}
test('晶冠王只在練習場出現，可從開門打到勝利並重試',()=>{
  const s=hunterTrial('king'),m=s.floor.enemies[0],p=s.hero,seen=new Set();
  for(let i=0;i<1800 && !s.dead && m.hp>0;i++) {
    const dx=m.x-p.x;
    tick(s,1,{door:i===0,axis:Math.abs(dx)>40?Math.sign(dx):0,attack:true});
    if(m.wind) seen.add(m.target);
  }
  assert.deepEqual([...seen],['quake','blade','spire']);
  assert.ok(!s.dead && p.hp<p.max);
  assert.equal(p.kills,1);
  assert.equal(s.floor.enemies.length,0);
  resetHunterTrial(s,'king');
  assert.deepEqual(s,hunterTrial('king'));
});
test('半血保留原起手，冰凍期間不推進，攻擊結束後才進第二階段',()=>{
  const {s,p,m}=readyBoss();
  tick(s);
  const remaining=m.wind;
  m.hp=m.max/2;m.ice=.3;
  tick(s,12);
  assert.equal(m.wind,remaining);
  assert.equal(m.target,'quake');
  tick(s,70);
  assert.equal(p.hp,p.max-crownMoves.quake.damage);
  tick(s,65);
  assert.equal(m.phase,2);
  assert.equal(m.target,'spire');
  assert.ok(m.wind>0);
});
test('晶牢固定三處落點，柱間安全，門板隔絕傷害',()=>{
  const {p,m}=readyBoss();
  Object.assign(m,{phase:2,alert:true,hp:20});
  crownAction(m,p,STEP,[],assert.fail);
  assert.equal(m.target,'spire');
  const zones=crownZones(m);
  assert.equal(zones.length,3);
  for(const [dx,hits,wall] of [[0,1,false],[-92,1,false],[92,1,false],[46,0,false],[0,0,true]]) {
    p.x=m.aimX+dx;
    const copy={...m,wind:.01};
    let count=0;
    crownAction(copy,p,STEP,wall?[{x:500}]:[],()=>count++);
    assert.deepEqual(crownZones(copy),zones);
    assert.equal(count,hits);
  }
});
test('裂地起跳躲避，斬月鎖定方向可繞背',()=>{
  for(const blade of [false,true]) {
    const {s,p,m}=readyBoss();
    m.cycle=blade?1:0;
    tick(s);
    assert.equal(m.target,blade?'blade':'quake');
    if(blade) p.x=m.x+20;
    else {tick(s,43);tick(s,1,{jump:true});}
    tick(s,52);
    assert.equal(p.hp,p.max);
  }
});
test('首領前搖可在練習記憶體接續，異常招式不覆蓋記錄',()=>{
  const {s,m}=readyBoss(),db=trialStore(),io=storage(()=>db,()=>{});
  tick(s,20);
  assert.ok(io.write(s));
  m.target='unknown';
  assert.equal(io.write(s),false);
  const copy=storage(()=>db,assert.fail).read();
  assert.equal(copy.floor.enemies[0].target,'quake');
  tick(copy,52);
  assert.equal(copy.hero.hp,copy.hero.max-crownMoves.quake.damage);
});
