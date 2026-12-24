import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, STEP } from '../src/data.js';
import { raidTrial } from '../src/promotion-trial.js';
import { beginRaid, advanceRaid, recordRaidVictory, settleRaid } from '../src/raid.js';
import { raidRooms, roomForHero } from '../src/raid-rooms.js';
import { roomInput, roomContact, roomPower, windRoom, inspectMask, stepRoom, ghostAreas, valveAt, fieldAt, keysAt, doorAt } from '../src/raid-rules.js';
import { raidPanel, raidReadout } from '../src/raid-ui.js';
import { clockCenter, clockBounds } from '../src/raid-data.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { trialStore } from '../src/contract-trial.js';
import { storage } from '../src/save.js';

function chamber(tier,key,phase=1) {
  const match=beginRaid(raidTrial(tier)),{duel:d,hero:p,floor}=match.battle;
  const m=floor.enemies[0],r=d.room,events=[],damage=[];
  const emit=(...e)=>events.push(e);
  function start(move,stage=1) {
    d.phase=stage;d.pattern=raidRooms[tier].patterns[stage-1].indexOf(move);
    assert.ok(d.pattern>=0);
    m.hp=m.max*[0,1,.6,.25][stage];r.chain=0;
    windRoom(d,m,p,emit);
  }
  function ticks(n=1) {
    for(let i=0;i<n;i++) stepRoom(d,m,p,emit,v=>damage.push(v));
  }
  function resolve() {d.wind=STEP;ticks();}
  if(key) start(key,phase);
  return {match,d,p,m,r,start,ticks,resolve,events,damage,emit};
}

test('星門按階級選取十個獨立房間，入場、戰鬥、結果與前十層教學一致',()=>{
  const notes=floorCourses[9].steps.find(o=>o.id==='guild');
  assert.match(errandStories[9].end,/星門/);assert.match(errandStories[10].end,/升階/);
  for(const k of ['id','place','name']) assert.equal(new Set(raidRooms.map(o=>o[k])).size,10);
  const names=new Set();
  raidRooms.forEach((room,tier)=>{
    const s=raidTrial(tier),b=beginRaid(s).battle;
    assert.equal(roomForHero(s.hero),room);
    assert.equal(b.floor.enemies.length,1);assert.equal(b.floor.enemies[0].kind,room.id);
    assert.equal(b.duel.tier,tier);assert.equal(!!b.duel.room,!!tier);
    const [header,html]=raidPanel(s,'raid',null,false);
    assert.ok(header.includes(room.place) && html.includes(room.name) && html.includes(room.guide));
    assert.ok(raidPanel(s,'raidResult',{tier,ticks:1,dodges:0,hits:0},false)[0].includes(room.name));
    assert.ok(notes.text.includes(room.name));
    assert.equal(room.phases.length,3);assert.equal(room.patterns.length,3);
    assert.deepEqual(new Set(room.patterns.flat()),new Set(Object.keys(room.moves)));
    assert.ok(Object.keys(room.moves).length>=4);
    for(const move of Object.values(room.moves)) {
      assert.ok(html.includes(move.name));assert.ok(!names.has(move.name));names.add(move.name);
    }
  });
});

test('九個新房間全部階段都保留起手的命中區，生命越線後從下一招換階段',()=>{
  for(let tier=1;tier<=9;tier++) {
    const info=raidRooms[tier];
    for(let phase=1;phase<=3;phase++) for(const key of info.patterns[phase-1]) {
      const {d,p,m,ticks,resolve}=chamber(tier,key,phase);
      const a=d.mark,locked=structuredClone(a.zones);
      assert.ok(raidReadout(d,p).cast.includes(info.moves[key].name));
      assert.ok(d.wind>0);
      for(const [l,h] of a.zones) assert.ok(l<h && l>=clockBounds[0] && h<=clockBounds[1]);
      p.x=clockBounds[1]-20;m.hp=m.max*.15;
      ticks();assert.deepEqual(a.zones,locked);assert.equal(d.phase,phase);
      resolve();assert.ok(d.rest>0);assert.equal(d.phase,phase);
      if(phase<3) {
        windRoom(d,m,p);assert.equal(d.phase,3);
        assert.equal(d.mark.key,info.patterns[2][0]);
      }
    }
  }
});

test('吞軌巨獸撞上車擋才碎甲，跳躍可跨過衝撞，未引導的暴走會再衝',()=>{
  const {p,d,m,r,ticks,resolve,damage}=chamber(1,'horn');
  const before=roomPower(d);
  p.x=d.mark.pad;ticks();assert.ok(d.mark.armed && roomContact(d,p));
  p.y=BASE-32;resolve();assert.equal(r.plates,2);
  assert.ok(d.open && roomPower(d)>before);assert.deepEqual(damage,[]);
  ticks(22);assert.equal(m.x,d.mark.pad);
  ticks(190);assert.equal(m.x,clockCenter);
  const late=chamber(1,'express',3);
  late.resolve();assert.equal(late.r.chain,2);assert.deepEqual(late.damage,[8]);
});

test('深海女皇的水位和缺氧傷害獨立運作，補氧後安全區維持到海洋吞噬結束',()=>{
  const {r,p,d,ticks,resolve,damage}=chamber(2,'flood',3);
  r.air=.01;ticks();assert.deepEqual(damage,[4]);assert.equal(r.water,BASE);
  const x=r.bubble;p.x=x;ticks();assert.equal(r.air,100);assert.ok(d.open);
  ticks(5);assert.equal(r.bubble,x);assert.ok(!roomContact(d,p));
  resolve();assert.notEqual(r.bubble,x);assert.equal(damage.length,1);
  const bind=chamber(2,'bind');bind.resolve();
  assert.equal(roomInput(bind.d,bind.p,{axis:1}).axis,0);
});

test('千面花魁換位後由本人辨認，誤擊幻象三次反轉方向，辨認前召喚物無法破局',()=>{
  const {p,d,m,r,emit,match,ticks}=chamber(3,'swap',2);
  const prev=m.x;p.x=m.x;
  const strike=()=>inspectMask(d,m,p,{attack:true},emit);
  strike();assert.ok(r.mirrors);assert.equal(roomPower(d),0);
  const hp=m.hp;
  for(let i=0;i<119;i++) advanceRaid(match,{},emit,()=>.5);
  assert.equal(m.hp,hp);assert.notEqual(m.x,prev);assert.ok(d.mark.swapped);
  p.x=prev;
  for(let i=0;i<3;i++) {strike();strike();ticks(28);}
  assert.equal(roomInput(d,p,{axis:1}).axis,-1);
  p.x=m.x;strike();assert.ok(d.mark.done && d.open && !r.mirrors);
  assert.equal(roomPower(d),1);assert.ok(!roomContact(d,p));
});

test('熔核暴君不會在出生點自動降溫，過熱會灼傷，開閥可中斷過載並碎甲',()=>{
  const {d,r,p,ticks,resolve,damage}=chamber(4,'overload');
  ticks(30);assert.ok(r.heat>38);
  r.heat=100;ticks(5);assert.deepEqual(damage,[4]);
  p.x=valveAt[0];ticks(21);assert.ok(d.open && r.heat<10 && d.mark.done);
  resolve();assert.equal(damage.length,1);
  const burn=chamber(4,'punch');burn.resolve();assert.ok(burn.r.pool);
  burn.ticks();assert.deepEqual(burn.damage,[7,4]);
});

test('極寒獵王判斷移動和六個操作鍵，放開後即使契約獸在攻擊也能躲過無聲狩獵',()=>{
  const {p,d,r,resolve,damage}=chamber(5,'hush');
  for(const key of ['axis','jump','attack','skill','second','third','fourth','fifth']) {
    r.noise=0;roomInput(d,p,{[key]:1});assert.ok(roomContact(d,p));
  }
  assert.ok(r.hidden && p.pack.active);
  for(let i=0;i<65;i++) roomInput(d,p,{});
  resolve();assert.ok(!r.hidden && d.open);assert.deepEqual(damage,[]);
});

test('雷霆聖龍同極排斥、異極吸引，碰龍瓦解護盾，下一面盾更換電極',()=>{
  const {p,r,d,ticks,resolve}=chamber(6,'verdict');
  const x=p.x;ticks();assert.ok(p.x<x && roomContact(d,p));
  p.x=fieldAt[0];ticks();assert.ok(p.x>fieldAt[0] && r.pole<0);
  p.x=clockCenter;ticks();assert.ok(!r.shield && d.open && !roomContact(d,p));
  resolve();assert.equal(d.hits,0);
  r.swap=0;d.open=0;ticks();assert.equal(r.shield,-1);
  p.x=fieldAt[0];r.swap=STEP;ticks();assert.equal(r.shield,1);
  const countdown=chamber(6,'verdict',3);
  countdown.r.swap=STEP;countdown.ticks(20);assert.equal(countdown.r.shield,1);
});

test('亡魂指揮家要在三個拍點落地踩對琴鍵，漏拍只計該次且無法中斷',()=>{
  for(const miss of [false,true]) {
    const {r,d,p,events,damage,resolve}=chamber(7,'score');
    for(let i=0;i<3;i++) {
      assert.equal(d.mark.beat,i);p.x=keysAt[r.notes[i]];
      p.grounded=!miss || i!==1;
      resolve();
    }
    assert.equal(r.score,miss?2:3);assert.equal(!!d.open,!miss);
    assert.equal(events.filter(([key])=>key.endsWith('Key')).length,r.score);
    assert.equal(damage.length,Number(miss));
  }
});

test('禁忌記錄者保留短按攻擊、倒放兩段腳步與刀刃範圍，同次回放只命中一次',()=>{
  const {r,d,p,ticks,resolve,damage,start}=chamber(8);
  for(let i=1;i<=247;i++) {
    d.ticks=i;p.x=570+i;
    roomInput(d,p,{skill:i===2});
  }
  assert.equal(r.log.length,42);assert.equal(r.log[1].attack,true);
  start('reverse',3);const tracks=d.mark.tracks;
  assert.equal(tracks.length,2);assert.equal(tracks[0][0].x,817);
  const edge=ghostAreas(tracks,19)[1];
  assert.equal(edge.zone[1]-edge.zone[0],120);
  resolve();ticks(126);assert.deepEqual(damage,[8]);assert.equal(r.play,null);
  start('replay');p.x=985;resolve();ticks(126);assert.ok(d.open);
});

test('零號司梯者的門須主動走入，兩組各可封印一條，末段其餘規則同時生效',()=>{
  const {d,r,p,ticks,start,resolve}=chamber(9);
  p.x=doorAt[0];start('seal',2);ticks(4);assert.deepEqual(r.sealed,[]);
  p.x=clockCenter;ticks();p.x=doorAt[1];ticks();resolve();
  assert.deepEqual(r.sealed,[1]);assert.ok(d.mark.done);
  p.x=clockCenter;start('seal',2);p.x=doorAt[0];ticks();resolve();
  assert.deepEqual(r.sealed,[1,2]);
  start('tear',3);assert.deepEqual(r.laws,[0,3]);assert.equal(r.world,1);
  r.cycle=6.7;ticks();assert.ok(!p.grounded && p.y<BASE);
  assert.ok(!roomInput(d,p,{jump:true}).jump);
  const all=chamber(9,'tear',3);
  assert.equal(all.r.laws.length,4);
  all.p.x=clockBounds[0]+22;all.ticks(60);
  assert.ok(all.r.limit<274 && all.damage.includes(5));
  assert.ok(all.d.duration<d.duration);
});

test('移動首領倒下後保留原落點，讀檔不再受機關傷害，不可重複領取',()=>{
  const s=raidTrial(1),db=trialStore(),save=storage(()=>db,assert.fail);
  const match=beginRaid(s),{hero:p,floor}=match.battle;
  floor.enemies[0].x=555;floor.enemies[0].hp=.01;p.x=531;
  assert.equal(advanceRaid(match,{attack:true},()=>{},()=>.5),'won');
  assert.ok(recordRaidVictory(s,match,save.write,()=>.2));
  const {id,x}=s.hero.raidDrop;
  assert.equal(x,597);
  const restored=storage(()=>db,assert.fail).read(),retry=beginRaid(restored);
  const b=retry.battle;
  assert.equal(b.duel.result,'loot');assert.equal(b.floor.loot[0].x,x);
  assert.equal(b.floor.enemies[0].hp,0);
  for(let i=0;i<160;i++) advanceRaid(retry,{});
  assert.equal(b.hero.hp,b.hero.max);assert.equal(b.duel.hits,0);
  b.hero.x=x;assert.equal(advanceRaid(retry,{pickup:true}),'picked');
  assert.equal(settleRaid(restored,retry,save.write).item.id,id);
  assert.equal(settleRaid(restored,retry,assert.fail),null);
});
