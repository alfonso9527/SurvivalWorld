import { huntRelease } from './bow-resonance.js';
import { BASE } from './data.js';
import { earnArrows } from './bow-state.js';
import { heroAttackPower } from './attack-power.js';
import { raidPower } from './raid-gear.js';

// 金箭逐輪命中。每標記九日，每次爆炸完整累加，先合併同一輪的命中再交給副本機關判定。
export const sunArc={count:9,draw:.8,interval:.12,flight:.32,radius:108,burn:5,rate:.05};
export function markSuns(p,m,targets) {
  const power=heroAttackPower(p)*p.bow.intent;
  m.sun={age:0,fired:0,impact:0,power,damage:power*raidPower(p),points:targets.map(target=>({target,x:target.x,y:target.y??BASE}))};
  p.bow.intent=0;
}
export function advanceSuns(ctx,dt) {
  const {p,m,hostiles,damage,emit}=ctx,s=m.sun;
  if(!s) return;
  const {count,draw,interval,flight,radius,burn,rate}=sunArc;
  s.age+=dt;
  for(const dot of s.points) if(dot.target.hp>0) {dot.x=dot.target.x;dot.y=dot.target.y??BASE;}
  while(s.fired<count && s.age+1e-8>=draw+s.fired*interval) {
    // 施放時已鎖定舊箭意，後續實際發出的金箭累積到下一輪。
    earnArrows(p,m,s.points.length);
    s.fired++;
  }
  while(s.impact<count && s.age+1e-8>=draw+flight+s.impact*interval) {
    s.impact++;
    const targets=hostiles();
    for(const o of targets) {
      let n=0,marked=false;
      for(const point of s.points) {
        if((o.x-point.x)**2+((o.y??BASE)-point.y)**2<=radius**2) n++;
        if(point.target===o) marked=true;
      }
      if(!n) continue;
      damage(o,n*s.damage,false);
      // 多顆太陽的直傷仍可重疊。每輪只在原標記本人結算一次留矢。
      if(o.hp>0 && marked) huntRelease(ctx,o,true);
      if(o.hp>0) m.burns.push({target:o,damage:n*s.damage*rate,next:m.seconds+1,left:burn});
    }
    if(s.impact===1 || s.impact===count) emit('swing');
  }
  if(s.age>draw+flight+count*interval+.48) m.sun=null;
}
export function advanceBurns(ctx) {
  const {m,hostiles,damage}=ctx;
  if(!m.burns?.length) return;
  const live=new Set(hostiles());
  m.burns=m.burns.filter(b=>{
    if(!live.has(b.target) || b.target.hp<=0) return false;
    while(b.left && b.next<=m.seconds+1e-8) {
      damage(b.target,b.damage,false,'status');b.left--;b.next++;
    }
    return b.left>0 && b.target.hp>0;
  });
}
