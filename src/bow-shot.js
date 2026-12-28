import { chargeHunt, mirrorTempo, mirrorBurst } from './bow-resonance.js';
import { martialTempo } from './combat-attributes.js';
import { bowBasic, bowCapacity, arrowLimit, arrowScale, twelveInheritance } from './bow-data.js';
import { bowTarget, earnArrows } from './bow-state.js';
import { heroAttackPower } from './attack-power.js';
import { raidPower, raidTempo } from './raid-gear.js';
import { activeSuit } from './fashion-power.js';
import { effectiveChance, criticalFactor } from './luck.js';
import { missRate } from './health.js';
import { barrierTargets, damageBarrier } from './barriers.js';
import { inside, sealed, obstacles } from './physics.js';
import { BASE } from './data.js';

// 一次射擊只選一次目標。自動取得、鎖定維持、點選指定各自獨立，不會因後退而換敵。
export function bowEnemies(s,field) {
  const p=s.hero;
  if(p.guild || s.duel?.result || s.duel?.room?.mirrors) return [];
  return field.enemies.filter(o=>o.hp>0 && (s.duel || s.floor.room>=0 || !sealed(s) || inside(o)===inside(p)));
}
export function bowLock(ctx,range=bowBasic(ctx.p).range,all=false) {
  const {s,p,m,hostiles}=ctx,sp=p.bow.sp,walls=obstacles(s);
  const aim=sp.voidSight || sp.endlessBow || m.buff.trueAim;
  const list=hostiles().filter(o=>Math.abs(o.x-p.x)<=range &&
    (aim || Math.abs(o.y-p.y)<=(sp.bowSight?190:115)) &&
    !walls.some(w=>(w.x-o.x)*(w.x-p.x)<0));
  const free=all || aim || (sp.airSight && !p.grounded);
  const front=list.filter(o=>free || (o.x-p.x)*p.dir>=-6 || o===m.lock || o===m.pinned);
  if(!front.length && !ctx.i.axis && list.length) front.push(...list);
  front.sort((a,b)=>Number(!!b.big)-Number(!!a.big) || Math.abs(a.x-p.x)-Math.abs(b.x-p.x));
  const boss=front[0]?.big && !m.lock?.big;
  const best=front.includes(m.pinned)?m.pinned:!boss && front.includes(m.lock)?m.lock:front[0];
  if(!list.includes(m.pinned)) m.pinned=null;
  if(m.lock!==best) {m.streak=0;m.lock=best;}
  if(!best) return [];
  return [best,...front.filter(o=>o!==best)];
}
export function bowTrace(m,x,y,toX,toY,kind,n) {
  if(m.arrows.length>=80) m.arrows.shift();
  m.arrows.push({x,y,toX,toY,kind,n,life:.26});
}
function projected(ctx,o,n,mult,opt) {
  const {m,p,random,damage}=ctx,sp=p.bow.sp,t=bowTarget(m,o);
  if(!(sp.godAim || m.buff.trueAim || opt.snipe) && missRate(p) && random()<missRate(p)) return;
  const critical=opt.snipe || random()<effectiveChance(p,'critical')/10000+(sp.eagleEye?.1:0);
  const full=sp.godLimit && p.bow.intent===bowCapacity(p);
  const crit=critical?criticalFactor+(sp.eagleEye?.4:0)+(full?.5:0):1;
  const boost=1+(t.armor>0?.25:0)+(t.seal>0?.3:0)+(m.mark===o && m.buff.mark?.25:0)
    +(sp.airBow && !p.grounded?.25:0)+(sp.farBow?Math.min(.5,Math.abs(o.x-p.x)/700):0)
    +(sp.bowHunt?.4*(1-o.hp/o.max):0)+(sp.bowFocus && o===m.lock?m.streak*.01:0);
  const bonus=o.big?(activeSuit(p)?.elite||0)+(p.career.branch===0?2:0):0;
  const total=(heroAttackPower(p)*mult+bonus*(opt.shadow?twelveInheritance:1))*boost*crit*raidPower(p);
  if(opt.armor) t.armor=6;
  if(opt.pierce && sp.voidReturn) bowTrace(m,o.x,o.y-20,p.x,p.y-20,'back',1);
  const limit=arrowLimit(p),before=o.hp;
  t.stuck=Math.min(limit,t.stuck+n);
  if(o===m.lock) m.streak=Math.min(50,m.streak+1);
  damage(o,total*(opt.pierce && sp.voidReturn?1.5:1),critical);
  if(o.hp<before) chargeHunt(p,t,n,limit);
  if(sp.starChord && !opt.star) m.chain+=n;
}
// 將同一個來源、同一目標的齊射合併結算。倍率與箭支分開，畫面只取代表箭。
export function shootBow(ctx,count,scale,opt={}) {
  const {s,p,m,random,emit}=ctx,b=p.bow,sp=b.sp;
  if(p.guild || p.carry || s.duel?.result) return;
  const range=opt.global?Infinity:bowBasic(p).range;
  let list=bowLock(ctx,range,opt.area || opt.global);
  const head=list[0],dir=head?Math.sign(head.x-p.x)||p.dir:p.dir;
  const walls=obstacles(s);
  const copies=opt.star?0:opt.rain && !sp.mirrorRain && !sp.voidClones && !m.twelve?0:
    !opt.basic && !opt.rain && !sp.voidClones && !m.twelve?0:m.clones;
  const extra=opt.star?0:Number(!!m.buff.gate)+Number(!!m.buff.ghost)+Number(!!sp.bowTrace && random()<.18);
  const mirrorRate=m.twelve?twelveInheritance:sp.mirrorPower?.5:.3;
  const star=copies && sp.starClones && !opt.star?copies:0;
  let n=count*(1+copies+extra)+star;
  // 神影本身與其星光箭共用繼承比例。箭數、箭意及留矢仍以實射數量計算。
  const starWeight=m.twelve?star*twelveInheritance:star;
  let weight=(count*(1+copies*mirrorRate+extra)+starWeight)*scale*arrowScale;
  if(opt.area) list=list.filter(o=>opt.global || Math.abs(o.x-head.x)<115);
  else if(opt.pierce) list=list.filter(o=>(o.x-p.x)*dir>=-5);
  else if(opt.basic && (sp.wideSight || sp.allSight || sp.endlessBow)) {
    list=list.slice(0,sp.allSight || sp.endlessBow?undefined:5);
    const factor=sp.manyMinds?Math.max(1,Math.ceil(list.length/n)):Math.max(1,list.length);
    n*=factor;weight*=factor;
  } else list=list.slice(0,1);
  const targets=opt.area?list.length||1:1;
  earnArrows(p,m,n*targets);
  if(!opt.star) {
    p.dir=dir;p.swing=.13;m.angle=head?Math.atan2(head.y-p.y,Math.abs(head.x-p.x)||1):0;
    if(!m.sound) {emit('swing');m.sound=.12;}
  }
  const kind=opt.kind || (opt.rain?'rain':opt.star?'star':opt.pierce?'pierce':'wind');
  const blocker=barrierTargets(p,walls,range)[0];
  if(!list.length || opt.pierce) {
    if(blocker) damageBarrier(s,blocker,emit);
    if(!list.length) {
      const wall=walls.find(w=>w.door && (w.x-p.x)*dir>0);
      const dist=Math.min(range,Math.abs((blocker?.x??wall?.x??(p.x+dir*330))-p.x));
      bowTrace(m,p.x,p.y-20,p.x+dir*dist,p.y-20,kind,n);
    }
  }
  for(const [j,o] of list.entries()) {
    const amount=opt.pierce || opt.area?n:Math.floor(n/list.length)+Number(j<n%list.length);
    if(!amount) continue;
    const x=opt.rain?o.x:opt.kind==='cross'?o.x-110:p.x,y=opt.rain?24:p.y-20;
    bowTrace(m,x,y,o.x,o.y-23,kind,amount);
    if(m.buff.ghost) bowTrace(m,m.ghostX,p.y-30,o.x,o.y-23,'star',1);
    if(m.buff.gate) bowTrace(m,o.x+85,BASE-86,o.x,o.y-23,'star',1);
    projected(ctx,o,amount,weight*amount/n,opt);
  }
  if(!opt.star) starFollow(ctx);
}
function starFollow(ctx) {
  const {m}=ctx;
  if(m.chain>=7) {
    const added=Math.floor(m.chain/7);m.chain%=7;
    shootBow(ctx,added,1,{star:true});
  }
}
// 神影自主追射只發神影本身的箭。鎖定、實射計數與追加星矢和手動弓術相同。
export function mirrorHunt(ctx) {
  const {p,m,s}=ctx;
  if(!m.twelve || !m.clones || p.carry || p.guild || s.travel || s.dead || p.hp<=0 || s.duel?.result) return;
  if(m.seconds+1e-8<m.huntAt) return;
  m.huntAt=m.seconds+mirrorTempo;
  const target=bowLock(ctx)[0];
  if(!target) return;
  const count=m.clones*mirrorBurst;
  earnArrows(p,m,count);
  m.huntShot={at:m.seconds,x:target.x,y:target.y-(target.big?45:23)};
  projected(ctx,target,count,count*arrowScale*twelveInheritance,{shadow:true});
  starFollow(ctx);
}
export function bowBasicStep(ctx,held,dt) {
  const {p,m}=ctx,b=p.bow,sp=b.sp;
  if(!held || m.hold || p.carry || p.guild) {m.rapid=0;m.volley=Math.max(0,m.volley-dt*4);return;}
  if(!p.swing && m.lock && !m.field.enemies.includes(m.lock)) m.volley=0;
  m.rapid+=dt;
  const rate=(sp.endlessBow?9:4)*(sp.quickNock?1.2:1)*(m.rush?1.5:1)*(m.limit?2:1)*
    (sp.airBow&&!p.grounded?1.25:1)*(sp.godLimit && b.intent===bowCapacity(p)?1.3:1)*
    (1+(sp.bowFury || sp.endlessBow?Math.min(.5,m.rapid*.1):0))*raidTempo(p)*martialTempo(p);
  m.volley-=dt*Math.min(12,rate);
  if(m.volley>0) return;
  m.volley+=1;
  const amount=sp.endlessBow?6:sp.quadWind?4:sp.twinWind?2:1;
  m.remainder=(m.remainder||0)+amount*(sp.unboundBow?Math.max(1,rate/12):1);
  const arrows=Math.floor(m.remainder);m.remainder-=arrows;
  shootBow(ctx,arrows,1,{basic:true});
}
