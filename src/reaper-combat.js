import { royalRack, royalDispatch, advanceRack } from './royal-weapons.js';
import { courtSeat, courtStats, courtRig } from './sovereign.js';
import { area } from './regions.js';
import { edges, bound, obstacles, sealed, inside } from './physics.js';
import { barrierTargets, damageBarrier } from './barriers.js';
import { criticalFactor, luckyRoll } from './luck.js';
import { missRate } from './health.js';
import { heroAttackPower } from './attack-power.js';
import { martialTempo } from './combat-attributes.js';
import { raidPower, raidTempo } from './raid-gear.js';
import { reaperBasic, reaperArts, reaperMana, reaperTier, royalHeart } from './reaper-data.js';
import { legionTick, legionOrder, soulCount } from './legion.js';
import { spiritTrace, graveField, legionStrike, necroMP } from './legion-battle.js';

const reignDuration={nrRage:12,nrGuard:10,nrClone:12,nrDomain:12,nrRule:15,nrArmor:15,nrShift:8,nrWorld:18,nrEternal:15};
const weaponMagic=['nrCut','nrHarvest','nrSmash','nrSpear','nrChain','nrArrow','nrStorm'];
function reaperMove(ctx,x) {
  const {s,p}=ctx;
  if(p.ice || s.duel?.room?.root || !s.duel && inside(p) && p.y<216) return;
  let [l,r]=edges(s);
  for(const o of obstacles(s)) {
    if(o.x<p.x) l=Math.max(l,o.x+o.w/2);
    else r=Math.min(r,o.x-o.w/2);
  }
  if(l+31<r) {p.x=bound(x,l+22,r-9);p.vx=0;}
}
// 御座接管本人出招，普攻由七件武裝先後出擊，技能由對應武器出陣。軍團與真身巨劍仍由自己的位置出手。
function throneVolley(p,m,weapon,all=false){
  const seat=courtSeat(p);
  if(!seat)return null;
  const lift=courtRig(p,m).lift,x=p.x;
  let from;
  const cast=m.throne={at:m.t,seat,weapon,sides:0};
  return target=>{
    const dir=Math.sign(target.x-x)||p.dir;
    cast.sides|=dir>0?1:2;
    if(!from){
      from=royalRack(seat,weapon,m.t,p.dir);
      royalDispatch(m,p,seat,lift,weapon,target,all);
    }
    spiritTrace(m,x+from.x,p.y-lift+from.y,target,weapon,'',seat);
  };
}
export function reaperContext(s,dt,emit,random,hit) {
  const p=s.hero,field=area(s.floor),a=p.legion,m=graveField(p,field),sp=a.sp;
  m.t+=dt;
  if(m.rackSeat!==courtSeat(p)){m.rackSeat=courtSeat(p);delete m.flights;delete m.throne;}
  for(const k in m.b) if((m.b[k]-=dt)<=0) delete m.b[k];
  m.shots=m.shots.filter(v=>m.t-v.time<.31);
  if(!m.end) legionTick(p,dt,m.b.nrWorld,emit);
  const ctx={s,p,m,emit,hit,sp,random,dt};
  ctx.throne=(weapon,all)=>throneVolley(p,m,weapon,all);
  const targets=(range,vertical=courtSeat(p)>=3?180:115)=>{
    const walls=obstacles(s);
    return field.enemies.filter(o=>o.hp>0 && (s.duel || field!==s.floor || !sealed(s) || inside(p)===inside(o)) &&
      (range===Infinity || Math.abs(o.x-p.x)<=range && Math.abs(o.y-p.y)<vertical && !walls.some(w=>(w.x-o.x)*(w.x-p.x)<0)))
      .sort((u,v)=>Math.abs(u.x-p.x)-Math.abs(v.x-p.x));
  };
  ctx.targets=targets;
  ctx.deal=(o,raw,k,army=false)=>{
    if(o.hp<=0 || raw<=0) return 0;
    const old=o.hp,crit=luckyRoll(p,'critical',random),stacks=m.curses.get(o)||0;
    const amount=raw*(crit?criticalFactor:1)*((m.marks.get(o)||0)>m.t?1.4:1)*(1+stacks*.06)*
      (sp.nrMaster && (o.kind==='king' || s.duel?.raid)?1.5:1);
    hit(o,amount,null,army?'spirit':'hero',crit);
    if(o.hp>=old) return 0;
    if(sp.nrCurse) m.curses.set(o,Math.min(5,stacks+1));
    if(o.hp<=0) {
      if(sp.nrLife) p.hp=Math.min(p.max,p.hp+p.max*.03);
      if(army && sp.nrEcho || sp.nrCycle) necroMP(p,reaperMana(p)*.02);
      if(k==='nrBlink' && sp.nrHunt) p.career.timers.nrBlink=0;
    }
    return Math.min(old,old-o.hp);
  };
  ctx.castReaper=k=>reaperCast(ctx,k);
  return ctx;
}
function reaperCast(ctx,k) {
  const {p,m,sp,targets,s}=ctx,a=p.legion,d=reaperArts[k],b=m.b;
  if(p.guild || s.duel?.result || m.end) return '此處無法施放';
  if(a.mp<d.mp || k==='nrEnd' && a.mp<1) return 'MP 不足';
  const army=soulCount(a);
  if(!army && ['nrEnd','nrFocus','nrRush','nrShift','nrCalamity','nrEternal','nrGuard'].includes(k)) return '請先召喚亡靈';
  const range=k==='nrDomain' && royalHeart(p)?Infinity:k==='nrDive' && sp.nrChase?530:d.range;
  const o=targets(range||Infinity)[0];
  if(!o && k!=='nrCut' && (d.range || k==='nrCalamity') && !barrierTargets(p,obstacles(s),range,true).length) {
    const unit=[...m.units].find(([id])=>a.rows.some(r=>r.id===id && r.out));
    if(k==='nrBlink' && sp.nrSwap && unit) {
      const before=p.x;reaperMove(ctx,unit[1].x);unit[1].x=before;
    } else return '範圍內沒有目標';
  }
  if(k==='nrRevive') {
    const dead=a.rows.filter(r=>!r.bound && !r.hp);
    if(!dead.length) return '沒有陣亡的亡靈';
    const before=a.mp;
    legionOrder(p,'revive',0,royalHeart(p)?Infinity:8);
    if(a.mp===before) return '復活所需 MP 不足';
  }
  a.mp-=d.mp;
  m.cast=courtSeat(p)?null:{at:m.t,k,weapon:d.weapon};
  p.swing=.23;
  if(!d.range || k==='nrDoom')ctx.throne(d.weapon);
  if(reignDuration[k]) b[k]=reignDuration[k]*(royalHeart(p) && d.tier<7?1.25:1);
  if(k==='nrEnd') {
    a.mp=0;m.end={start:m.t,wave:0,total:0};b.end=4.5;m.waves=[];return;
  }
  if(o && (k==='nrBlink'||k==='nrDive'||k==='nrNight')) {
    const dir=Math.sign(o.x-p.x)||p.dir;
    reaperMove(ctx,o.x+dir*22);p.dir=-dir;b.dodge=k==='nrNight'?1.6:.45;
  }
  if(o && (k==='nrFocus'||k==='nrMark')) {m.focus=o;m.marks.set(o,m.t+8);}
  if(k==='nrRush' && sp.nrMarch) b.dodge=1.2;
  if(['nrRush','nrFocus','nrNight','nrCalamity'].includes(k)) m.command=k;
  if(d.range) {
    const count=d.hits+(k==='nrDive' && sp.nrChase?3:0);
    m.waves.push({k,range,next:m.t+(k==='nrDoom'?3:0),index:0,count,weapon:d.weapon,scale:d.scale*(b.link?1.5:1),
      interval:k==='nrDomain'?1:k==='nrGate'?.32:k==='nrForge'?.16:.085});
    delete b.link;
  }
}
function reaperPulse(ctx,w) {
  const {p,m,sp,deal,random,s,emit}=ctx,{k,range,index}=w,b=m.b;
  const basic=k==='basic',awake=royalHeart(p),weapon=k==='nrForge'?(index===7?2:index%7):w.weapon;
  const fire=ctx.throne(weapon,basic);
  if(!index) for(const wall of barrierTargets(p,obstacles(s),range,true)){
    damageBarrier(s,wall,emit);
    fire?.({x:wall.x,y:wall.y+25});
  }
  if(missRate(p) && random()<missRate(p)) return;
  const foes=ctx.targets(range);
  if(!foes.length){
    // 空揮只派遣武器，不建立敵人、傷害或命中記錄。
    if(basic && !index && fire && !m.throne.sides)
      royalDispatch(m,p,courtSeat(p),courtRig(p,m).lift,weapon,{x:p.x+p.dir*Math.min(range,118),y:p.y},true);
    return;
  }
  const focused=weapon===5 && k!=='nrRain'|| k==='nrMark'||k==='nrBlink';
  const power=heroAttackPower(p)*raidPower(p)*(b.nrArmor?1.8:1)*(b.nrClone?(awake?4:1.9):1)*
    (sp.nrBond?1+Math.min(.5,soulCount(p.legion)*.005):1)*(awake&&!basic?3:1);
  p.dir=Math.sign(foes[0].x-p.x)||p.dir;
  for(const o of focused?foes.slice(0,1):foes) {
    const loss=deal(o,power*w.scale*(k==='nrHarvest'&&o.hp<o.max*.5?2:1)*(k==='nrForge'&&index===7?5:1),k);
    if(!loss) continue;
    if(fire)fire(o);
    else spiritTrace(m,p.x,p.y-17,o,weapon);
    if(k==='nrDrain' || weapon===1 && sp.nrReap) necroMP(p,k==='nrDrain'?reaperMana(p)*.06:4);
    if(k==='nrChain') p.hp=Math.min(p.max,p.hp+p.max*.008);
    if(s.duel || o.duel || o.kind==='king' || o.hp<=0) continue;
    if(weapon===2) o.knock=210*p.dir;
    if(k==='nrQuake') o.vy=-260;
    if(k==='nrPull') o.x=p.x+Math.sign(o.x-p.x)*25;
    if(weapon===4 || k==='nrJudge' || k==='nrKneel') o.ice=Math.max(o.ice||0,k==='nrKneel'?3:.33);
  }
}
function advanceAbyss(ctx) {
  const {m,emit}=ctx,e=m.end,age=m.t-e.start;
  if(e.wave<5 && age>=1.42+e.wave*.37) {
    if(e.wave===4) e.total+=legionStrike(ctx,'nrEnd',5);
    e.total+=legionStrike(ctx,'nrEnd',e.wave++);
    emit('lowKey');
  }
  if(age>=3.62 && !e.done) {
    e.done=true;
    const fire=ctx.throne(6);
    for(const o of ctx.targets(Infinity))if(ctx.deal(o,e.total*10,'nrEnd'))fire?.(o);
    emit('break','萬界歸墟 · '+Math.round(e.total*10).toLocaleString('zh-TW'));
  }
  if(age>=4.5) {m.end=null;delete m.b.end;}
}
export function reaperUpdate(ctx,held,art) {
  const {p,m,s,sp,emit,random}=ctx;
  if(p.mirror || p.guild || s.duel?.result) return;
  if(m.end){
    advanceAbyss(ctx);
    if(m.flights)advanceRack(m,p,()=>courtRig(p,m).lift,ctx.dt);
    return;
  }
  if(sp.nrFear) for(const o of m.field.enemies) {
    if(!s.duel && !o.big && !m.fear.has(o) && (o.tier??0)<reaperTier(p) && Math.abs(o.x-p.x)<170) {
      m.fear.add(o);if(random()<.35) o.ice=1.2;
    }
  }
  if(!p.carry && held && !art && !p.swing) {
    const d=reaperBasic(p);
    p.swing=d.tempo/(martialTempo(p)*raidTempo(p));p.combo=1-p.combo;emit('swing');
    m.cast=courtSeat(p)?null:{at:m.t,k:'basic',weapon:p.legion.weapon};
    m.waves.push({k:'basic',weapon:p.legion.weapon,next:m.t,range:d.range,index:0,count:p.legion.weapon?1:2,scale:d.scale,interval:.068});
  }
  if(royalHeart(p) && !p.carry && m.t>=m.auto && ctx.targets(350).length) {
    const n=m.weapon++%7,d=reaperArts[weaponMagic[n]];
    m.auto=m.t+.6;
    m.waves.push({k:sp.nrInfinity?d.key:'auto',weapon:n,next:m.t,range:Math.max(350,d.range),index:0,
      count:sp.nrInfinity?d.hits:1,scale:sp.nrInfinity?d.scale:1,interval:.1});
  }
  m.waves=m.waves.filter(w=>{
    if(w.next<=m.t+1e-8) {reaperPulse(ctx,w);w.index++;w.next+=w.interval;}
    return w.index<w.count;
  });
  if(m.flights)advanceRack(m,p,()=>courtRig(p,m).lift,ctx.dt);
  sovereignStrike(ctx);
  if(m.command || m.next<=m.t) {
    m.next=m.t+.12;legionStrike(ctx,m.command);m.command='';
  }
}

// 只有實際揮劍才消耗 MP。首領招式按種類輪替，兩份相同契約不會增加施法次數。
function sovereignStrike(ctx){
  const {p,m,targets,deal}=ctx;
  if(courtSeat(p)!==4 || m.t<(m.swordAt||0) || p.legion.mp<30)return;
  const enemies=targets(202,180).filter(o=>!o.practice);
  if(!enemies.length)return;
  const v=courtStats(p.legion);
  m.swordAt=m.t+Math.max(.48,1.45/(1+v.speed/500));
  m.sword=m.t;m.swordDir=Math.sign(enemies[0].x-p.x)||p.dir;
  p.legion.mp-=30;
  const index=m.courtTurn??0;
  const skill=v.spells.length && index%3===2?v.spells[Math.floor(index/3)%v.spells.length]:null;
  m.courtTurn=index+1;
  for(const o of enemies){
    const label=skill?.move.name||'冥界巨劍';
    deal(o,Math.max(1,v.atk+(skill?.power||0))*raidPower(p),'sovereign',true);
    spiritTrace(m,p.x,p.y-70,o,6,label);
  }
}
