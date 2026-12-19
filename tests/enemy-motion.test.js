import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP, monster } from '../src/data.js';
import { bestiary } from '../src/enemy-types.js';
import { makeEnemyMotion } from '../src/enemy-motion.js';
import { drawGait } from '../assets/enemy-strides.js';
import { hunterTrial } from '../src/hunter-trial.js';
import { step } from '../src/game.js';

for(const [kind,type] of Object.entries(bestiary)) {
  test(type.name+'接近時播完六幀，蓄力和命中優先，繪製不改變戰鬥',()=>{
    const s=hunterTrial(kind),m=s.floor.enemies[0],plain=structuredClone(s);
    const motion=makeEnemyMotion(),seen=new Set(),dash=new Set();
    motion.sync(s);
    let wind=false,hit=false;
    for(let i=0;i<260;i++) {
      const input={door:i===12};
      for(const state of [s,plain]) step(state,input,STEP,()=>{},()=>.31);
      motion.advance(s);
      const id=motion.frame(m);
      assert.equal(motion.frame(m),id);
      if(i<12 && kind!=='bat') assert.equal(id,-1);
      if(m.wind || m.burst) {
        assert.equal(id,-1);
        if(m.wind) wind=true;
        if(m.burst) { hit=true;break; }
      }
      if(!wind && id>=0) seen.add(id);
      if(m.dash && id>=0) dash.add(id);
    }
    assert.deepEqual([...seen].sort(),[0,1,2,3,4,5]);
    assert.ok(wind && hit);
    if(kind==='boar') assert.equal(dash.size,6);
    assert.deepEqual(s,plain);
  });
}

test('逐隻按位移更新，受阻、受擊、擊退、傳送時不空踩，翻面可續走',()=>{
  const s=hunterTrial('lynx'),m=s.floor.enemies[0],still=monster(600),motion=makeEnemyMotion();
  s.floor.enemies.push(still);
  motion.sync(s);
  m.vx=-131;
  motion.advance(s);
  assert.equal(motion.frame(m),-1);
  for(let i=0;i<10;i++) {m.x-=2;motion.advance(s);}
  assert.ok(motion.frame(m)>0);
  assert.equal(motion.frame(still),-1);
  m.dir=1;m.x+=2;motion.advance(s);
  assert.ok(motion.frame(m)>0);
  m.x--;motion.advance(s);
  assert.equal(motion.frame(m),-1);
  m.hurt=.2;m.x++;motion.advance(s);
  assert.equal(motion.frame(m),-1);
  m.hurt=0;m.x+=500;motion.advance(s);
  assert.equal(motion.frame(m),-1);
});

test('懸停拍翅，冰凍、暫停與電梯運行時保持當幀，重新載入不沿用前隻的幀',()=>{
  const s=hunterTrial('bat'),m=s.floor.enemies[0],motion=makeEnemyMotion(),seen=new Set();
  motion.sync(s);
  for(let i=0;i<30;i++) {motion.advance(s);seen.add(motion.frame(m));}
  assert.equal(seen.size,6);
  const id=motion.frame(m);
  for(let i=0;i<25;i++) assert.equal(motion.frame(m),id);
  m.ice=1;
  for(let i=0;i<25;i++) {motion.advance(s);assert.equal(motion.frame(m),id);}
  m.ice=0;s.travel=.5;
  for(let i=0;i<25;i++) {motion.advance(s);assert.equal(motion.frame(m),id);}
  assert.equal(motion.frame(structuredClone(m)),-1);
});

test('圖集未載入時保留原本姿勢',()=>{
  for(const kind of Object.keys(bestiary)) assert.equal(drawGait(null,kind,2),false);
});
