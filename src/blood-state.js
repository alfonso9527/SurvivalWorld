import { bloodArts, bloodCap } from './blood-data.js';
import { heroAttackPower } from './attack-power.js';
import { raidPower } from './raid-gear.js';

// 正常容量與兩個保命冷卻屬於角色。超額血液、目標、護盾及特效只屬於當前場景。
const bloodScenes=new WeakMap();
export const readBlood=a=>bloodScenes.get(a);
export function bloodScene(p,field) {
  let m=readBlood(p.blood);
  if(!m || m.field!==field || m.guild!==!!p.guild) {
    m={field,guild:!!p.guild,buff:{},extra:0,shield:0,marks:new Map(),waves:[],trails:[],clock:0,stack:0,blink:0,weapon:0};
    bloodScenes.set(p.blood,m);
  }
  return m;
}
export const bloodAmount=p=>p.blood.pool+(readBlood(p.blood)?.extra||0);
export const bloodLimit=p=>bloodCap(p)*(readBlood(p.blood)?.buff.bnRelease?(p.blood.sp.bnEndless?2:1.5):1);
export function addBlood(p,amount) {
  const m=readBlood(p.blood),cap=bloodCap(p);
  const next=Math.min(bloodLimit(p),Math.max(0,bloodAmount(p)+amount));
  p.blood.pool=Math.min(cap,next);
  if(m) m.extra=next-p.blood.pool;
}
export function bloodTransfer(p,give,sacrifice=false) {
  const amount=give?Math.min(p.hp-1,sacrifice?p.hp*.9:Math.ceil(p.max*.1),bloodLimit(p)-bloodAmount(p)):
    Math.min(p.max-p.hp,bloodAmount(p),Math.ceil(p.max*.2));
  if(amount<=0) return false;
  p.hp+=give?-amount:amount;
  addBlood(p,give?amount:-amount);
  return true;
}
export function bloodFee(p,cost) {
  if(cost<0) return bloodAmount(p);
  if(!cost) return 0;
  return Math.max(1,Math.ceil(cost*(p.blood.sp.bnDense?.8:1)*(readBlood(p.blood)?.buff.bnAncestor?.5:1)));
}
export function bloodCost(p,k) {
  const d=bloodArts[k],pool=bloodAmount(p),m=readBlood(p.blood);
  if(m?.moon) return '血月中';
  if(k==='bnGive' || k==='bnSacrifice') return p.hp<=1?'生命不足':pool>=bloodLimit(p)?'血池已滿':'';
  if(k==='bnTake') return p.hp>=p.max?'生命已滿':!pool?'血池已空':'';
  if(k==='bnPuppet' && !m?.buff.remains) return '需先擊殺';
  if(k==='bnGather' && !bloodCreations(m?.buff||{})) return '無造物';
  if(!d && !['echo','foxfire','basic'].includes(k)) return '';
  const cost=bloodFee(p,d?.price??1);
  return (d?.price===-1 && !pool) || pool<cost?'需獻血':'';
}
export const bloodCreations=b=>Number(!!b.bnPuppet)+5*!!b.bnArms+12*!!b.bnCopies;
export const bloodPower=p=>heroAttackPower(p)*raidPower(p)+bloodAmount(p);
export function bloodSnapshot(p,night=false) {
  const a=p.blood,sp=a.sp,m=readBlood(a),b=m?.buff||{},pool=bloodAmount(p),cap=bloodCap(p);
  const power=bloodPower(p);
  const bonus=(b.bnAncestor?2:1)*(b.bnGod?1.8:1)*(b.bnSacrifice?1.5:1)*
    (sp.bnDivine && pool>=cap?1.5:1)*(sp.bnDesperate && p.hp<p.max*.3?1.5:1);
  const drain=power*.01*(b.bnAncestor?2:1)*(sp.bnLine?1.25:1)*(sp.bnResonate && pool>=cap/2?1.5:1)*
    (night && sp.bnNight?1.3:1)*(sp.bnRegen && p.hp<p.max*.3?2:1);
  return {pool,power,bonus,drain};
}
export function bloodHeal(p,shot,n=1) {
  if(!p.hp) return;
  const m=readBlood(p.blood),sp=p.blood.sp;
  const total=p.hp+shot.drain*n*(p.recoveryScale??1);
  p.hp=Math.min(p.max,total);
  if(total>p.max) addBlood(p,(total-p.max)*(sp.bnPrimal?1.5:1));
  if(m && sp.bnDominion) {m.stack=Math.min(10,m.stack+1);m.buff.streak=3;}
}
export function bloodKill(p) {
  const m=readBlood(p.blood);
  if(m) m.buff.remains=30;
  if(p.blood.sp.bnRecycle) addBlood(p,p.max*.1);
}
export function bloodDefense(p,loss,emit) {
  const a=p.blood,m=readBlood(a);
  if(m?.buff.bnMist || m?.buff.dodge) return 0;
  if(m?.buff.bnWall) {
    const shield=Math.min(m.shield,loss);
    m.shield-=shield;loss-=shield;
  }
  if(m?.buff.bnUndying) {
    const spend=Math.min(bloodAmount(p),loss);
    if(spend>0) m.veilAt=m.clock;
    addBlood(p,-spend);loss-=spend;
  }
  if(loss>=p.hp && p.hp>0) {
    if(a.sp.bnEternal && !a.eternal && bloodAmount(p)>=p.max*3) {
      a.eternal=90;addBlood(p,-3*p.max);p.hp=p.max;emit('note','血液永生');return 0;
    }
    if(a.sp.bnResist && !a.resist && bloodAmount(p)>=p.max) {
      a.resist=60;addBlood(p,-p.max);emit('note','不滅血脈');return Math.max(0,p.hp-1);
    }
  }
  if(a.sp.bnRecycleHP) addBlood(p,Math.min(loss,p.hp)*.3);
  return loss;
}
export function tickBlood(p,m,dt) {
  const a=p.blood,sp=a.sp,b=m.buff;
  m.clock+=dt;
  if(b.bnAncestor && !m.moon && !p.carry && p.vx) {
    const trail=m.echoes??=[];
    if(!trail.length || m.clock-trail[0].at>=.05) {
      trail.unshift({at:m.clock,x:p.x,y:p.y,dir:p.dir});
      if(trail.length>4) trail.pop();
    }
  }
  for(const k of ['resist','eternal']) a[k]=Math.max(0,a[k]-dt);
  for(const k in b) if((b[k]-=dt)<=1e-9) delete b[k];
  if(!b.bnRelease) m.extra=0;
  if(!b.streak) m.stack=0;
  if(!b.bnWall) m.shield=0;
  m.trails=m.trails.filter(t=>(t.left-=dt)>0);
  const regen=(Number(!!sp.bnMend)+Number(!!sp.bnBody))*.01*p.max;
  // 空池時讓瀕死角色能再獻血。命運賭徒已把生命上限降至 1 時，改為只補到一次普攻的費用。
  if(p.max===1 && p.hp===1 && bloodAmount(p)<1) addBlood(p,Math.min(dt,1-bloodAmount(p)));
  if(p.hp>0) p.hp=Math.min(p.max,p.hp+dt*Math.max(regen,bloodAmount(p)<1 && p.hp<2?1:0)*(p.recoveryScale??1));
}
