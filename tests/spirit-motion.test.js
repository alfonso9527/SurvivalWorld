import test from 'node:test';
import assert from 'node:assert/strict';
import { readyTrial } from '../src/contract-trial.js';
import { makeSpiritMotion } from '../src/spirit-motion.js';
import { spiritPose } from '../assets/spirit-atlas.js';
import { GATE } from '../src/data.js';

test('雙犬各自跟隨世界位移，主人站著也能追敵，碰牆時收腳',()=>{
  const s=readyTrial(0),p=s.hero,[black,white]=p.pack.units,m=makeSpiritMotion();
  m.sync(s);
  black.dx+=3;white.dx-=1;m.advance(s);
  assert.equal(m.sample(black).dir,1);
  assert.equal(m.sample(white).dir,-1);
  assert.ok(m.sample(black).cycle>m.sample(white).cycle);
  p.vx=150;m.advance(s);
  assert.equal(m.sample(black).dir,0);
  assert.equal(m.sample(white).cycle,0);
});

test('化身不共用步伐，收回、重新召喚與躍遷不殘留跑步狀態',()=>{
  const s=readyTrial(0),p=s.hero,a=p.pack,u=a.units[0],m=makeSpiritMotion();
  a.avatar={...u};m.sync(s);
  a.avatar.dx+=2;m.advance(s);
  assert.equal(m.sample(a.avatar).dir,1);
  assert.equal(m.sample(u).dir,0);
  u.out=false;m.advance(s);assert.equal(m.sample(u),undefined);
  u.out=true;u.dx+=4;m.advance(s);assert.equal(m.sample(u).dir,0);
  p.x+=60;m.advance(s);assert.equal(m.sample(a.avatar).cycle,0);
});

test('角色和夥伴反向等距移動，實際位置不變時不踏步',()=>{
  const s=readyTrial(2),p=s.hero,u=p.pack.units[3],m=makeSpiritMotion();
  m.sync(s);p.x+=2;u.dx-=2;
  const before=JSON.stringify(s);
  m.advance(s);
  assert.equal(m.sample(u).dir,0);
  assert.equal(JSON.stringify(s),before);
});

test('站位讓開主人，不越過關閉的門，也不把坐騎推開',()=>{
  const s=readyTrial(3),p=s.hero,u=p.pack.units[4],m=makeSpiritMotion();
  p.x=GATE-24;u.dx=1;m.sync(s);
  assert.ok(m.sample(u).offset+u.dx<=-40);
  p.pack.riding=true;u.dx=0;m.advance(s);
  assert.equal(m.sample(u).offset,0);
});

test('雙犬眨眼、五格跑步與伏身撲咬分開，攻擊優先',()=>{
  for(const key of ['night','frost']) {
    assert.equal(spiritPose(key,3.62,1,null),1);
    assert.deepEqual([0,.22,.45,.62,.83].map(v=>spiritPose(key,0,1,v)),[5,6,7,8,9]);
    assert.deepEqual([.1,.5,.8].map(v=>spiritPose(key,0,v,.4)),[2,3,4]);
  }
});

test('拍翅、空中出擊、地面奔跑及蟒滑行使用各自的姿勢',()=>{
  for(const key of ['crane','phoenix','dragon']) {
    assert.equal(new Set(Array.from({length:60},(_,i)=>spiritPose(key,i/60,1,null))).size,4);
    assert.equal(spiritPose(key,0,.4,.2),4);
  }
  for(const key of ['tiger','horse','bull','ram','rabbit']) {
    assert.deepEqual([0,.26,.51,.76].map(v=>spiritPose(key,0,1,v)),[1,2,3,4]);
  }
  assert.deepEqual([0,.26,.51,.76].map(v=>spiritPose('python',0,1,v)),[4,1,2,1]);
});
