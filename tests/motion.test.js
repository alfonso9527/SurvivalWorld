import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, GATE, STEP, floorState, newHero } from '../src/data.js';
import { start, step } from '../src/game.js';
import { makeMotion } from '../src/motion.js';
import { speedOf } from '../src/workshop.js';

const rng=()=>.32;
function street(x=1800) {
  const s=start(rng);
  s.hero.x=x;
  for(const k of ['enemies','blocks','objects','loot','ledges']) s.floor[k]=[];
  return s;
}
function advance(m,s,input,width=640) {
  step(s,input,STEP);
  m.advance(s,width);
}
const screenX=frame=>frame.x-frame.cam;

test('不同更新率及不等間隔下，等速左右移動時角色不在追蹤鏡頭內抖動',()=>{
  for(const hz of [30,60,90,120,144,0]) for(const axis of [1,-1]) {
    const s=street(),m=makeMotion();
    m.sync(s,640);
    const positions=new Set();
    let tick=0,time=0;
    for(let n=0;time<2.4;n++) {
      const dt=hz?(1000*(n+1)/hz-1000*n/hz)/1000:[13,20,15,18,17,16,22,12][n%8]/1000;
      tick+=dt;time+=dt;
      while(tick>=STEP) {
        advance(m,s,{axis});tick-=STEP;
      }
      if(time>1.2) positions.add(screenX(m.sample(s,640,tick/STEP)));
    }
    assert.equal(positions.size,1,'更新率 '+hz+' 方向 '+axis);
    assert.ok(Math.abs(s.hero.x-1800-axis*speedOf(s.hero)*time)<20);
  }
});

test('鏡頭在邊界時，兩個物理步驟之間也能繪出平滑位移，暫停取樣不改變狀態',()=>{
  const s=street(80),m=makeMotion();
  m.sync(s,640);
  for(let i=0;i<14;i++) advance(m,s,{axis:1});
  const before=JSON.stringify(s);
  const a=m.sample(s,640,0),b=m.sample(s,640,.5),c=m.sample(s,640,1);
  assert.equal(a.cam,0);
  assert.ok(a.x<b.x && b.x<c.x);
  assert.deepEqual(m.sample(s,640,.5),b);
  assert.equal(JSON.stringify(s),before);
});

test('抵住關門的電梯、急停與反向移動依實際位移踏步',()=>{
  const s=street(130),m=makeMotion();
  m.sync(s,640);
  for(let i=0;i<40;i++) advance(m,s,{axis:1});
  assert.equal(s.hero.x,GATE-12);
  assert.ok(s.hero.vx>0);
  assert.equal(m.sample(s,640,.5).stride,0);
  for(let i=0;i<17;i++) advance(m,s,{axis:-1});
  const frame=m.sample(s,640,.5);
  assert.ok(frame.x<GATE-12 && frame.stride>0);
  for(let i=0;i<12;i++) advance(m,s,{});
  assert.equal(Math.abs(m.sample(s,640,.5).walk),0);
  assert.equal(s.hero.vx,0);
});

test('跳躍與上層鏡頭使用相同高度，空中暫停踏步，落地後恢復',()=>{
  const s=street(120),m=makeMotion();
  s.elevator.decks=[1];s.elevator.tier=1;
  m.sync(s,640);
  advance(m,s,{jump:true});
  assert.ok(m.sample(s,640,.5).y<BASE && m.sample(s,640,.5).y>s.hero.y);
  for(let i=0;i<24;i++) advance(m,s,{});
  for(const a of [0,.25,.5,.75,1]) {
    const f=m.sample(s,640,a);
    assert.equal(f.y+f.lift,BASE-40);
    assert.equal(f.stride,0);
  }
  for(let i=0;i<40;i++) advance(m,s,{});
  assert.ok(s.hero.grounded);
  for(let i=0;i<5;i++) advance(m,s,{axis:-1});
  assert.ok(m.sample(s,640,.5).stride>0);
});

test('進出室內、信標回程、換樓、換角色與尺寸變化不沿用舊位置',()=>{
  const s=street(875),m=makeMotion();
  m.sync(s,640);
  for(const room of [0,-1]) {
    advance(m,s,{door:true});
    assert.equal(s.floor.room,room);
    assert.deepEqual(m.sample(s,640,0),m.sample(s,640,1));
    assert.equal(m.sample(s,640,0).x,900);
  }
  for(let n=0;n<12;n++) advance(m,s,{axis:1});
  assert.equal(screenX(m.sample(s,320,.2)),Math.round(320*.43));
  s.hero.x=140;s.hero.vx=0;
  m.sync(s,320);
  assert.equal(screenX(m.sample(s,320,0)),Math.round(320*.43));
  s.floor=floorState(2,rng);s.hero.x=95;
  m.advance(s,320);
  assert.equal(m.sample(s,320,0).x,95);
  s.hero=newHero(2,rng);m.advance(s,320);
  assert.equal(m.sample(s,320,0).x,140);
});

test('搬運與疾行使用相同跟隨方式，受擊震動不會累積成鏡頭偏移',()=>{
  const s=street(),m=makeMotion();
  s.hero.carry={type:'box',id:'試搬',x:1550};
  s.hero.career.sprint=4;
  m.sync(s,640);
  for(let i=0;i<130;i++) advance(m,s,{axis:1});
  const f=m.sample(s,640,.5);
  assert.equal(screenX(m.sample(s,640,.5,3)),screenX(f)-3);
  assert.deepEqual(m.sample(s,640,.5),f);
  for(let i=0;i<40;i++) {
    advance(m,s,{axis:1});
    assert.equal(screenX(m.sample(s,640,.75)),screenX(f));
  }
});
