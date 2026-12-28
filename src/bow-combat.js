import { huntRelease, mirrorTempo } from './bow-resonance.js';
import { bowArts, arrowScale } from './bow-data.js';
import { bowScene, bowTarget, bowPerfect, bowCost, bowUpkeep } from './bow-state.js';
import { bowEnemies, bowLock, bowTrace, shootBow, bowBasicStep, mirrorHunt } from './bow-shot.js';
import { markSuns, advanceSuns, advanceBurns } from './bow-sun.js';
import { heroAttackPower } from './attack-power.js';
import { raidPower } from './raid-gear.js';
import { area } from './regions.js';
import { obstacles, edges, bound, inside, sealed } from './physics.js';
import { damageBarrier } from './barriers.js';
import { BASE } from './data.js';

function bowMove(ctx,x) {
  const {s,p}=ctx;
  let [lo,hi]=edges(s);
  for(const w of obstacles(s)) if(p.y>BASE-w.h) {
    if(w.x>p.x) hi=Math.min(hi,w.x-w.w/2);
    else lo=Math.max(lo,w.x+w.w/2+13);
  }
  p.x=bound(x,lo+22,hi-9);
}
function retrieve(ctx,list,focus) {
  const {m,p,damage}=ctx;
  const power=heroAttackPower(p)*arrowScale*raidPower(p);
  let pool=0;
  const totals=new Map();
  for(const o of list) {
    const t=bowTarget(m,o),n=t.stuck;
    if(!n) continue;
    if(focus) huntRelease(ctx,o);
    pool+=n;t.stuck=p.bow.sp.starRenew?Math.floor(n*.2):0;
    if(t.charged) t.charged=Math.min(t.stuck,t.charged);
    bowTrace(m,o.x,o.y-20,p.x,p.y-20,'back',n);
    for(const target of list) if((target.x-o.x)*(target.x-p.x)<=0)
      totals.set(target,(totals.get(target)||0)+n);
  }
  if(focus) {
    totals.set(focus,(totals.get(focus)||0)+pool*3);
    bowTrace(m,p.x,p.y-20,focus.x,focus.y-20,'pierce',pool);
  }
  for(const [target,n] of totals) damage(target,n*power,false);
}
function castBow(ctx,key) {
  const {p,m,s,i,hostiles}=ctx,b=p.bow,sp=b.sp;
  const spec=bowArts[key],why=bowCost(p,key);
  if(why) return why;
  if(p.guild) return '請離開公會再使用弓術';
  const list=hostiles(),direction=i.axis||p.dir;
  if(key==='sunShot' && (!list.length || m.sun)) return '需要可標記的敵人';
  if(key==='hunterMark' && !bowLock(ctx)[0]) return '射程內沒有可鎖定的敵人';
  if(key==='skyStep' && (p.grounded || m.jumped || s.duel?.room?.root>0)) return '在空中使用踏空';
  if(key==='mirrorSwap' && !m.clones) return '先召出幻影';
  if(['allArrows','recallArrows'].includes(key) && !list.some(o=>m.targets.get(o)?.stuck)) return '先射箭累積留矢';
  if(['skyStep','bowStep','vaultShot','voidHop','mirrorSwap','skyRain'].includes(key) && (s.duel?.room?.root>0 || p.ice>0)) return '無法移動';
  b.mp-=spec.mp;
  const fire=(n,scale,opt)=>shootBow(ctx,n,scale,opt);
  const salvo=(waves,gap,n,scale,opt={})=>{
    for(let j=0;j<waves;j++) m.queue.push({time:m.seconds+j*gap,n,scale:key==='sevenStars'?scale*(j+1):scale,opt});
  };
  switch(key) {
    case 'trio':fire(sp.nineShot?9:3,1.25);break;
    case 'drawBow':case 'starPierce':{
      const perfect=bowPerfect(m.charge),pierce=key==='starPierce',cost=pierce?Math.min(500,b.intent):0;
      b.intent-=cost;
      const scale=(pierce?25+cost:3)*(1+Math.min(1,m.charge/.55))*(perfect && sp.fullDraw?1.5:1);
      fire(1,scale,{pierce:true,global:pierce||sp.cloudShot,snipe:perfect});break;
    }
    case 'vaultShot':
      p.vy=-250;p.grounded=false;p.vx=-p.dir*330;m.dodge=.32;
      fire(3,1.4);m.vaults=(m.vaults||0)+1;break;
    case 'shaftRain':salvo(3,.19,3,.8,{rain:true,area:true});break;
    case 'recallArrows':case 'allArrows':
      retrieve(ctx,list,key==='allArrows'?bowLock(ctx,Infinity,true)[0]||list[0]:null);break;
    case 'bowStep':bowMove(ctx,p.x+direction*102);m.dodge=.2;fire(4,1);break;
    case 'bowRush':m.rush=!m.rush;break;
    case 'pierceBow':fire(1,5,{pierce:true,armor:true});break;
    case 'weakShot':fire(1,7,{snipe:true});break;
    case 'skyStep':p.vy=-395;p.vx=direction*195;m.jumped=true;break;
    case 'skyRain':p.vy=-350;p.grounded=false;m.buff.float=1.25;salvo(8,.14,3,1,{area:true});break;
    case 'hunterMark':m.mark=m.pinned=m.lock;m.buff.mark=10;break;
    case 'trueAim':m.buff.trueAim=8;break;
    case 'soulVolley':salvo(6,.14,3,1.2);break;
    case 'bowClones':case 'twelveBows':
      m.twelve=key==='twelveBows';
      m.clones=m.twelve?12:sp.voidClones?8:sp.starClones?5:sp.moreClones?3:2;
      m.buff.clones=m.twelve?30:15;
      if(m.twelve) m.huntAt=m.seconds+mirrorTempo;
      break;
    case 'mirrorSwap':{
      // 選擇移動方向最遠的幻影，換位後讓該幻影短暫留在原地。
      m.swapX=p.x;m.swapIndex=0;
      let dx=-Infinity;
      for(let j=0;j<m.clones;j++) {
        const offset=Math.cos(j*2*Math.PI/m.clones+m.seconds*.32)*82;
        if(offset*direction>dx) {dx=offset*direction;m.swapIndex=j;}
      }
      bowMove(ctx,p.x+direction*dx);m.dodge=.4;m.buff.swap=.5;break;
    }
    case 'crossBow':fire(8,2,{kind:'cross'});break;
    case 'galeStream':salvo(32,.125,4,1);break;
    case 'heartVolley':b.intent-=60;fire(60,1.25);break;
    case 'bowLimit':m.limit=!m.limit;m.drain=0;break;
    case 'sevenStars':salvo(7,.11,1,2,{kind:'star'});break;
    case 'starFallBow':salvo(6,.28,6,1,{global:true,area:true,rain:true});break;
    case 'starOrbit':m.buff.orbit=10;m.orbitAt=0;break;
    case 'voidHop':m.ghostX=p.x;m.buff.ghost=4;bowMove(ctx,p.x+direction*145);m.dodge=.25;break;
    case 'voidGate':m.buff.gate=8;break;
    case 'voidSeal':
      for(const o of list) {
        if(o.big) bowTarget(m,o).seal=5;
        else o.ice=3;
      }
      break;
    case 'skyDomain':m.buff.domain=12;salvo(48,.25,4,1.1,{area:true,global:true,kind:'domain'});break;
    case 'sunShot':markSuns(p,m,list);break;
  }
  return '';
}
export function bowContext(s,i,dt,emit,random,hit) {
  const p=s.hero,field=area(s.floor),m=bowScene(p,field);
  const hostileBlocks=()=>field.blocks.filter(o=>o.hp>0 && !o.door && (s.floor.room>=0 || !sealed(s) || inside(o)===inside(p)));
  const hostiles=()=>bowEnemies(s,field);
  // 可拆障礙物也可被射日標記，門、家具、戰利品及友方角色均不參與。
  const all=()=>p.guild || s.duel?hostiles():[...hostiles(),...hostileBlocks()];
  const damage=(o,n,critical,source='hero',authority='')=>{
    if(o.hp<=0 || n<=0) return;
    if(field.blocks.includes(o)) {
      damageBarrier(s,{block:o,x:o.x,y:BASE-o.h/2},emit,null,n);
    } else return hit(o,n,null,source,critical,authority);
  };
  const ctx={s,p,m,i,emit,random,hostiles,damage};
  const sunCtx={...ctx,hostiles:all};
  ctx.castBow=k=>castBow(k==='sunShot'?sunCtx:ctx,k);
  m.seconds+=dt;
  for(const k of Object.keys(m.buff)) if((m.buff[k]-=dt)<=1e-8) delete m.buff[k];
  if(!m.buff.clones) m.clones=0;
  if(!m.buff.mark) m.mark=null;
  if(p.grounded) m.jumped=false;
  for(const k of ['sound','dodge']) m[k]=Math.max(0,(m[k]||0)-dt);
  for(const [o,t] of m.targets) {
    if(!o.hp || !field.enemies.includes(o)) m.targets.delete(o);
    else {t.armor-=dt;t.seal-=dt;}
  }
  m.arrows=m.arrows.filter(v=>(v.life-=dt)>0);
  if(m.huntFlashes) m.huntFlashes=m.huntFlashes.filter(f=>m.seconds-f.at<.48);
  advanceSuns(sunCtx,dt);advanceBurns(sunCtx);
  return ctx;
}
export function bowUpdate(ctx,held,dt,keys) {
  const {p,m}=ctx;
  bowUpkeep(p,dt,keys);
  mirrorHunt(ctx);
  if(m.buff.orbit && m.orbitAt<=m.seconds && bowLock(ctx,250,true).length) {
    shootBow(ctx,2,1.4,{kind:'star'});m.orbitAt=m.seconds+.35;
  }
  m.queue=m.queue.filter(v=>{
    if(v.time>m.seconds+1e-8) return true;
    shootBow(ctx,v.n,v.scale,v.opt);return false;
  });
  if(!p.career.timers.vaultShot && m.vaults>=3) m.vaults=0;
  bowBasicStep(ctx,held,dt);
}
