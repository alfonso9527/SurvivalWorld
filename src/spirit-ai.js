import { saddleUnit } from './cavalry.js';
import { learned, spiritList, dragonPercent } from './contract-data.js';
import { hasUnit, maxSpirit, maxMana, bonusOf, spiritStats, spiritAttack, activeUnits } from './contract.js';
import { contractHeal } from './contract-cast.js';
import { summonRoster } from './summon-data.js';

export const encounterRange=240;
export function visibleEnemies(p,enemies,walls,limits) {
  let left=Math.max(-encounterRange,limits[0]+10-p.x),right=Math.min(encounterRange,limits[1]-10-p.x);
  for(const w of walls) {
    const dx=w.x-p.x;
    if(dx>0) right=Math.min(right,dx-w.w/2-7);
    else left=Math.max(left,dx+w.w/2+7);
  }
  return {left,right,foes:enemies.filter(m=>m.hp>0&&!m.practice&&m.x-p.x>=left&&m.x-p.x<=right&&Math.abs(m.y-p.y)<=(p.pack?.riding && p.pack.saddle>=9?176:56))};
}
function chooseEnemy(p,u,foes) {
  let target=null,best=-Infinity;
  for(const m of foes) {
    if(m.hp<=0) continue;
    if(p.pack.focus && m.marked) return m;
    const d=Math.abs(m.x-p.x-u.dx);
    let score=-d;
    if([2,7,9].includes(u.id)) score+=300*foes.filter(o=>o.hp>0&&Math.abs(m.x-o.x)<80).length;
    if([3,10].includes(u.id)) score+=(m.kind==='king'?2000:m.big?900:0)+m.max;
    if([5,8].includes(u.id)) score-=m.hp/m.max*1500;
    if(score>best) {target=m;best=score;}
  }
  return target;
}
export function elementHit(p,m,e,foes,hit) {
  if(e<0) return;
  const a=p.pack,scale=1+.25*learned(p,'affinity')+(a.infuse&&learned(p,'infuse1')?.5:0)+.15*learned(p,'imbue');
  if(e===0) m.burn=4;
  if(e===1) m.exposed=5;
  if(e===2) {
    const next=foes.find(o=>o!==m&&o.hp>0&&Math.abs(m.x-o.x)<130);
    if(next) hit(next,2*scale);
  }
  if(e===3) a.buff.wind=4;
  if(e===4) contractHeal(p,p,scale);
  if(e===5) m.weakness=5;
  if(e===6) {a.shield=Math.max(a.shield,6*scale);cleansePack(p);}
  hit(m,scale);
}
function cleansePack(p) {
  p.pack.buff.poison=0;
  for(const v of p.pack.units) v.slow=0;
}
// 鐘甲沿用鐘芯耐久。比例段走相同的擊倒與來源統計，但不套任何傷害倍率。
function spiritPercent(deal,m,percent,source='spirit') {
  deal(m,(m.clockCore||m.max)*percent/100,null,source,false,'percent');
}
export function pulsePack(p,foes,deal,emit) {
  const hit=(m,n)=>deal(m,n,null,'spirit');
  const a=p.pack,b=a.buff;
  if(b.regen||b.purify||b.sanctum||b.moon||b.rainbow) {
    const n=2+learned(p,'purify')*Number(!!b.purify)+learned(p,'sanctum')*Number(!!b.sanctum);
    for(const v of [p,...activeUnits(p)]) contractHeal(p,v,n);
    if(b.purify) cleansePack(p);
  }
  if(hasUnit(p,6)) {contractHeal(p,p,1+bonusOf(p,6));a.mp=Math.min(maxMana(p),a.mp+bonusOf(p,6));}
  if(hasUnit(p,8)) contractHeal(p,a.units[8],a.food.regen*.5);
  if(b.drug) contractHeal(p,p,3);
  if(b.sanctum) a.mp=Math.min(maxMana(p),a.mp+20);
  if(b.thunder&&hasUnit(p,7)) {
    const m=foes.find(v=>v.charge)||foes[0];
    if(m) hit(m,9);
    a.shield=Math.max(5,a.shield);
  }
  for(const m of foes) {
    if(m.hp<=0) continue;
    if(b.fog && hasUnit(p,3)) m.venom=Math.min(6,(m.venom||0)+1);
    if(b.vortex && hasUnit(p,2)) {m.knock=Math.sign(p.x-m.x)*100;hit(m,2);}
    if(b.moon&&hasUnit(p,6)) hit(m,4);
    if(b.eclipse&&hasUnit(p,6)) {m.weakness=3;hit(m,4);a.shield=Math.min(75,a.shield+1);}
    if(hasUnit(p,7) && Math.abs(m.x-p.x-a.units[7].dx)<65) hit(m,3);
    if((b.flame||a.units[9]?.lives===5)&&hasUnit(p,9)) m.fire=Math.min(12,(m.fire||0)+1);
    if(b.storm&&hasUnit(p,10)) {hit(m,a.units[10].form?16:8);m.knock=Math.sign(m.x-p.x)*110;}
    if(hasUnit(p,10)) {
      m.weakness=3;m.exposed=3;
      if(!m.big && m.max<10) m.ice=Math.max(m.ice||0,.5);
    }
    if(m.fire) {
      m.fire=Math.min(15,m.fire+1);m.exposed=3;
      // 鐘甲維持固定血條，鳳火削血與比例技改以鐘芯耐久為基準。
      if(m.clockCore) spiritPercent(deal,m,2,'status');
      else {m.max=Math.max(1,m.max*.98);m.hp=Math.min(m.hp,m.max);}
    }
    const dot=(m.venom||0)+(m.bleed||0)+(m.fire||0)+(m.burn?2:0);
    if(dot) deal(m,dot,null,'status');
  }
}
// 依戰況選招。技能各自冷卻，無適用技能時普攻，技能不另扣主人魔力。
function chooseMove(p,u,m,foes) {
  const a=p.pack,ratio=m.hp/m.max;
  if(u.id<2) return u.skill?0:1;
  const condition={
    2:[true,foes.length>1,u.stack>=4],
    3:[true,foes.length>1,m.venom>=5||m.venom&&ratio<.3],
    4:[true,true,true],
    5:[true,ratio<.65,u.hp<maxSpirit(p,u)*.6||m.big],
    6:[true,true,true],
    7:[true,foes.length>1,true],
    8:[!m.big&&ratio<.25+.25*(1-u.hp/maxSpirit(p,u))+(u.awake?.15:0),foes.length>1,a.devour>0],
    9:[true,true,foes.some(o=>o.fire>=3)],
    10:[true,!!m.big||foes.length>1,foes.some(o=>o.dragon>=2)]
  }[u.id];
  for(const i of [3,2,1]) if(condition[i-1]&&!u[['','skill','second','third'][i]]) return i;
  return 0;
}
function rabbitMedicine(p,u,emit) {
  const b=p.pack.buff;
  let drug;
  if(b.poison || p.pack.units.some(v=>v.slow)) {drug='清心丹';cleansePack(p);}
  else if(p.hp<p.max*.6) {drug='回春丹';contractHeal(p,p,p.max*.3);b.drug=4;}
  else if(p.hp<p.max*.85) {drug='金剛丹';b.defense=8;}
  else if(Math.abs(p.vx)>10) {drug='疾風丹';b.haste=8;}
  else {drug='神力丹';b.power=8;}
  emit('note','玉兔 · '+drug);
}
export function spiritTurn(ctx,u) {
  const {p,foes,emit,dt,left,right,random}=ctx,a=p.pack,b=a.buff,id=u.id;
  const d=spiritList[id],spec=summonRoster[d.tier].members[id===1?1:0],stat=spiritStats(p,u);
  const m=chooseEnemy(p,u,foes);
  // 優先對付怪物。沒敵人時才接近最近柱面，保留夥伴技能給戰鬥使用。
  const barrier=!m && ctx.barriers?.reduce((best,target)=>{
    if(!target.block.hp) return best;
    const gap=Math.abs(target.x-p.x),prior=best?Math.abs(best.x-p.x):Infinity;
    return gap<prior || gap===prior && target.dir===p.dir?target:best;
  },null);
  const delta=m?m.x-p.x:barrier?barrier.x-p.x:0,dir=Math.sign(delta)||p.dir;
  const clamp=n=>Math.max(Math.min(0,left),Math.min(Math.max(0,right),n));
  const slot=(id%2?-1:1)*(36+Math.floor(id/2)*32)*p.dir;
  let goal=m||barrier?delta-dir*(spec.reach*.62+(id%3-1)*6):slot;
  if(id===1&&m&&hasUnit(p,0)) goal=delta+dir*17;
  if(id===6&&m) goal=-dir*21;
  if(saddleUnit(p,u)) goal=0;
  if(m&&[5,8].includes(id)&&!u.second&&m.hp<m.max*.65) u.dx=clamp(goal);
  const pace=stat.speed*dt*(a.infuse&&learned(p,'infuse1')?1.5:1)*(u.slow?.55:1);
  u.dx=saddleUnit(p,u)?0:clamp(u.dx+Math.max(-pace,Math.min(pace,clamp(goal)-u.dx)));
  if(u.attack>0) return;
  if(id===6 && !u.second && (p.hp<p.max*.6||b.poison||a.units.some(v=>v.slow))) {
    u.second=8;u.attack=.5;u.flash=.3;u.cast=2;u.aim=0;
    rabbitMedicine(p,u,emit);
    a.mp=Math.min(maxMana(p),a.mp+learned(p,'loop')*2);
    return;
  }
  if(!m && !barrier) return;
  const reach=id===10&&u.form?240:spec.reach;
  if(Math.abs(delta-u.dx)>reach) return;
  const move=m?chooseMove(p,u,m,foes):0,special=move>0;
  const low=1-u.hp/stat.max,awake=u.awake>0;
  const speed=stat.rate*(1+(a.infuse?.12*learned(p,'infuse'):0)+(a.rally?.3:0)+(b.rage?.12*learned(p,'rage'):0)+
    low*(.1*learned(p,'wild')+(id===5?.8:0))+(id===9&&u.lives>=2?.25:0)+(id===2?u.stack*.05:0)+(id===5&&u.form?.7:0));
  u.attack=.9/speed;u.aim=delta;u.cast=move;u.flash=special?.3:.15;
  const cue={unit:u,special,dir:Math.sign(delta-u.dx)||dir,left:p.x+left,right:p.x+right};
  if(barrier) {
    ctx.hitBarrier(barrier,cue);
    return;
  }
  if(move) {
    u[['','skill','second','third'][move]]=[0,5,8,14][move];
    a.mp=Math.min(maxMana(p),a.mp+learned(p,'loop')*2);
  }
  const bad=m.ice||m.venom||m.fire||m.bleed||m.weakness;
  const critical=random()<stat.critical+(bad?.04*learned(p,'weak'):0)+(a.rally&&learned(p,'rally1')?.2:0);
  const main=spiritAttack(id,stat);
  let power=main*(1+(special?1:0))*(critical?stat.multiplier+(b.rage?.6:0)+(a.rally&&learned(p,'rally1')?.5:0):1)*
    (1+(awake?.8+.15*learned(p,'lineage'):0)+(a.rally?1:0)+(u.revived?.25:0)+(u.fed?.55:0)+(b.sacrifice?.3:0)+
      (b.sanctum?.4:0)+(b.rainbow?.25:0)+(b.absorb?.2:0)+(bad?.1*learned(p,'weak'):0)+low*.12*learned(p,'wild')+
      (a.infuse?.13*learned(p,'infuse'):0)+a.feast*.05+(hasUnit(p,10)?.1:0)+(b.divine?.1*learned(p,'divine'):0));
  if(id===5) power*=1+low+(u.form?.7:0);
  if(id===7&&b.thunder) power*=1.35;
  if(id===8) power=power*(1+a.devour*.06+a.food.bonus*.04+(u.form?.8:0))+(special?a.food.magic*.4:0);
  if(id===9) power*=1+u.lives*.2;
  if(id===10&&u.form) power*=1.8;
  if(id===6&&a.phase>=8) power*=1.4;
  // 副目標也屬於夥伴。固定傷害和元素追加不套用主攻的暴擊標記。
  const hit=(v,n,aim,crit=false)=>ctx.hit(v,n,aim,'spirit',crit);
  const strike=(target,factor=1)=>hit(target,Math.max(1,Math.round(power*factor)),target===m?cue:null,critical);
  const each=(range,fn)=>foes.filter(v=>v.hp>0&&Math.abs(v.x-m.x)<=range).forEach(fn);
  const freeze=(v,seconds)=>v.ice=Math.max(v.ice||0,seconds*(1+.1*learned(p,'control')));
  const heal=(who,n)=>contractHeal(p,who,n);
  if(learned(p,'leech')) {heal(u,learned(p,'leech'));heal(p,.5*learned(p,'leech'));}
  if(id<2) {
    if(special&&spec.freeze) {
      if(awake) each(80,v=>freeze(v,spec.freeze));
      else freeze(m,spec.freeze);
    }
    strike(m);
    if(awake&&special&&id===0) strike(m,.6);
  }
  if(id===2) {
    m.sword=Math.min(6,(m.sword||0)+1);
    if(move===3) {power*=1+u.stack*.5;u.stack=0;}
    if(move===2) b.vortex=3;
    if(!move) u.stack=Math.min(6,u.stack+(awake?2:1));
    each(move===1?120:move===2?105:move===3?85:240,v=>{
      if(move||((v.x-p.x-u.dx)*cue.dir>=0&&Math.abs(v.x-p.x-u.dx)<=reach)) strike(v,1+m.sword*.1);
    });
  }
  if(id===3) {
    if(move===1) freeze(m,2);
    if(move===2) b.fog=5;
    if(move===3) {
      power*=1+(m.venom||0)*.5;m.venom=0;
      each(80,v=>{if(v!==m) v.venom=3;});
    } else m.venom=Math.min(6,(m.venom||0)+(move===1?3:1)+Number(awake));
    strike(m,m.ice?1.5:1);
  }
  if(id===4) {
    if(move===3) b.rainbow=6;
    each(move?110:65,v=>{strike(v);elementHit(p,v,Math.floor(a.cycle/5),foes,hit);});
    if(awake) elementHit(p,m,(Math.floor(a.cycle/5)+1)%7,foes,hit);
    if(move>=2) for(let i=0;i<7;i++) elementHit(p,foes[i%foes.length],i,foes,hit);
  }
  if(id===5) {
    m.bleed=Math.min(6,(m.bleed||0)+(move===1?3:1)+Number(awake));
    heal(u,m.bleed*(u.form?2:1));
    if(awake) {heal(u,3);heal(p,2);}
    if(move===3) u.form=7;
    if(move===2) each(68,v=>strike(v));
    else if(move===1) for(const n of [.45,.45,.8]) strike(m,n);
    else strike(m);
    if(m.hp>0 && m.hp/m.max<.15) hit(m,m.big?power:m.hp,null,m.big&&critical);
    if(m.hp<=0 && move===2) u.second=0;
  }
  if(id===6) {
    if(move===1) {b.moon=5;heal(p,a.phase<8||a.phase>=16?12:6);}
    if(awake&&move===1) for(const v of activeUnits(p)) heal(v,8);
    if(move===2) rabbitMedicine(p,u,emit);
    if(move===3) {b.eclipse=6;u.shield=16;u.guard=6;}
    each(move?85:110,v=>{strike(v);if(!move) strike(v,.65);});
  }
  if(id===7) {
    if(move===3) b.thunder=8;
    each(move===1?145:80,v=>{
      v.charge=(v.charge||0)+(awake?2:1);
      if(move===2) {freeze(v,1.5);v.exposed=5;}
      if(v.charge>=3) {v.charge=0;freeze(v,1);strike(v,1.5);}
      strike(v);
    });
  }
  if(id===8) {
    if(move===1) {heal(u,stat.max*.35);hit(m,m.hp,cue);}
    else {
      if(move===2) {each(150,v=>v.knock=Math.sign(p.x+u.dx-v.x)*160);b.absorb=4;}
      if(move===3) u.form=8;
      strike(m);heal(u,2);
    }
    if(m.hp<=0) a.devour+=m.kind==='king'?5:m.big?3:1;
  }
  if(id===9) {
    if(move===1||u.lives===5) b.flame=6;
    if(move===2) {
      for(let j=0;j<6;j++) {
        const live=foes.filter(v=>v.hp>0);
        if(live.length) strike(live[j%live.length],.5);
        else {heal(u,4);u.fed=5;}
      }
    } else each((move?170:42)+(u.lives>=1?30:0),v=>{
      if(u.lives>=3) v.weakness=5;
      if(u.lives>=4) spiritPercent(ctx.hit,v,1);
      v.fire=Math.min(15,(v.fire||0)+(awake?2:1));
      strike(v,move===3?1+v.fire*.35:1);
    });
  }
  if(id===10) {
    if(move===1) b.storm=8;
    if(move===2) u.form=9;
    each(move===3||u.form?480:110,v=>{
      if(move===3 && !v.dragon) return;
      v.dragon=Math.min(5,(v.dragon||0)+(awake?2:1));
      if(move===3) spiritPercent(ctx.hit,v,v.dragon*dragonPercent);
      if(v.dragon===5) {v.dragon=0;freeze(v,1.2);strike(v,1.4);}
      strike(v);
    });
  }
  if(a.element>=0) elementHit(p,m,a.element,foes,hit);
}
