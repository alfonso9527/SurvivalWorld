import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP, BASE, GATE, monster } from '../src/data.js';
import { fighterStep } from '../src/game.js';
import { reaperTrial } from '../src/reaper-trial.js';
import { soulSpec } from '../src/soul-index.js';
import { legionOrder, keepSoul, commandSouls, soulCount } from '../src/legion.js';
import { readReaper } from '../src/legion-battle.js';
import { graveHall } from '../src/reaper-ui.js';
import { legionPose } from '../assets/reaper-art.js';
import { raidTrial } from '../src/promotion-trial.js';
import { beginRaid, advanceRaid } from '../src/raid.js';

const quiet=()=>{},poor=()=>.999;
const foe=x=>({...monster(x),max:1e7,hp:1e7});
function run(s,n,emit=quiet) {
  for(let j=0;j<n;j++) fighterStep(s,{},STEP,emit,poor);
}
function setup(...kinds) {
  const s=reaperTrial(0);
  s.hero.legion.souls=[];s.floor.enemies=[];
  for(const kind of kinds) assert.ok(keepSoul(s.hero,soulSpec({kind},0),1,true));
  return s;
}
test('零階呼喊後可直接出征，空手待機就會追敵施放生前招式，撤回停止攻擊',()=>{
  const s=reaperTrial(0),p=s.hero,a=p.legion,o=s.floor.enemies[0];
  assert.match(commandSouls(s,a.souls[0].id,false,()=>0),/臣服 1/);
  assert.match(graveHall(s),/待命亡靈出征/);
  run(s,90);
  assert.equal(o.hp,o.max);
  legionOrder(p,'send');
  run(s,140);
  const m=readReaper(p),u=m.units.get(a.rows[0].id);
  assert.ok(u.x>p.x+50 && o.hp<o.max);
  assert.equal(u.name,'衝鋒');assert.equal(p.swing,0);
  assert.ok(!graveHall(s).includes('待命亡靈出征'));
  const hp=o.hp;
  legionOrder(p,'back');run(s,80);
  assert.equal(o.hp,hp);assert.equal(m.units.size,0);
});
test('君王遠離、轉身、搬運時，已接敵的隊伍留在戰線，目標死亡後自行換敵',()=>{
  const s=setup('lynx'),p=s.hero;
  const first=foe(680),second=foe(762);
  s.floor.enemies=[first,second];
  run(s,155);
  const u=readReaper(p).units.values().next().value;
  assert.equal(u.foe,first);assert.ok(first.hp<first.max);
  p.x=225;p.dir=-1;p.carry={type:'box',x:225,id:'箱'};
  first.x=760;second.x=814;
  const hp=first.hp;
  run(s,100);
  assert.ok(first.hp<hp && u.x>680);
  first.hp=1;run(s,110);
  assert.ok(second.hp<second.max);assert.equal(u.foe,second);assert.equal(p.kills,1);
  assert.equal(p.legion.souls.length,1);
  s.floor.enemies=[];run(s,65);
  assert.ok(u.x<720);assert.ok(!u.foe);
});
test('分隊攔截與集火優先順序，過期的場景個體不再被攻擊',()=>{
  const s=setup('lynx','bat'),p=s.hero;
  const a=foe(525),b=foe(575);
  s.floor.enemies=[a,b];
  run(s,110);
  const m=readReaper(p),units=[...m.units.values()];
  assert.equal(new Set(units.map(u=>u.foe)).size,2);
  assert.ok(a.hp<a.max && b.hp<b.max);
  m.focus=b;run(s,56);
  assert.ok(units.every(u=>u.foe===b));
  const hp=b.hp;s.floor.enemies=[a];run(s,60);
  assert.equal(b.hp,hp);assert.ok(units.every(u=>u.foe===a));
});
test('普通與首領亡靈自動追擊，位置與攻擊起點獨立於君王，出手後持續輪替技能',()=>{
  const s=setup('king'),p=s.hero,o=foe(722);
  assert.ok(keepSoul(p,soulSpec({},0,true),1,true));
  s.floor.enemies=[o];run(s,155);
  const m=readReaper(p),units=[...m.units.values()];
  assert.equal(units.length,2);
  for(const u of units) {
    assert.ok(u.turn>=2);assert.ok(u.x>p.x+60);
    const at=legionPose(u,u.last+.4);
    assert.equal(at.x,u.x);assert.equal(at.y,u.y);
    assert.equal(legionPose(u,u.cast+.1).hit,true);
  }
  const x=units[0].x;
  p.dir=-1;p.x-=90;
  assert.equal(legionPose(units[0],units[0].last+.4).x,x);
  run(s,60);assert.ok(o.hp<o.max);
});
test('路障先擋住敵人，每隊每擊拆一點。破障才追擊，關閉的電梯門不能穿越',()=>{
  const s=setup('lynx'),p=s.hero,b={x:505,w:30,h:95,hp:2};
  const o=foe(580);
  s.floor.blocks=[b];s.floor.enemies=[o];
  const damage=[];
  run(s,23,(k,msg,x,y,cue,hit)=>{if(hit) damage.push(hit);});
  assert.equal(o.hp,o.max);assert.equal(b.hp,1);
  assert.equal(damage[0].source,'spirit');assert.equal(damage[0].amount,1);
  run(s,120);assert.equal(b.hp,0);assert.ok(o.hp<o.max);assert.equal(p.kills,0);
  const hp=o.hp;
  p.x=GATE-60;s.floor.open=false;s.floor.aperture=0;s.elevator.door=100;
  run(s,150);assert.equal(o.hp,hp);
  assert.ok([...readReaper(p).units.values()].every(u=>u.x<GATE && !u.foe));
});
test('同一側先打敵人，練習怪、陣亡與待命隊伍不參戰',()=>{
  const s=setup('lynx','bat'),p=s.hero;
  const wall={x:596,w:30,h:95,hp:3},o=foe(485),dummy={...foe(431),practice:true};
  s.floor.blocks=[wall];s.floor.enemies=[dummy,o];
  const a=p.legion;
  a.rows[0].hp=0;a.rows[0].out=false;
  run(s,75);
  assert.equal(dummy.hp,dummy.max);assert.ok(o.hp<o.max);
  assert.equal(wall.hp,3);assert.equal(soulCount(a),1);
  assert.equal(readReaper(p).units.size,1);
});
test('零到九階正式副本戰鬥流程中，君王不按技能也有軍團傷害',()=>{
  for(let tier=0;tier<=9;tier++) {
    const s=raidTrial(6,'fang','reaper',true),match=beginRaid(s,{tier});
    const b=match.battle,p=b.hero,o=b.floor.enemies[0],before=o.hp;
    assert.equal(b.duel.tier,tier);
    for(let j=0;j<180 && !b.duel.result;j++) advanceRaid(match,{},quiet,poor);
    assert.ok(o.hp<before);assert.equal(p.swing,0);
    assert.ok([...readReaper(p).units.values()].some(u=>u.turn>0 && u.foe===o));
    if(!tier) assert.equal(p.y,BASE);
  }
});
