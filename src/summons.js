import { saddlePulse } from './cavalry.js';
import { raidPower } from './raid-gear.js';
import { barrierTargets } from './barriers.js';
import { soulCapacity, learned, spiritList, spiritBaseAttack, spiritAttackScale } from './contract-data.js';
import { sustain, maxSpirit, activeUnits, hasUnit, bonusOf, maxMana, baseSpiritStats } from './contract.js';
import { encounterRange, visibleEnemies, spiritTurn, pulsePack, elementHit } from './spirit-ai.js';

export const spiritTiming={interval:.9,cooldown:5,basic:.15,skill:.3};
export const spiritDamage=(tier,special,rally=false)=>spiritBaseAttack(tier)*spiritAttackScale*(special?2:1)*(rally?2:1);
export function packEncounter(p,enemies,walls,limits,damage,hitBarrier) {
  const a=p.pack,{left,right,foes}=visibleEnemies(p,enemies,walls,limits);
  // 所有連鎖、持續傷害與指令均經同一擊倒出口。先扣血再追擊，避免重入重複結算。
  function hit(m,amount,cue,source='hero',critical=false,authority='') {
    if(m.hp<=0||amount<=0) return;
    const focused=a.focus&&m.marked;
    if(authority!=='percent') {
      const scale=1+(focused?.25:0)+(focused&&learned(p,'deathMark')?.2:0)+(m.exposed?.2:0)+(m.dragon||0)*.04;
      if(learned(p,'inscribe')&&cue) m.seal=Math.min(4+learned(p,'inscribe')*2,(m.seal||0)+1);
      amount=Math.max(1,Math.round(amount*scale))*raidPower(p);
    }
    damage(m,amount,cue,source,critical,authority);
    if(m.hp>0) return;
    if(learned(p,'reservoir')) a.souls=Math.min(soulCapacity,a.souls+(m.big?5:1)*(1+learned(p,'harvest')));
    if(learned(p,'feast')) {a.feast=Math.min(learned(p,'feast')*3,a.feast+1);a.buff.feast=7;}
    const blast=focused&&learned(p,'deathMark');
    if(focused) {
      const next=foes.find(v=>v.hp>0);
      if(next&&learned(p,'pursuit')) next.marked=true;
      else a.focus=0;
    }
    if(m.fire||blast) for(const v of foes) if(v.hp>0 && Math.abs(v.x-m.x)<96) {
      if(m.fire) v.fire=Math.max(1,v.fire||0);
      hit(v,(m.fire?5:0)+(blast?7:0),null,'status');
    }
  }
  const barriers=hitBarrier?barrierTargets(p,walls,encounterRange,true):[];
  return {p,left,right,foes,hit,damage,barriers,hitBarrier};
}
export function boltHit(ctx,m,amount,shot,critical=false) {
  const {p,foes,hit}=ctx,a=p.pack;
  const mult=1+.08*bonusOf(p,2)+.04*bonusOf(p,10)+.02*learned(p,'lord')*(a.tier+1)+(a.buff.power?.35:0)+(a.buff.divine?.2:0);
  hit(m,(amount+bonusOf(p,0))*mult,shot,'hero',critical);
  if(bonusOf(p,5)) p.hp=Math.min(p.max,p.hp+bonusOf(p,5)*(p.recoveryScale??1));
  if(!learned(p,'chainBolt')) return;
  a.mp=Math.min(maxMana(p),a.mp+2);
  const chain=foes.filter(v=>v!==m&&v.hp>0&&Math.abs(v.x-m.x)<145).slice(0,learned(p,'thunderBolt')?5:2);
  for(const v of [m,...chain]) {
    if(v!==m) hit(v,amount*.8,null,'hero',critical);
    if(learned(p,'prismBolt')) elementHit(p,v,a.element,foes,hit);
    if(learned(p,'echoBolt')) hit(v,activeUnits(p).filter(u=>Math.abs(v.x-p.x-u.dx)<120).length,null,'spirit');
    if(learned(p,'thunderBolt')) hit(v,amount*2,null,'hero',critical);
  }
}
export function updatePack(ctx,dt,emit,random) {
  const {p,foes,hit}=ctx,a=p.pack,b=a.buff;
  const tick=(n,speed=1)=>Math.max(0,n-dt*speed);
  a.focus=tick(a.focus);a.rally=tick(a.rally);
  if(hasUnit(p,4)) {
    a.cycle+=dt;
    if(a.cycle>=35) {a.cycle=0;a.shield=Math.max(a.shield,18);}
  }
  if(hasUnit(p,6)) a.phase=(a.phase+dt)%24;
  if(learned(p,'divine') && a.units.some(u=>u.out&&u.awake)) b.divine=1;
  for(const k of Object.keys(b)) {
    b[k]=tick(b[k]);
    if(b[k]) continue;
    if(k==='avatar') a.avatar=null;
    if(k==='feast') a.feast=0;
    if(k.startsWith('legacy')) {
      const old=a.units[Number(k.slice(6))];
      if(old&&!old.hp) old.hp=maxSpirit(p,old);
    }
    delete b[k];
  }
  sustain(p,dt,emit);
  for(const m of foes) {
    for(const k of ['weakness','exposed','burn']) if(m[k]) m[k]=tick(m[k]);
    if(m.retaliate) {m.retaliate=false;hit(m,6,null,'spirit');}
    if(!a.focus) m.marked=false;
  }
  if(a.focus&&!foes.some(m=>m.marked&&m.hp>0)) a.focus=0;
  a.clock+=dt;
  if(a.clock>=1) {a.clock-=1;saddlePulse(ctx);pulsePack(p,foes,hit,emit);}
  for(const u of a.avatar?[...a.units,a.avatar]:a.units) {
    if(u.egg) {
      u.egg=tick(u.egg);
      if(!u.egg) {
        u.lives++;u.hp=maxSpirit(p,u);u.revived=4;
        u.out=a.active=true;
        emit('note','鳳凰涅槃 · 第 '+u.lives+' 次');
      }
    }
    for(const k of ['flash','attack','awake','fed','form','passive','guard','revived','slow']) if(u[k]) u[k]=tick(u[k]);
    if(!u.guard) u.shield=0;
    const rate=baseSpiritStats(p,u).recovery*(b.overload?1.8:1)*(b.free?2:a.rally?1.25:1)*(u.id===7&&b.thunder?1.5:1)*(u.awake?1.4:1);
    for(const k of ['skill','second','third']) u[k]=tick(u[k],rate);
    if(u.out&&u.hp) spiritTurn({...ctx,emit,dt,random},u);
  }
}
