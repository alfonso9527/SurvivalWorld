import { luckyRoll, criticalFactor } from './luck.js';
import { heroAttackPower } from './attack-power.js';
import { raidPower } from './raid-gear.js';
import { intentLimit } from './assassin-data.js';
import { shadowMark, shadePower, shadeCount, refillIntent } from './assassin-state.js';

export function shadowTrail(m,x,y,to,ty,kind,n=1) {
  if(m.trails.length>=42) m.trails.shift();
  m.trails.push({x,y,to,ty,kind,n,left:.28});
}
export const shadowPower=(p,m)=>heroAttackPower(p)*raidPower(p)*(1+m.fusion*shadePower(p.assassin));
export function breakVeil(m) {
  const first=!!m.opener && !!(m.buff.veil || m.buff.unseen || m.buff.voidVeil);
  m.opener=false;
  if(m.buff.veil && --m.guards<=0) delete m.buff.veil;
  return first;
}
// 實扣血量用於吸血與判定免傷，不以飄字或溢傷計數。分身與連段合併回報，保留命中數。
export function shadowDamage(ctx,o,amount,critical=false,pierce=false,source='hero') {
  const {p,m,hit}=ctx;
  if(!o || o.hp<=0 || !(amount>0)) return 0;
  const before=o.hp;
  const applied=hit(o,amount,null,source,critical,pierce?'shadow':'');
  const loss=applied??Math.min(before,Math.max(0,before-o.hp));
  if(loss>0 && m.buff.bloodZone) {
    const life=p.hp+loss*.08*(p.recoveryScale??1);
    if(p.assassin.sp.bloodGuard) m.shield=Math.min(p.max*.5,m.shield+Math.max(0,life-p.max));
    p.hp=Math.min(p.max,life);
  }
  return loss;
}
export function shadowStrike(ctx,o,hits,scale,options={}) {
  const {p,m,random}=ctx,a=p.assassin,sp=a.sp,b=m.buff;
  if(!o || o.hp<=0 || hits<1) return;
  const tag=shadowMark(m,o),echo=!!options.echo;
  const back=options.back || !!b.nightRealm || (p.x-o.x)*o.dir<0;
  const critical=back || luckyRoll(p,'critical',random);
  const extra=critical && sp.chase && !options.list && random()<.25?1:0;
  const n=hits+extra,crit=critical?criticalFactor+a.intent/intentLimit(p):1;
  const bonus=(tag.curse?1.4:1)*(sp.thirst?1+.5*(1-o.hp/o.max):1)*
    (sp.pressure?1+Math.min(1,tag.count*.0005):1);
  const amount=shadowPower(p,m)*scale*n*crit*bonus*(options.open?2:1)*(echo?shadePower(a):1);
  if(!shadowDamage(ctx,o,amount,critical,options.open && !!sp.trueStrike)) return;
  if(!echo || sp.echoMark) {
    if(sp.weakPoint) tag.count+=n*(b.deathPact?3:1);
    if(!options.list) refillIntent(p,n*(1+(critical?2:0)+(back?3:0)));
  }
  shadowTrail(m,p.x,p.y-18,o.x,o.y-22,options.list?'list':echo?'shade':back?'back':'cut',n);
}
// 影衛只跟隨這次出招，不能再產生分身、複製資源消耗或複製大絕。
export function shadowVolley(ctx,o,hits,scale,options={}) {
  const {p,m}=ctx;
  const count=shadeCount(m);
  shadowStrike(ctx,o,hits,scale,options);
  if(!count || options.solo) return;
  const targets=p.assassin.sp.splitHunt?ctx.targets(350):[];
  if(!targets.length && o.hp>0) targets.push(o);
  if(!targets.length) return;
  for(let j=0;j<Math.min(count,targets.length);j++) {
    const copies=Math.ceil((count-j)/targets.length);
    shadowStrike(ctx,targets[j],hits*copies,scale,{...options,echo:true});
  }
}
export function shadowEffects(ctx,dt) {
  const {p,m}=ctx;
  for(const [o,tag] of m.marks) {
    if(o.hp<=0 || !m.field.enemies.includes(o) || !ctx.allowed(o)) {m.marks.delete(o);continue;}
    tag.curse=Math.max(0,tag.curse-dt);
    if(tag.bleed && (tag.next-=dt)<=1e-9) {
      tag.bleed--;tag.next+=1;shadowDamage(ctx,o,tag.bleedPower,false,false,'status');
    }
    if(tag.timer && (tag.timer-=dt)<=1e-9) {
      tag.timer=0;
      shadowDamage(ctx,o,Math.max(0,tag.before-o.hp));
    }
  }
}
