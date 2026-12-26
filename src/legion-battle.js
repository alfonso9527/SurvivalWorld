import { reaperMana, royalHeart } from './reaper-data.js';
import { splitSoul, soulPrice } from './legion.js';
import { raidPower } from './raid-gear.js';

// 位置、目標、隊列、特效及增益屬於目前的戰場，不屬於永久亡靈庫。
const necroFields=new WeakMap();
export const readReaper=p=>necroFields.get(p?.legion);
export function graveField(p,field) {
  let m=readReaper(p);
  if(!m || m.field!==field || m.guild!==!!p.guild) {
    m={field,guild:!!p.guild,t:0,b:{},marks:new WeakMap(),curses:new WeakMap(),fear:new WeakSet(),
      units:new Map(),shots:[],waves:[],next:0,auto:0,weapon:0,x:p.x};
    necroFields.set(p.legion,m);
  }
  return m;
}
export function spiritTrace(m,x,y,foe,weapon,label='') {
  if(m.shots.length>=36) m.shots.shift();
  m.shots.push({x,y,to:foe.x,ty:foe.y-25,weapon,label,time:m.t});
}
export function necroMP(p,amount) {
  p.legion.mp=Math.min(reaperMana(p),p.legion.mp+amount);
}
export function legionDefense(p,damage,emit,enemy,wave,random=Math.random) {
  const a=p.legion,m=readReaper(p),b=m?.b||{},sp=a.sp;
  if(!damage || b.end || b.dodge || sp.nrMist && random()<(royalHeart(p)?.24:.12)) return 0;
  const factor=royalHeart(p)?3:1;
  let net=Math.max(0,damage-(sp.nrBody?2*factor:0))*(b.nrRule?.7:1);
  const front=a.rows.find(r=>r.out && r.id===a.guard) || a.rows.find(r=>r.out);
  if(front && net>0) {
    const part=splitSoul(a,front,1),take=b.nrShift?1:b.nrGuard?.5:.22;
    const blocked=Math.min(net*take,part.hp*factor+part.d.guard*factor);
    net-=blocked;
    part.hp=Math.max(0,part.hp-Math.max(0,blocked/factor-part.d.guard));
    if(wave || enemy?.kind==='runner') {
      const u=m?.units.get(front.id);
      if(u) u.next+=sp.nrWill?.06:.32;
    }
    if(!part.hp) {
      const price=soulPrice(p,part.d,true);
      if(b.nrEternal && a.mp>=price) {part.hp=part.d.max;a.mp-=price;}
      else {part.out=false;emit('note',part.d.name+' 陣亡 · H 復甦');}
      if(sp.nrFeedback) net-=p.max*.025;
      if(sp.nrCycle) necroMP(p,reaperMana(p)*.01);
    }
  }
  if(net>=p.hp && sp.nrDefy && !a.resist && a.mp>=reaperMana(p)*.1) {
    a.mp-=reaperMana(p)*.1;a.resist=60;
    const guard=a.rows.find(r=>r.out);
    if(guard && royalHeart(p)) p.x=m?.units.get(guard.id)?.x??p.x;
    emit('note','君王不滅');return Math.max(0,p.hp-1);
  }
  return Math.max(p.hp-p.max,net);
}
// 共用索敵，每隊的移動與攻擊只算一次，傷害依實際存活出戰數量結算。
export function legionStrike(ctx,mode='',grade=-1) {
  const {p,m,targets,deal}=ctx,a=p.legion,b=m.b,sp=a.sp;
  const foes=targets(mode?Infinity:490),focus=foes.includes(m.focus)?m.focus:foes[0];
  const awake=royalHeart(p),boost=(awake?3:1)*raidPower(p)*(sp.nrLead?1.3:1)*
    (b.nrRule?1.5:1)*(b.nrDomain?1.25:1)*(b.nrWorld?1.6:1);
  if(m.units.size>a.rows.length+12) {
    const ids=new Set(a.rows.map(r=>r.id));
    for(const id of m.units.keys()) if(!ids.has(id)) m.units.delete(id);
  }
  let total=0;
  for(const r of a.rows) {
    if(!r.out || grade>=0 && r.d.grade!==grade) continue;
    const d=r.d;
    let u=m.units.get(r.id);
    if(!u) {
      u={x:p.x-20*p.dir,last:m.t,next:m.t+.14,turn:0,dir:p.dir};
      m.units.set(r.id,u);
    }
    const foe=focus?.hp>0?focus:foes.find(o=>o.hp>0);
    const dest=foe?.x??(p.x-p.dir*(27+r.id%4*14));
    const dx=dest-u.x,step=(m.t-u.last)*d.speed*(b.nrRage?2:1)*(awake?1.45:1);
    u.last=m.t;u.dir=Math.sign(dx)||p.dir;
    if(Math.abs(dx)>26) u.x+=Math.sign(dx)*Math.min(Math.abs(dx)-24,step);
    if(!foe || !mode && (m.t<u.next || Math.abs(dx)>(d.grade>=2?340:90))) continue;
    const strong=mode==='nrCalamity' || mode==='nrEnd';
    const move=strong?d.moves.reduce((l,h)=>l.hit>=h.hit?l:h):d.moves[u.turn++%d.moves.length];
    u.next=m.t+Math.max(.44,move.wind)*(b.nrRage?.55:1)*(awake?.8:1);
    u.cast=m.t;u.name=move.name;
    const count=r.n,amount=move.hit*count*boost*(awake?3:1)*(mode==='nrRush' && sp.nrMarch?2:1);
    const wide=strong || ['jump','wave','shock','gap','gaps','rail','spire','side','toad','ape','king','quake','blade','vent','sweep','beat'].includes(move.shape);
    for(const o of wide?foes:[foe]) {
      if(o.hp<=0) continue;
      if(!o.big && !o.duel) {
        if(['mole','aim','trace','pole','bubble','mask','quiet'].includes(move.shape)) o.ice=Math.max(.24,o.ice||0);
        if(['boar','rail','hammer','close'].includes(move.shape)) o.knock=u.dir*175;
        if(['jump','quake','toad'].includes(move.shape)) o.vy=-180;
      }
      total+=deal(o,amount,mode || 'army',true);
      spiritTrace(m,u.x,p.y-27,o,d.grade>=2?6:r.id%6,move.name+(count>1?' ×'+count:''));
    }
  }
  return total;
}
