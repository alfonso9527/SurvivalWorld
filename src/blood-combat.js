import { BASE } from './data.js';
import { area } from './regions.js';
import { obstacles, edges, sealed, inside, bound } from './physics.js';
import { barrierTargets, damageBarrier } from './barriers.js';
import { luckyRoll, criticalFactor } from './luck.js';
import { missRate } from './health.js';
import { martialTempo } from './combat-attributes.js';
import { raidTempo } from './raid-gear.js';
import { bloodArts, bloodBasic } from './blood-data.js';
import { addBlood, bloodAmount, bloodScene, bloodSnapshot, bloodCost, bloodFee, bloodHeal, bloodTransfer, bloodCreations, tickBlood } from './blood-state.js';

function bloodMove(ctx,x) {
  const {s,p}=ctx;
  if(s.duel?.room?.root || p.ice || !s.duel && inside(p) && p.y<BASE-48) return;
  let [l,r]=edges(s);
  l+=22;r-=9;
  for(const w of obstacles(s)) {
    if(w.x>p.x) r=Math.min(r,w.x-w.w/2-9);
    else l=Math.max(l,w.x+w.w/2+9);
  }
  if(l<=r) {p.x=bound(x,l,r);p.vx=0;}
}
function bloodTargets(ctx,wave) {
  const {s,p,m}=ctx,{range,key,x}=wave,whole=range===Infinity;
  const walls=whole?[]:obstacles(s);
  const list=m.field.enemies.filter(o=>o.hp>0 && (s.duel || m.field!==s.floor || !sealed(s) || inside(o)===inside(p)) &&
    (whole || Math.abs(o.x-(x??p.x))<=range && Math.abs(o.y-p.y)<(m.buff.bnFlight?210:98) &&
      !walls.some(w=>(w.x-p.x)*(w.x-o.x)<0)));
  const sp=p.blood.sp;
  const lock=key==='bnBite'||key==='bnRush';
  list.sort((a,b)=>lock && sp.bnScent?a.hp/a.max-b.hp/b.max:Math.abs(a.x-p.x)-Math.abs(b.x-p.x));
  if(key==='basic' && !sp.bnAbyss || key==='bnBite' && !sp.bnFeast || ['bnRush','bnArms','bnPuppet'].includes(key)) return list.slice(0,1);
  return list;
}
function bloodPulse(ctx,wave) {
  const {p,m,hit,random,emit,s}=ctx,sp=p.blood.sp;
  const {key,shot,scale,range,copies}=wave;
  const moon=key==='bnMoon',last=moon && wave.index===12;
  const targets=bloodTargets(ctx,wave);
  if(moon) {m.beat=wave.index+1;m.beatTime=m.clock;emit(last?'bloodSnap':'bloodBeat');}
  if(!wave.index || moon) {
    for(const wall of barrierTargets(p,obstacles(s),range,true)) damageBarrier(s,wall,emit);
  }
  if(!wave.index && targets.length && !moon) {
    const foe=targets[0];
    p.dir=Math.sign(foe.x-p.x)||p.dir;
    if(key==='bnBite' || key==='bnRush') bloodMove(ctx,foe.x-27*p.dir);
  }
  const multi=sp.bnBanquet && targets.length>1?1.5:1;
  for(const o of targets) {
    const critical=luckyRoll(p,'critical',random),bleeding=m.marks.has(o);
    const bonus=(critical?criticalFactor:1)*(bleeding && sp.bnSense && !moon?1.25:1)*
      (bleeding && key==='bnBurst'?2:1)*(sp.bnHunt && o.hp<o.max*.5 && !moon?1.3:1)*
      (key==='bnScythe' && o.hp<o.max*.3?3:1);
    const amount=shot.power*shot.bonus*(last?100:scale)*bonus*(copies?4:1);
    const before=o.hp;
    const applied=hit(o,amount,null,'hero',critical);
    if(!(applied>0) && o.hp>=before) continue;
    bloodHeal(p,shot,multi*(key==='bnBite'?4:key==='bnDrain'?6:1));
    if(o.hp>0 && sp.bnBleed && !moon) {
      m.marks.set(o,{power:shot.power,left:3,next:m.marks.get(o)?.next??m.clock+1});
    }
    if(!o.big && !o.duel && !s.duel && (key==='bnChain' || key==='bnReverse')) o.ice=key==='bnChain'?.66:.22;
    if(m.trails.length>=48) m.trails.shift();
    m.trails.push({key,x:p.x,y:p.y-20,to:o.x,ty:o.y-23,left:.31,index:wave.index,weapon:m.weapon});
  }
  wave.index++;
}
function bloodAttack(ctx,key,d,price) {
  const {p,m,emit,random}=ctx,sp=p.blood.sp,b=m.buff;
  const moon=key==='bnMoon',auto=key==='bnArms' || key==='bnPuppet';
  // 當次攻擊只讀取一次出手前的血池。多段共用出手值，獨立的神兵追擊另行結算。
  const shot=bloodSnapshot(p,ctx.night || moon);
  addBlood(p,-price);
  if(!auto) {
    if(key==='basic') m.gesture={key,at:m.clock};
    p.swing=.19;p.combo=1-p.combo;emit('swing');
  }
  if(missRate(p) && random()<missRate(p)) {emit('note','MISS · 長期缺眠');return;}
  const hits=key==='bnEdge' && sp.bnTriple?3:key==='bnStorm' && sp.bnStormUp?24:d.hits;
  const range=key==='bnSea' && sp.bnOcean?Infinity:d.range;
  const interval=moon?.26:['bnSea','bnDomain','bnRealm'].includes(key)?1:key==='bnChain'?.6:key==='bnReverse'?.15:.065;
  const wave={key,range,shot,hits,interval,scale:d.scale,index:0,next:m.clock+(moon?.5:0),
    copies:!!b.bnCopies && !moon && !auto && interval<1,x:key==='bnSea'?p.x:undefined};
  if(moon) {
    m.moon={start:m.clock,shot};m.beat=0;m.beatTime=-1;
    emit('note','血月降臨 · '+Math.round(shot.power).toLocaleString('zh-TW')+' 攻擊力');
  }
  m.waves.push(wave);
}
function bloodCast(ctx,key) {
  if(ctx.p.guild) return '請離開公會再出招';
  const {p,m}=ctx,d=bloodArts[key],b=m.buff,sp=p.blood.sp;
  const reason=bloodCost(p,key);
  if(reason) return reason;
  if(key==='bnMoon' && !bloodTargets(ctx,d).length) return '場上沒有敵人';
  m.gesture={key,at:m.clock};
  if(key==='bnGive' || key==='bnTake') {bloodTransfer(p,key==='bnGive');return;}
  const price=bloodFee(p,d.price);
  if(d.range) {
    if(key==='bnRealm') b.bnRealm=15;
    bloodAttack(ctx,key,d,price);return;
  }
  addBlood(p,-price);
  if(key==='bnSacrifice') bloodTransfer(p,true,true);
  if(key==='bnStep') {
    bloodMove(ctx,p.x+145*(ctx.i.axis||p.dir));b.dodge=.36;
    m.blink=sp.bnBlink?(m.blink+1)%3:0;
    return;
  }
  if(key==='bnGather') {
    addBlood(p,bloodCreations(b)*p.max*.5);
    delete b.bnCopies;delete b.bnArms;delete b.bnPuppet;return;
  }
  if(key==='bnWall') m.shield=.4*p.max;
  if(key==='bnPuppet') delete b.remains;
  b[key]=({bnWall:10,bnFlight:sp.bnWings?12:8,bnMist:3,bnSacrifice:8,bnFury:10,bnAncestor:30})[key]??15;
}
export function bloodContext(s,i,dt,emit,random,hit) {
  const p=s.hero,m=bloodScene(p,area(s.floor));
  tickBlood(p,m,dt);
  const night=!!m.moon || (s.duel?.raid?[0,5].includes(s.duel.tier):s.floor.world?.id==='twilight' && !s.floor.exploration?.step);
  const ctx={s,p,m,i,dt,emit,random,hit,night};
  ctx.castBlood=k=>bloodCast(ctx,k);
  const b=m.buff;
  if(!p.guild && !p.carry && !s.duel?.result && !m.moon && (i.giveBlood || i.takeBlood)) {
    const key=i.giveBlood?'bnGive':'bnTake';
    if(!p.career.timers[key] && bloodTransfer(p,!!i.giveBlood)) {
      p.career.timers[key]=.18;m.gesture={key,at:m.clock};
    }
  }
  if(!p.carry && !s.duel?.room?.root && !p.ice && (b.bnFlight || b.bnMist)) {
    p.jumpBuffer=0;
    const gravity=s.floor.theme===2 || s.floor.float>0?630:985;
    p.vy=(i.down?165:i.jumpHeld && p.y>BASE-180?-165:0)-dt*gravity;
    if(p.vy<0) p.grounded=false;
  }
  ctx.speed=b.bnFury || b.bnFlight && p.blood.sp.bnWings?1.4:1;
  return ctx;
}
export function bloodUpdate(ctx,held,art) {
  const {s,p,m,emit,hit,night}=ctx,b=m.buff;
  if(p.guild || s.duel?.result) {
    m.waves=[];m.marks.clear();m.moon=null;
    return;
  }
  if(m.moon && m.beat===13 && m.clock-m.beatTime>.65) m.moon=null;
  for(const [o,mark] of m.marks) {
    if(o.hp<=0 || !m.field.enemies.includes(o)) {m.marks.delete(o);continue;}
    if(mark.next<=m.clock && (s.duel || m.field!==s.floor || !sealed(s) || inside(p)===inside(o))) {
      hit(o,mark.power*.3,null,'status',false);
      mark.next+=1;
      if(!--mark.left) m.marks.delete(o);
    }
  }
  if(!p.carry && !m.moon) {
    for(const key of ['bnArms','bnPuppet']) if(b[key] && !(m[key]>m.clock)) {
      const arms=key==='bnArms',price=bloodFee(p,arms?2:1);
      const d={key,range:arms?Infinity:430,hits:1,scale:arms?3:2};
      if(bloodAmount(p)>=price && bloodTargets(ctx,d).length) {
        if(arms) m.weapon=(m.weapon+1)%5;
        bloodAttack(ctx,key,d,price);m[key]=m.clock+(arms?.24:1);
      }
    }
    if(held && !art && !p.swing) {
      if(bloodAmount(p)<1) {
        if(!b.empty) {emit('note','血池已空 · 按住 1 獻血');b.empty=1.5;}
      } else {
        bloodAttack(ctx,'basic',bloodBasic(p),1);
        p.swing=.32/(martialTempo(p)*raidTempo(p)*(1+.03*m.stack)*(b.bnFury?2:1)*(night && p.blood.sp.bnNight?1.3:1));
      }
    }
  }
  m.waves=m.waves.filter(w=>{
    while(w.index<w.hits && w.next<=m.clock+1e-9) {bloodPulse(ctx,w);w.next+=w.interval;}
    return w.index<w.hits;
  });
}
