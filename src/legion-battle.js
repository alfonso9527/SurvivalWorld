import { courtSeat, courtStats, shatterCourt } from './sovereign.js';
import { adamSpirit } from './adam-spirit.js';
import { adamId } from './adam-data.js';
import { legionFront, advanceLegionUnit, legionInSight } from './legion-pursuit.js';
import { damageBarrier } from './barriers.js';
import { reaperMana, royalHeart } from './reaper-data.js';
import { splitSoul, soulPrice } from './legion.js';
import { raidPower } from './raid-gear.js';

// 位置、目標、隊列、特效及增益屬於目前的戰場，不屬於永久亡靈庫。
const necroFields=new WeakMap();
// 正式副本沿用本體的真身傷勢。試打、體驗卡、轉階不接到原存檔。
const courtOwners=new WeakMap();
export function linkCourt(fighter,owner){courtOwners.set(fighter.legion,owner.legion);}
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
export function spiritTrace(m,x,y,foe,weapon,label='',seat=0) {
  if(m.shots.length>=36) m.shots.shift();
  m.shots.push({x,y,to:foe.x,ty:foe.y-25,weapon,label,time:m.t,seat});
}
export function necroMP(p,amount) {
  p.legion.mp=Math.min(reaperMana(p),p.legion.mp+amount);
}
export function legionDefense(p,damage,emit,enemy,wave,random=Math.random) {
  const a=p.legion,m=readReaper(p),b=m?.b||{},sp=a.sp;
  if(!damage || b.end || b.dodge || sp.nrMist && random()<(royalHeart(p)?.24:.12)) return 0;
  if(courtSeat(p)===4){
    const stats=courtStats(a);
    const loss=Math.max(1,damage-stats.guard);
    a.court.loss+=loss;
    const owner=courtOwners.get(a);
    if(owner)owner.court.loss=a.court.loss;
    if(m)m.impact=m.t;
    if(a.court.loss>=stats.max){
      if(m){m.shattered=m.t;m.shatterStage=stats.stage;m.raised=undefined;}
      shatterCourt(a);
      if(owner)shatterCourt(owner);
      emit('note','真身崩解 · 普通與精英消散，按 H 復活首領再融合');
    }
    return 0;
  }
  const factor=royalHeart(p)?3:1;
  let net=Math.max(0,damage-(sp.nrBody?2*factor:0))*(b.nrRule?.7:1);
  const front=a.rows.find(r=>r.out && r.id===a.guard) || a.rows.find(r=>r.out);
  if(front && net>0) {
    const part=front.bound?front:splitSoul(a,front,1),take=b.nrShift?1:b.nrGuard?.5:.22;
    const blocked=Math.min(net*take,part.hp*factor+part.d.guard*factor);
    net-=blocked;
    part.hp=Math.max(0,part.hp-Math.max(0,blocked/factor-part.d.guard));
    if(wave || enemy?.kind==='runner') {
      const u=m?.units.get(front.id);
      if(u) u.next+=sp.nrWill?.06:.32;
    }
    if(!part.hp) {
      const price=soulPrice(p,part.d,true);
      if(part.bound==='core'){part.hp=part.d.max;emit('note','君王不滅 · '+part.d.name+' 復生');}
      else if(b.nrEternal && a.mp>=price) {part.hp=part.d.max;a.mp-=price;}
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
// 每支出征隊伍自行追擊。大量同種亡靈共用一次決策，傷害依實際出戰數量結算。
export function legionStrike(ctx,mode='',grade=-1) {
  const {p,m,deal}=ctx,a=p.legion,b=m.b,sp=a.sp;
  const awake=royalHeart(p),boost=(awake?3:1)*raidPower(p)*(sp.nrLead?1.3:1)*
    (b.nrRule?1.5:1)*(b.nrDomain?1.25:1)*(b.nrWorld?1.6:1);
  if(m.units.size) {
    const ids=new Set(a.rows.filter(r=>r.out).map(r=>r.id));
    for(const id of m.units.keys()) if(!ids.has(id)) m.units.delete(id);
  }
  if(!a.rows.some(r=>r.out)) return 0;
  const front=legionFront(ctx,mode);
  let total=0;
  for(const r of a.rows) {
    if(!r.out || grade>=0 && r.d.grade!==grade) continue;
    const d=r.d;
    const {u,foe,wall}=advanceLegionUnit(ctx,front,r,mode,awake);
    if(d.id===adamId && !wall) {
      total+=adamSpirit(ctx,front,r,u,foe,mode,boost*(awake?3:1),spiritTrace);
      continue;
    }
    const aim=foe||wall;
    if(!aim || !mode && (m.t<u.next || Math.abs(aim.x-u.x)>(d.grade>=2?340:90))) continue;
    const tempo=(b.nrRage?.55:1)*(awake?.8:1);
    u.cast=m.t;
    if(wall) {
      // 拆障沿用召喚物每擊一點的規則，保留下一個生前招式給怪物。
      u.next=m.t+Math.max(.44,d.moves[0].wind)*tempo;u.name='破障';
      damageBarrier(ctx.s,wall,ctx.emit,{unit:u,dir:u.dir});
      spiritTrace(m,u.x,u.y-27,{x:wall.x,y:wall.y+25},r.id%6,u.name);
      continue;
    }
    const strong=mode==='nrCalamity' || mode==='nrEnd';
    const move=strong?d.moves.reduce((l,h)=>l.hit>=h.hit?l:h):d.moves[u.turn++%d.moves.length];
    u.next=m.t+Math.max(.44,move.wind)*tempo;u.name=move.name;
    const count=r.n,amount=move.hit*count*boost*(awake?3:1)*(mode==='nrRush' && sp.nrMarch?2:1);
    const wide=strong || ['jump','wave','shock','gap','gaps','rail','spire','side','toad','ape','king','quake','blade','vent','sweep','beat'].includes(move.shape);
    for(const o of wide?front.foes:[foe]) {
      if(o.hp<=0 || !mode && !legionInSight(u,p,o)) continue;
      if(!o.big && !o.duel) {
        if(['mole','aim','trace','pole','bubble','mask','quiet'].includes(move.shape)) o.ice=Math.max(.24,o.ice||0);
        if(['boar','rail','hammer','close'].includes(move.shape)) o.knock=u.dir*175;
        if(['jump','quake','toad'].includes(move.shape)) o.vy=-180;
      }
      total+=deal(o,amount,mode || 'army',true);
      spiritTrace(m,u.x,u.y-27-u.lift,o,d.grade>=2?6:r.id%6,move.name+(count>1?' ×'+count:''));
    }
  }
  return total;
}
