import { liveBeast, mountOf, mounted, mountVitality } from './partner-data.js';
import { BASE } from './data.js';
import { area } from './regions.js';
import { inCabin } from './survival.js';
import { obstacles } from './physics.js';

const beastMotions=new WeakMap();
export const beastPosition=p=>beastMotions.get(p.partners);
const beastStat=(p,k)=>(p.attributes?.base?.[k]??0)+(p.attributes?.spent?.[k]??0);
export function beastStrikePower(p,o){
  return Math.max(1,Math.round((6+p.rank*.45+beastStat(p,'str')*.7+beastStat(p,'agi')*.25)*o.attack/100));
}
export function woundBeast(p,n,emit,random=Math.random){
  const o=mountOf(p);
  if(!o?.attack || n<=0)return;
  const b=p.partners,v=b.mounts[o.id],spot=beastPosition(p),max=mountVitality(p,o);
  if(o.i===4 && random()<.16)return;
  const harm=Math.max(1,Math.round(n*100/(100+o.guard*.32+beastStat(p,'vit')*.25)));
  v.hp=Math.max(0,v.hp-harm/max);
  emit('hurt','',spot?.x??p.x,p.y-12,null,{amount:harm,source:'hurt'});
  if(!v.hp){
    b.riding=false;
    beastMotions.delete(b);
    emit('note',o.name+'倒下了 · 裝備頁可使用坐騎復活卡');
  }
}
export function takeMountHit(p,n,m,wave,emit,random=Math.random){
  if(!p.partners || n<=0)return n;
  const v=beastPosition(p);
  if(liveBeast(p,'w1'))n=Math.ceil(n*.94);
  if(liveBeast(p,'w5'))n=Math.ceil(n*.9);
  if(liveBeast(p,'w1') && p.hp<=p.max*.3 && !(p.partners.mounts.w1.wait?.[5]>0)){
    const cooldown=p.partners.mounts.w1.wait??=Array(6).fill(0);
    cooldown[5]=30;n=Math.max(0,n-Math.ceil(p.max*.15));emit('note','守護本能');
  }
  if(liveBeast(p,'w4') && random()<.12)n=0;
  if(v?.shield){const block=Math.min(v.shield,n);n-=block;v.shield-=block;}
  if(mountOf(p)?.attack){
    if(mounted(p)){woundBeast(p,Math.floor(n/2),emit,random);n=Math.ceil(n/2);}
    else if(v && (wave || Math.abs(v.x-m.x)<40))woundBeast(p,n,emit,random);
  }
  if(n>=p.hp && liveBeast(p,'w4') && random()<.15)n=Math.max(0,p.hp-1);
  return n;
}
// 下騎後獨立索敵。首領沿用原有仇恨，普通近戰怪可以轉而攻擊坐騎。
export function beastBait(p,m){
  const v=beastPosition(p);
  if(!v || !mountOf(p)?.attack || mounted(p) || m.kind==='king' || m.adam || m.duel)return null;
  const d=Math.abs(v.x-m.x);
  return d<200 && (v.taunt>0 || d<Math.abs(p.x-m.x))?{...p,x:v.x,y:BASE}:null;
}
// 招式倍率、追擊距離和秒數皆為試玩值。只讀原生配點，不複製降神、附生與百分比斬殺。
const beastPowers=[[2.6],[2,1.4],[2,1.6,3],[2.1,1.8,2.6],[2,2.4,1.2,3.8],[2.5,3.2,4,5,7]];
export function stepBeast(s,dt,hit,emit,random){
  const p=s.hero,b=p.partners;
  if(!b || s.dead || s.travel || s.duel && (!s.duel.raid || s.duel.result))return;
  const cabin=inCabin(s) && !p.guild;
  for(const pet of Object.values(b.mounts)){
    if(cabin && pet.hp>0)pet.hp=Math.min(1,pet.hp+dt*.25);
    if(pet.wait)for(let i=0;i<6;i++)pet.wait[i]=Math.max(0,pet.wait[i]-dt);
  }
  const o=mountOf(p);
  if(!o?.attack || cabin || !s.duel && (p.guild || !s.floor.started || s.floor.tutorial || s.floor.arena)){
    beastMotions.delete(b);return;
  }
  let v=beastPosition(p);
  if(!v || v.z!==area(s.floor)){
    v={x:p.x,dir:p.dir,z:area(s.floor),timer:0,flash:0,taunt:0,dots:new Map(),charge:0,shield:0,last:p.x};
    beastMotions.set(b,v);
  }
  const i=o.i,r=mounted(p),pet=b.mounts[o.id],wait=pet.wait??=Array(6).fill(0);
  v.flash=Math.max(0,v.flash-dt);v.taunt-=dt;v.timer-=dt;
  v.charge=Math.min(1,v.charge+Math.abs(p.x-v.last)/360);v.last=p.x;
  for(const [m,d] of v.dots){
    if(!v.z.enemies.includes(m) || m.hp<=0){v.dots.delete(m);continue;}
    if((d.left-=dt)<=0){d.left+=.6;hit(m,d.n,null,'status');if(!--d.count)v.dots.delete(m);}
  }
  const walls=obstacles(s);
  const targets=v.z.enemies.filter(m=>m.hp>0 && !m.practice && Math.abs(m.x-p.x)<490 &&
    !walls.some(w=>(m.x-w.x)*(p.x-w.x)<0)).sort((a,c)=>Math.abs(a.x-v.x)-Math.abs(c.x-v.x));
  const m=targets[0],x=r?p.x:m?m.x-Math.sign(m.x-v.x)*17:p.x-p.dir*44;
  if(r || Math.abs(v.x-p.x)>620)v.x=p.x;
  else v.x+=Math.sign(x-v.x)*Math.min(Math.abs(x-v.x),dt*(180+o.speed));
  v.target=!!m;
  v.dir=r?p.dir:m?Math.sign(m.x-v.x)||1:p.dir;
  if(!m || v.timer>0 || Math.abs(m.x-v.x)>(r?210:84)+(i===5?95:0))return;
  const k=o.skills.findIndex((_,j)=>!wait[j]),scale=beastPowers[i][k]??1;
  if(k!==-1)wait[k]=[3,5,8,12,18][k];
  v.skill=o.skills[k]??'';v.tx=m.x;v.ty=m.y-22;v.flash=.38;v.timer=(i===2?.52:.85)/(1+Math.min(.6,beastStat(p,'agi')/500));
  const power=beastStrikePower(p,o);
  if(i===1 && k===1)v.taunt=3;
  if(i===4 && k===2)v.shield=Math.ceil(p.max*.15);
  const multi=k>=0 && (i===5 || i===3 || i===1 || i===2 && k===1 || i===4 && k===1);
  for(const t of multi?targets.slice(0,i===2?4:20):[m]){
    if(t.hp<=0 || t!==m && Math.abs(t.x-m.x)>(i===5?580:220))continue;
    const boost=i===0 && t.hp<t.max*.4?1.6:i===2?1+v.charge:i===4 && k===3 && t.hp<t.max*.3?2:i===5?1+(1-pet.hp)*.6:1;
    hit(t,Math.ceil(power*scale*boost),null,'spirit');
    if(t.hp>0 && (i===3 || !i && k===0))v.dots.set(t,{n:Math.ceil(power*(i===3?.6:.35)),count:k===2?6:3,left:.6});
    if(!t.adam && !s.duel && !t.big && (i===4 || i===1 && k===0 || i===5 && k===3))t.ice=Math.max(t.ice||0,.35);
    if(t.hp>0 && i===5 && (k===4 || random()<.25))hit(t,power*2,null,'spirit');
    if(t.hp<=0 && i===4)v.shield=Math.min(Math.ceil(p.max*.3),v.shield+Math.ceil(p.max*.04));
  }
  v.charge=0;
}
