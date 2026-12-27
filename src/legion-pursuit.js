import { edges, bound, obstacles, inside, sealed } from './physics.js';
import { barrierTargets } from './barriers.js';
import { encounterRange } from './spirit-ai.js';

// 每輪只掃描一次實體牆。以君王所在的可通行區域為界，關門時不能讓留在另一側的隊伍隔門作戰。
export function legionFront(ctx,mode) {
  const {s,m,p}=ctx,walls=obstacles(s);
  let [left,right]=edges(s);
  for(const w of walls) {
    if(w.x>p.x) right=Math.min(right,w.x-w.w/2);
    else left=Math.max(left,w.x+w.w/2);
  }
  const divided=!s.duel && m.field===s.floor && sealed(s);
  const foes=mode?ctx.targets(Infinity):m.field.enemies.filter(o=>o.hp>0 && !o.practice &&
    o.x>=left && o.x<=right && (!divided || inside(o)===inside(p)));
  const barriers=mode || s.duel?[]:barrierTargets(p,walls,encounterRange,true);
  const kings=p.legion.rows.filter(r=>r.out && r.d.grade===3);
  const wings=kings.length>=5?new Map(kings.map((r,i)=>[r.id,i])):null;
  return {left,right,foes,barriers,wings,assigned:new Map(),focus:foes.includes(m.focus)?m.focus:null};
}
// 沿用軍團索敵距離。既有獵物仍在隊伍身邊時，君王轉身、跳躍或離開都不會中斷追擊。
export function legionInSight(u,p,o) {
  return Math.abs(o.x-u.x)<=490 && Math.abs(o.y-u.y)<115 ||
    Math.abs(o.x-p.x)<=490 && Math.abs(o.y-p.y)<115;
}
function legionPrey(front,u,p,mode) {
  const {foes,focus}=front;
  if(focus?.hp>0 && (mode || legionInSight(u,p,focus))) return focus;
  if(mode) return foes.find(o=>o.hp>0);
  if(u.foe?.hp>0 && foes.includes(u.foe) && legionInSight(u,p,u.foe)) return u.foe;
  let nearest,dist=Infinity;
  for(const o of foes) {
    if(o.hp<=0 || !legionInSight(u,p,o)) continue;
    // 相近的敵人分隊攔截，已在交手或指定集火時不重新分配。
    const count=front.assigned.get(o)?.total??0;
    const score=Math.abs(o.x-u.x)+Math.min(count,2)*112;
    if(score<dist) {nearest=o;dist=score;}
  }
  return nearest;
}
// 兩翼交錯排列，最外側仍在可命中範圍內。
export function legionWing(wing,center,left,right) {
  const slot=Math.floor(wing/2)%5,offset=[96,150,204,120,176][slot];
  const margin=Math.min(213,(right-left)/2);
  const pivot=bound(center,Math.max(left+margin,center-118),Math.min(right-margin,center+118));
  return {x:bound(pivot+(wing%2?offset:-offset),left+9,right-9),lift:slot<3?15:68};
}
export function advanceLegionUnit(ctx,front,r,mode,awake) {
  const {m,p}=ctx,{left,right,barriers}=front;
  const clamp=x=>bound(x,left+9,right-9);
  let u=m.units.get(r.id);
  if(!u) {
    u={x:clamp(p.x-20*p.dir),y:p.y,last:m.t,next:m.t+.14,turn:0,dir:p.dir};
    m.units.set(r.id,u);
  }
  u.x=clamp(u.x);
  const foe=legionPrey(front,u,p,mode);
  let wall;
  if(!foe) for(const w of barriers) {
    if(w.block.hp>0 && (!wall || Math.abs(w.x-u.x)<Math.abs(wall.x-u.x))) wall=w;
  }
  const aim=foe || wall,boss=r.d.grade>=2;
  let lane=r.d.grade===5?60:boss?78:39;
  if(foe) {
    const pack=front.assigned.get(foe)??{total:0,large:0,small:0};
    front.assigned.set(foe,pack);pack.total++;
    const slot=boss?pack.large++:pack.small++;
    lane+=r.d.grade===5?0:boss?(slot%3)*55:Math.floor(slot%4/2)*31;
    // 交手時固定站位。近身的大型亡靈繞到敵人另一側，前排則從兩側夾擊。
    if(foe!==u.foe) {
      u.side=Math.sign(u.x-foe.x)||-p.dir;
      const flank=boss?Math.abs(u.x-foe.x)<lane+24:slot%2;
      if(flank && Math.abs(clamp(foe.x-u.side*lane)-foe.x)>lane*.6) u.side*=-1;
    }
  }
  u.foe=foe;
  let goal=clamp(foe?foe.x+u.side*lane:wall?wall.x-wall.dir*lane:p.x-p.dir*(27+r.id%4*14));
  // 五隻以上副本王分為左右兩翼，靠牆時整隊內移，沿用原本的追擊速度和射程。
  const wing=front.wings?.get(r.id);
  u.lift=0;
  if(wing!==undefined && !wall) {
    const pos=legionWing(wing,foe?.x??p.x,left,right);
    goal=pos.x;u.lift=pos.lift;
  }
  const step=Math.min(.14,m.t-u.last)*r.d.speed*(m.b.nrRage?2:1)*(awake?1.45:1);
  u.fromX=u.x;u.fromY=u.y;u.last=m.t;
  u.x+=bound(goal-u.x,-step,step);
  u.y+=bound((foe?.y??p.y)-u.y,-step,step);
  u.dir=aim?Math.sign(aim.x-u.x)||u.dir:Math.sign(goal-u.x)||p.dir;
  return {u,foe,wall};
}
