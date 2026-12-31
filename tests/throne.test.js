import { royalRack, royalFlight, weaponTrip } from '../src/royal-weapons.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { reaperTrial } from '../src/reaper-trial.js';
import { graveField } from '../src/legion-battle.js';
import { reaperContext, reaperUpdate } from '../src/reaper-combat.js';
import { reaperBasic } from '../src/reaper-data.js';
import { courtOrder, courtRig } from '../src/sovereign.js';
import { graveArms } from '../assets/reaper-art.js';
import { BASE, monster } from '../src/data.js';
import { ridingHint } from '../src/contract-data.js';
import { graveHall } from '../src/reaper-ui.js';

function seatedBattle(seat){
  const s=reaperTrial(seat===4?9:7,true,false,true),p=s.hero;
  for(const r of p.legion.rows)r.out=false;
  if(seat===4)assert.ok(courtOrder(p,'merge'));
  if(seat)assert.ok(courtOrder(p,'seat',seat));
  s.floor.enemies=[-48,48].map(dx=>({...monster(p.x+dx),hp:1e10,max:1e10}));
  const hits=[];
  const tick=(dt,attack=false,skill='')=>{
    const ctx=reaperContext(s,dt,()=>{},()=>.999,(o,n,_,source)=>{o.hp-=n;hits.push({n,source});});
    if(skill)assert.equal(ctx.castReaper(skill),undefined);
    reaperUpdate(ctx,attack,skill);
    return ctx.m;
  };
  const m=graveField(p,s.floor);
  m.auto=m.swordAt=Infinity;
  return {s,p,m,tick,hits};
}
test('四種御座待機及施法時都空手，手放在兩側扶手。下座恢復武器',()=>{
  for(const seat of [1,2,3,4]){
    const {p,m}=seatedBattle(seat);
    const hands=[],rotations=[];
    const c=new Proxy({rotate:r=>rotations.push(r),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
    for(let i=0;i<7;i++){
      p.legion.weapon=i;m.cast={weapon:i,at:m.t};
      hands.length=0;graveArms(c,p,1,(x,y)=>hands.push([x,y]));
      assert.deepEqual(hands,[[-14,-13],[14,-13]]);
      assert.match(reaperBasic(p).name,/^御座/);
    }
    assert.deepEqual(rotations,[]);
    courtOrder(p,'seat',0);
    graveArms(c,p,1,()=>{});assert.ok(rotations.length);
    assert.equal(reaperBasic(p).name,'死亡權杖');
  }
});
test('左右敵人由身後武裝迎擊，七種武裝的傷害、段數和間隔與步行一致',()=>{
  for(const seat of [1,2,3,4]){
    const {p,m,tick,hits}=seatedBattle(seat);
    const plain=seatedBattle(seat===4?4:0);
    courtOrder(plain.p,'seat',0);
    for(let weapon=0;weapon<7;weapon++){
      p.legion.weapon=plain.p.legion.weapon=weapon;
      p.swing=plain.p.swing=0;m.shots=[];
      tick(.1,true);plain.tick(.1,true);
      assert.ok(m.shots.length);assert.equal(p.swing,plain.p.swing);
      assert.equal(m.cast,null);assert.equal(plain.m.cast.weapon,weapon);
      for(const v of m.shots){
        assert.equal(v.seat,seat);assert.equal(v.weapon,weapon);
        const rack=royalRack(seat,weapon,m.t,p.dir);
        assert.equal(v.x,p.x+rack.x);
        assert.equal(v.y,p.y-courtRig(p,m).lift+rack.y);
      }
      tick(.07);plain.tick(.07);
      assert.deepEqual(hits,plain.hits);
    }
  }
});
test('浮空王座和真身在高空仍能用御座施法與自動攻擊，實體牆照常阻擋',()=>{
  for(const seat of [3,4]){
    const {s,p,m,tick}=seatedBattle(seat);
    p.y=BASE-164;m.auto=0;m.raised=0;m.riseTime=2.3;
    s.floor.blocks=[{x:p.x-25,w:6,h:85,hp:20}];
    tick(.1,false,'nrCut');
    assert.ok(m.shots.length>=2);
    assert.ok(m.shots.every(v=>v.seat===seat && v.to>p.x && v.y<p.y));
    assert.equal(m.throne.sides,1);
    const prev=m.shots[0].y;
    tick(.09);assert.equal(m.shots[0].y,prev);
  }
});
test('真身獨立揮劍，萬兵歸宗八段從御座發出，切回步行恢復原本出手點',()=>{
  const {p,m,tick}=seatedBattle(4);
  m.swordAt=0;tick(.01,false,'nrForge');
  assert.ok(m.shots.some(v=>!v.seat && v.label==='冥界巨劍'));
  const order=[m.throne.weapon];
  for(let i=0;i<7;i++){tick(.161);order.push(m.throne.weapon);}
  assert.deepEqual(order,[0,1,2,3,4,5,6,2]);
  courtOrder(p,'seat',0);m.shots=[];p.swing=0;tick(.1,true);
  assert.ok(m.shots.length);assert.ok(m.shots.every(v=>!v.seat && v.x===p.x && v.y===p.y-17));
});
test('御座頁與二樓教學都說明空手代行',()=>{
  const {s}=seatedBattle(1);
  for(const text of [graveHall(s,'court'),ridingHint])assert.match(text,/空手.*御座代行普攻與施法.*七件武器.*按 J/);
});
test('七武依先鋒次序離座，多目標只派一組，原地連發不複製，移動後回到新座位',()=>{
  for(const seat of [1,2,3,4]){
    const {p,m,tick}=seatedBattle(seat);
    p.legion.weapon=3;tick(.02,true);
    assert.equal(m.flights.length,7);
    const flights=structuredClone(m.flights);
    assert.ok(flights.every(v=>v?.seat===seat));
    assert.equal(new Set(flights.map(v=>v.x)).size,7);
    for(let j=0;j<7;j++){
      const n=(3+j)%7,f=flights[n];
      assert.equal(f.at,m.t+j*.064);
      const home={x:p.x+90,y:p.y-160,angle:1};
      assert.equal(royalFlight(f,home,f.at-.01,n),null);
      const start=royalFlight(f,home,f.at,n);
      assert.equal(start.x,f.x);assert.equal(start.y,f.y);
      assert.equal(royalFlight(f,home,f.at+weaponTrip*.55,n).impact,true);
      const end=royalFlight(f,home,f.at+weaponTrip-.001,n);
      assert.ok(Math.hypot(end.x-home.x,end.y-home.y)<1);
      assert.equal(royalFlight(f,home,f.at+weaponTrip+.01,n),null);
    }
    p.swing=0;tick(.05,true);assert.deepEqual(m.flights,flights);
    courtOrder(p,'seat',0);tick(.02);assert.equal(m.flights,undefined);
    assert.ok(!JSON.stringify(p).includes('"flights"'));
  }
});
test('空揮看得到七武，不偽造命中。單次施法只派一把，左右座架鏡射',()=>{
  const {s,tick,hits}=seatedBattle(3);
  s.floor.enemies=[];
  const m=tick(.02,true);
  assert.equal(m.flights.filter(Boolean).length,7);
  assert.equal(m.shots.length,0);assert.equal(hits.length,0);
  const skill=seatedBattle(1).tick(.02,false,'nrCut');
  assert.equal(skill.flights.filter(Boolean).length,1);
  for(let n=0;n<7;n++)assert.equal(royalRack(3,n,.5,1).x,-royalRack(3,n,.5,-1).x);
});
test('移動和轉身只更新尚未離陣的武器，已發射者保留原起點',()=>{
  const {p,m,tick}=seatedBattle(3);
  tick(.01,true);const first=structuredClone(m.flights[0]);
  p.x+=50;p.dir*=-1;tick(.08);
  const next=m.flights[1],home=royalRack(3,1,next.at,p.dir);
  assert.deepEqual(m.flights[0],first);
  assert.equal(next.x,p.x+home.x);
  assert.equal(next.y,p.y-courtRig(p,m).lift+home.y);
});
