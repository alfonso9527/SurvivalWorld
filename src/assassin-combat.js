import { BASE } from './data.js';
import { area } from './regions.js';
import { obstacles, edges, inside, sealed, bound } from './physics.js';
import { barrierTargets, damageBarrier } from './barriers.js';
import { missRate } from './health.js';
import { martialTempo, martialMana } from './combat-attributes.js';
import { raidTempo } from './raid-gear.js';
import { assassinArts, assassinBasic, intentLimit } from './assassin-data.js';
import { shadowScene, tickShadows, shadowMark, shadeCount, shadowCost } from './assassin-state.js';
import { shadowPower, shadowTrail, shadowDamage, shadowEffects, shadowVolley, shadowStrike, breakVeil } from './assassin-hits.js';
import { openDeathList, advanceDeathList } from './death-list.js';

// 瞬移只走當前房間的可行走範圍，不越過路障、艙門或定身效果。
function shadowMove(ctx,x) {
  const {p,s,m}=ctx;
  let [lo,hi]=edges(s);
  lo+=22;hi-=9;
  for(const w of obstacles(s)) {
    if(w.x>p.x) hi=Math.min(hi,w.x-w.w/2-9);
    else lo=Math.max(lo,w.x+w.w/2+9);
  }
  if(s.duel?.room?.root || p.ice || lo>hi || !s.duel && s.floor.room<0 && inside(p) && p.y<BASE-48) return;
  const to=bound(x,lo,hi);
  if(Math.abs(to-p.x)>6) shadowTrail(m,p.x,p.y,to,p.y,'step');
  p.vx=0;p.x=to;
}
function shadowBehind(ctx,o) {
  const p=ctx.p;
  shadowMove(ctx,o.x-28*o.dir);
  p.dir=Math.sign(o.x-p.x)||p.dir;
}
function shadowQueue(ctx,n,gap,fn) {
  fn(0);
  for(let j=1;j<n;j++) ctx.m.queue.push({at:ctx.m.clock+j*gap,run:fn,index:j});
}
function shadowAttack(ctx,key,list) {
  const {p,m,emit,random}=ctx,a=p.assassin,sp=a.sp,b=m.buff,o=list[0];
  const open=breakVeil(m),opts={open};
  p.swing=.18;p.combo=1-p.combo;
  emit('swing');
  if(missRate(p) && random()<missRate(p)) {emit('note','MISS · 長期缺眠');return;}
  if(!o) {
    for(const wall of barrierTargets(p,obstacles(ctx.s),assassinBasic(p).range,key==='knifeDance'))
      damageBarrier(ctx.s,wall,emit);
    return;
  }
  const strike=(target,n,power,opt=opts)=>shadowVolley(ctx,target,n,power,opt);
  const refund=()=>{a.mp=Math.min(martialMana(p),a.mp+assassinArts[key].mp);};
  switch(key) {
    case 'ambush':
      shadowBehind(ctx,o);strike(o,2,1.5);
      if(o.hp<=0 && sp.ambushPlus) refund();
      break;
    case 'knifeDance':{
      const n=sp.dance100?100:sp.dance16?16:8;
      for(const enemy of list) strike(enemy,n,.6);break;
    }
    case 'throat':{
      const tag=shadowMark(m,o);
      Object.assign(tag,{next:1,bleed:4,bleedPower:shadowPower(p,m)*1.5});
      strike(o,2,2);break;
    }
    case 'lunge':{
      const x=p.x;
      shadowMove(ctx,x+p.dir*170);
      for(const enemy of list) if((enemy.x-x)*(enemy.x-p.x)<=0) strike(enemy,3,1.4);
      break;
    }
    case 'chainKill':case 'blinkChain':case 'huntSoul':{
      const chain=key==='chainKill',visited=new Set();
      const sequence=()=>{
        const enemy=key==='huntSoul'?o:ctx.targets(310).find(v=>!chain || !visited.has(v));
        if(!enemy || enemy.hp<=0 || !ctx.allowed(enemy) || !ctx.clear(enemy)) return;
        visited.add(enemy);
        shadowBehind(ctx,enemy);strike(enemy,chain?2:1,chain?2:1.25);
        p.swing=.12;p.combo=1-p.combo;
      };
      shadowQueue(ctx,chain?5:12,.09,sequence);break;
    }
    case 'pincer':strike(o,6,1.5,{open,back:true});break;
    case 'detonate':
      for(const enemy of list) {
        const tag=shadowMark(m,enemy),n=tag.count;tag.count=0;
        shadowDamage(ctx,enemy,shadowPower(p,m)*n*2*(open?2:1),true);
        shadowTrail(m,p.x,p.y,enemy.x,enemy.y-20,'back',n);
      }
      break;
    case 'bloodCut':strike(o,30,1.2);break;
    case 'reap':{
      let paid=false;
      for(const enemy of list) {
        if(enemy.hp>enemy.max*.25) continue;
        if(enemy.big || enemy.duel || ctx.s.duel) {
          if(sp.reaperEye) shadowDamage(ctx,enemy,enemy.max*.05,false,'percent');
        } else shadowDamage(ctx,enemy,enemy.hp,true);
        if(!paid && enemy.hp<=0 && sp.chainReap) {refund();paid=true;}
      }
      break;
    }
    case 'sixSides':case 'shadowSwarm':{
      const n=key==='sixSides'?60:shadeCount(m)*100;
      shadowStrike(ctx,o,n,.85,{echo:true,back:true,open});b.encircle=.55;m.focus=o;break;
    }
    case 'lastBreath':{
      const extra=(o.max-o.hp)*.15;
      strike(o,2,2);
      if(o.hp>0) shadowDamage(ctx,o,o.big || o.duel || ctx.s.duel?Math.min(o.max*.03,extra):extra,false,'percent');
      break;
    }
    case 'calamity':
      m.hosts=[...list];b.calamity=12;
      for(const enemy of list) shadowStrike(ctx,enemy,12,1.1,{echo:true,back:true,open});
      break;
    default:
      if(sp.endlessKill) shadowBehind(ctx,o);
      p.dir=Math.sign(o.x-p.x)||p.dir;
      strike(o,sp.endlessKill?4:2,.68);
      a.mp=Math.min(martialMana(p),a.mp+1);
  }
}
function prepareShadow(ctx,key) {
  const {s,m,p}=ctx,a=p.assassin,sp=a.sp,b=m.buff,d=assassinArts[key];
  if(!d || p.guild || s.duel?.result) return '目前無法出招';
  const why=shadowCost(p,key);
  if(why) return why;
  const global=['deathList','detonate','calamity'].includes(key);
  const range=global?Infinity:({knifeDance:110,lunge:170,throat:95,bloodCut:140,reap:185})[key]??310;
  let list=ctx.targets(range,global);
  if(key==='detonate') list=list.filter(o=>m.marks.get(o)?.count);
  if(key==='reap') list=list.filter(o=>o.hp<=o.max*.25 && (sp.reaperEye || !(o.big || o.duel || s.duel)));
  if(key==='lunge') list=list.filter(o=>(o.x-p.x)*p.dir>=0);
  const blocker=['knifeDance','ambush','lunge'].includes(key) && barrierTargets(p,obstacles(s),assassinBasic(p).range,key==='knifeDance').length;
  if(!list.length && !blocker && (d.attack || ['deathList','sentence','deathClock'].includes(key)))
    return key==='detonate'?'需先疊加印記':key==='reap'?'目標生命須低於四分之一':'沒有可攻擊的目標';
  if(['mistStep','switchShade','lunge','ambush','blinkChain','chainKill','huntSoul'].includes(key) && (s.duel?.room?.root || p.ice)) return '定身中';
  // 先由共用施法入口寫入冷卻，再結算攻擊，當招擊殺也能立即刷新。
  ctx.release=()=>{
    a.mp-=d.mp;a.intent-=d.intent;
    if(d.attack) return shadowAttack(ctx,key,list);
    switch(key) {
      case 'veil':case 'unseen':case 'voidVeil':
        b[key]=key==='veil'?5:key==='unseen'?10:4;
        m.guards=sp.longVeil?3:1;m.opener=true;
        for(const o of m.field.enemies) if(!o.duel && !s.duel) o.alert=false;
        break;
      case 'mistStep':shadowMove(ctx,p.x+145*(ctx.i.axis||p.dir));b.dodge=.36;break;
      case 'shade':case 'legion':case 'shade12':
        m.team=m.reserve=key==='shade12'?12:key==='legion'?6:sp.shade3?3:1;
        b.team=key==='shade12'?24:20;delete b.returning;break;
      case 'bloodShade':p.hp-=p.max*.1;m.extras=2;b.bloodShade=20;break;
      case 'switchShade':{
        const pos=shadePosition(p,m,0);
        m.swapX=p.x;shadowMove(ctx,pos.x);b.swap=.75;b.dodge=.35;break;
      }
      case 'mergeShades':
        m.fusion=shadeCount(m);m.team=m.reserve=m.extras=0;m.hosts=[];
        delete b.team;delete b.returning;delete b.calamity;delete b.bloodShade;
        b.mergeShades=10;break;
      case 'sentence':shadowMark(m,list[0]).curse=12;break;
      case 'deathClock':Object.assign(shadowMark(m,list[0]),{before:list[0].hp,timer:5});break;
      case 'deathList':openDeathList(ctx,list);break;
      default:b[key]=({nightRealm:12,deathPact:12,reaperForm:12,nightFall:10,bloodZone:10})[key];
    }
  };
  return '';
}
export function shadePosition(p,m,j) {
  if(m.buff.encircle && m.focus) {
    const a=2*Math.PI*j/shadeCount(m)+m.clock*6;
    return {x:m.focus.x+Math.cos(a)*61,y:m.focus.y-24+Math.sin(a)*32};
  }
  const o=m.hosts[j],index=j-m.hosts.length;
  if(!j && m.buff.swap) return {x:m.swapX,y:p.y};
  if(o) return {x:o.x-o.dir*22,y:o.y};
  const side=index%2===0?-1:1;
  return {x:p.x+side*(index===0?96:26+11*Math.floor(index/2)),y:p.y-4-Math.round(4*Math.sin(m.clock*4+j))};
}
export function assassinContext(s,i,dt,emit,random,hit) {
  const p=s.hero,field=area(s.floor),m=shadowScene(p,field);
  const allowed=o=>s.duel || field!==s.floor || !sealed(s) || inside(p)===inside(o);
  const clear=o=>!obstacles(s).some(w=>(w.x-p.x)*(w.x-o.x)<0);
  const targets=(range,global=false)=>field.enemies.filter(o=>o.hp>0 && allowed(o) &&
    (global || Math.abs(o.x-p.x)<=range && Math.abs(o.y-p.y)<82 && clear(o)))
    .sort((x,y)=>(p.assassin.sp.deathSight?x.hp-y.hp:0) || Math.abs(x.x-p.x)-Math.abs(y.x-p.x));
  const ctx={s,i,p,m,hit,allowed,clear,targets,random,emit};
  ctx.castShadow=key=>prepareShadow(ctx,key);
  tickShadows(p,m,dt);
  if(!p.guild && !s.duel?.result) {
    shadowEffects(ctx,dt);
    advanceDeathList(ctx,dt);
  }
  return ctx;
}
export function assassinUpdate(ctx,held) {
  const {p,m}=ctx,a=p.assassin,sp=a.sp;
  if(p.guild || p.carry || ctx.s.duel?.result) {m.queue=[];return;}
  ctx.release?.();
  m.queue=m.queue.filter(v=>{
    if(v.at>m.clock) return true;
    v.run(v.index);return false;
  });
  if(!held || p.swing || m.list || ctx.release || m.queue.length) return;
  const rate=martialTempo(p)*raidTempo(p)*(1+a.intent/intentLimit(p)+.3*(sp.fastKnives||0)+
    (m.buff.reaperForm?.8:0)+m.fusion*.14);
  shadowAttack(ctx,'',ctx.targets(assassinBasic(p).range));
  p.swing=Math.max(sp.unbound?1/30:1/8,.24/rate);
}
