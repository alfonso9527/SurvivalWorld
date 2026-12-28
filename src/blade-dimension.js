import { bladeMotion, readMotion } from './sword-focus.js';
import { echoCount, echoLife, scarLife } from './blade-routes.js';
import { summonLevel } from './summon-data.js';
import { edges, inside, sealed, obstacles, bound } from './physics.js';
import { BASE } from './data.js';

// 以場景和對象為界。刀痕、殘影、慢動作與未落下的斬擊都不寫入存檔。
export const dimensionOf=p=>readMotion(p?.swordplay)?.dimension;
export const dimensionSlow=p=>dimensionOf(p)?.slow>0;
export const dimensionHidden=p=>dimensionOf(p)?.veil>0;
export function dimensionState(p,field) {
  if(!p.swordplay) return;
  const m=bladeMotion(p.swordplay);
  if(m.dimension?.field!==field) m.dimension=null;
  if(!m.dimension && (summonLevel(p.rank).tier===9 || p.raidForm && p.swordplay.sp?.bladeEnd)) {
    m.dimension={field,t:0,left:0,swap:0,next:0,turn:0,units:[],scars:new WeakMap(),fx:[],pending:[],veil:0,slow:0};
  }
  return m.dimension;
}
export function scarCount(d,o) {
  const v=d?.scars.get(o);
  return v && v.until>d.t?v.n:0;
}
export const scarBoost=(d,o)=>1+scarCount(d,o)*.001;
export function etchBlade(d,o,amount) {
  if(d && o.hp>0) d.scars.set(o,{n:scarCount(d,o)+amount,until:d.t+scarLife});
}
export function dimTrace(d,key,x,y,life=.35,data={}) {
  d.fx.push({key,x,y,at:d.t,life,...data});
  if(d.fx.length>28) d.fx.shift();
}
export function bladeTargets(s,d,walls=obstacles(s)) {
  const p=s.hero;
  if(p.guild || p.carry || s.travel || s.dead || s.duel?.result || s.duel?.room?.mirrors) return [];
  return d.field.enemies.filter(o=>o.hp>0 &&
    (s.duel || s.floor.room>=0 || !sealed(s) || inside(p)===inside(o)) &&
    !walls.some(w=>(w.x-p.x)*(w.x-o.x)<0)).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x));
}
// 瞬移只改水平座標。不能穿牆、進出封閉電梯或越過樓板邊界。
function bladeLanding(s,x) {
  const p=s.hero,[lo,hi]=edges(s);
  let left=lo+22,right=hi-9;
  for(const w of obstacles(s)) {
    if(w.x<p.x) left=Math.max(left,w.x+w.w/2+9);
    else right=Math.min(right,w.x-w.w/2-9);
  }
  if(left>right) return p.x;
  const to=bound(x,left,right);
  if(s.floor.room<0 && !s.duel && inside(p)!==inside({x:to}) && (sealed(s) || p.y<BASE-55)) return p.x;
  return to;
}
function blinkBlade(s,d,x) {
  const p=s.hero,old=p.x;
  if(p.ice || p.guild || p.carry || s.duel?.room?.root || s.travel) return false;
  const goal=bladeLanding(s,x);
  if(Math.abs(goal-old)<1) return false;
  p.x=goal;p.vx=0;
  dimTrace(d,'shift',old,p.y,.3,{to:goal});
  return true;
}
function assignEchoes(s,d,snap) {
  const p=s.hero,list=bladeTargets(s,d);
  d.units.forEach((u,i)=>{
    const enemy=list[i%list.length],side=i%2?1:-1;
    const x=(enemy?.x??p.x)+side*(43+Math.floor(i/2)*34);
    u.enemy=enemy;u.goal=bladeLanding(s,x);
    u.dir=Math.sign((enemy?.x??p.x)-u.goal)||-side;
    if(snap) u.x=u.goal;
  });
}
export function openDimension(s,d,key) {
  if(!d) return;
  const p=s.hero,list=bladeTargets(s,d);
  if(key==='firstScroll' && list.length) {
    const o=list[0];
    blinkBlade(s,d,o.x-28*(Math.sign(o.x-p.x)||p.dir));
    p.dir=Math.sign(o.x-p.x)||p.dir;
  }
  if(key==='secondScroll') {
    d.left=echoLife;d.next=d.t+.45;d.swap=0;d.turn=0;
    d.units=Array.from({length:echoCount},(_,i)=>({x:p.x,dir:p.dir,i,stroke:-1}));
    assignEchoes(s,d,true);
  }
  if(key==='heavenGate') {
    d.lock=list.sort((a,b)=>b.max-a.max)[0];
    d.slow=.96;d.drawScale=0;
  }
}
export function exchangeTarget(s,d) {
  if(!d?.left || d.swap>0 || s.hero.ice || s.duel?.room?.root || s.travel || s.hero.guild || s.hero.carry) return;
  const p=s.hero;
  const choices=d.units.filter(u=>Math.abs(u.x-p.x)>4 && Math.abs(bladeLanding(s,u.x)-u.x)<1);
  return choices.find(u=>(u.x-p.x)*p.dir>0)??choices[0];
}
export function exchangeEcho(s,d,emit) {
  const p=s.hero,u=exchangeTarget(s,d);
  const old=p.x;
  if(!u || !blinkBlade(s,d,u.x)) return;
  u.x=old;u.goal=old;d.swap=.32;
  if(u.enemy?.hp>0) p.dir=Math.sign(u.enemy.x-p.x)||p.dir;
  emit('place','移形換影');
}
export function dimensionClock(s,d,dt) {
  d.t+=dt;
  for(const k of ['left','swap','veil','slow']) d[k]=d[k]>dt+1e-8?d[k]-dt:0;
  d.fx=d.fx.filter(v=>v.at+v.life>d.t);
  if(!d.left || s.hero.guild || s.hero.carry || s.travel) {d.units=[];d.left=0;}
  if(!d.units.length) return;
  if(d.t>=d.next-1e-8 || d.units.some(u=>u.enemy && u.enemy.hp<=0)) assignEchoes(s,d,false);
  for(const u of d.units) u.x+=(u.goal-u.x)*Math.min(1,dt*13);
}
