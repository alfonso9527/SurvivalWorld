import test from 'node:test';
import assert from 'node:assert/strict';
import { metroTrial, metroDemos } from '../src/metro-trial.js';
import { raidRooms } from '../src/raid-rooms.js';
import { soulSpec } from '../src/soul-index.js';
import { adamId, adamFee, adamHP } from '../src/adam-data.js';
import { commandSouls, legionOrder, soulCount, soulLoad, validLegion, pactRows } from '../src/legion.js';
import { readReaper } from '../src/legion-battle.js';
import { graveHall } from '../src/reaper-ui.js';
import { step } from '../src/game.js';
import { STEP } from '../src/data.js';

const sample=(mode,params)=>metroTrial(new URLSearchParams({mode,...params}));
const kings=a=>a.rows.filter(r=>r.d.grade===3);
const boar=a=>a.rows.find(r=>r.d.id==='boar');

test('末日都市六種試演給十王全軍出征，亞當加入後精確滿編，保留原契約數值',()=>{
  for(const mode of Object.keys(metroDemos)) {
    const p=sample(mode).hero,a=p.legion;
    assert.equal(soulLoad(a,true),30900);assert.equal(soulLoad(a),30900);
    assert.equal(soulCount(a),mode==='army'?10249:30248);
    assert.ok(validLegion(p));assert.equal(a.rows.length,14);
    assert.deepEqual(kings(a).map(r=>r.d),raidRooms.map((_,i)=>soulSpec({},i,true)));
    assert.ok(kings(a).every(r=>r.n===1 && r.out && r.hp===r.d.max));
    if(mode==='army') assert.equal(a.rows.find(r=>r.d.id===adamId).hp,adamHP);
    else assert.equal(boar(a).n,adamFee);
  }
  const small=sample('boss',{march:'small'}).hero.legion;
  assert.equal(soulLoad(small),122);assert.equal(soulCount(small),0);
  assert.equal(sample('boss',{job:'blade'}).hero.legion,undefined);
});
test('十王左右列陣，開始前不預扣血魔，實戰自動追擊取得尾刀後能呼喊',()=>{
  const s=sample('boss'),p=s.hero,a=p.legion,b=s.elevator.metropolis;
  const m=readReaper(p),units=kings(a).map(r=>m.units.get(r.id));
  assert.equal(units.filter(u=>u.x<p.x).length,5);
  assert.equal(units.filter(u=>u.x>p.x).length,5);
  assert.equal(new Set(units.map(u=>u.x)).size,10);
  assert.equal(m.t,0);assert.equal(b.hp,adamHP);assert.equal(p.hp,p.max);
  for(let i=0;i<900 && b.hp>0;i++) step(s,{},STEP,()=>{},()=>.99);
  assert.equal(b.hp,0);assert.ok(!s.dead);assert.equal(a.souls[0].d.id,adamId);
  assert.equal(soulLoad(a,true),30900);assert.ok(units.every(u=>u.turn>0));
  assert.match(commandSouls(s,0,false,()=>0),/臣服 1/);
  assert.equal(soulLoad(a),30900);assert.equal(kings(a).length,10);
});
test('失敗不失去試玩戰豬，成功只補足缺額，保留十王與已編隊的普通亡靈',()=>{
  const s=sample('call',{chance:'normal',phase:39}),p=s.hero,a=p.legion;
  const before=structuredClone(a.rows);
  for(let i=0;i<2;i++) assert.match(commandSouls(s,0,false,()=>.9),/未回應/);
  assert.deepEqual(a.rows,before);
  const id=boar(a).id;
  legionOrder(p,'team',id,500,3);
  assert.match(commandSouls(s,0),/容量不足/);assert.equal(a.souls[0].tries,2);
  legionOrder(p,'free',a.rows.find(r=>r.d.id==='lynx').id,500);
  assert.match(commandSouls(s,0,false,()=>0),/臣服 1/);
  assert.deepEqual(kings(a),kings({rows:before}));
  assert.equal(boar(a).team,3);assert.equal(boar(a).n,500);
  assert.equal(soulLoad(a),30900);assert.ok(validLegion(p));
});
test('正式規則、鎖定、指定置換均不能自動替換，試玩三次失敗後軍團完整',()=>{
  const s=sample('call',{chance:'normal',phase:39}),p=s.hero,a=p.legion,id=boar(a).id;
  const copy=structuredClone(s);
  assert.match(commandSouls(copy,0,false,()=>0),/容量不足/);
  assert.equal(copy.hero.legion.souls[0].tries,0);
  for(const cmd of ['lock','guard']) {
    legionOrder(p,cmd,id);
    assert.equal(pactRows(s,a.souls[0].d),null);
    if(cmd==='lock') legionOrder(p,'lock',id);else a.guard=0;
  }
  const initial=structuredClone(a.rows);
  for(let i=0;i<3;i++) commandSouls(s,0,false,()=>.5);
  assert.equal(a.souls.length,0);assert.deepEqual(a.rows,initial);
});
test('滿編呼喊可操作，待命的亞當排在亡靈庫首頁，按 2 後全軍重新出征',()=>{
  const s=sample('call'),p=s.hero,a=p.legion;
  assert.match(graveHall(s,'call'),/data-necro="call:\d+">臣服吧，亡靈/);
  assert.match(commandSouls(s,0),/臣服 1/);
  const page=graveHall(s,'army');
  assert.ok(page.includes('亞當') && page.indexOf('亞當')<page.indexOf('終鐘守衛'));
  assert.equal(soulLoad(a,true),10900);
  legionOrder(p,'send');
  assert.equal(soulLoad(a,true),30900);assert.equal(soulCount(a),10249);
  assert.equal(kings(a).length,10);assert.ok(validLegion(p));
});
