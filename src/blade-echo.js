import { bladeTargets, dimensionClock, dimTrace, etchBlade, scarCount, scarBoost } from './blade-dimension.js';
import { gainFocus, manaOnHit } from './sword-focus.js';
import { swordStrike } from './sword-combat.js';
import { bladeRoutes } from './blade-routes.js';
import { heroAttackPower } from './attack-power.js';
import { criticalFactor, luckyRoll } from './luck.js';
import { raidPower } from './raid-gear.js';
import { activeSuit } from './fashion-power.js';

// 同段刀光只對每個敵人送一次傷害。命中資格、刀痕、回復仍依活著時承受的有效段數。
function dimensionHit(ctx,o,power,n,critical,source,marks=1) {
  if(!n || !o?.hp || o.hp<0) return;
  const {p,d,hit}=ctx,before=o.hp,unit=power*scarBoost(d,o);
  hit(o,unit*n,null,source,critical);
  if(o.hp>=before) return;
  const paid=o.hp>0?n:Math.min(n,Math.ceil(before/unit));
  etchBlade(d,o,paid*marks);
  const a=p.swordplay;
  for(let i=0;i<paid;i++) {
    manaOnHit(p);
    gainFocus(a,10);
  }
}
function echoPower(ctx,o,scale,crit) {
  const {p}=ctx;
  const elite=(activeSuit(p)?.elite||0)+(p.career.branch===0?2:0);
  return (heroAttackPower(p)*scale+(o.big?elite:0))*raidPower(p)*(crit?criticalFactor:1);
}
function echoTargets(ctx,units,shot,lock) {
  if(!units.length) return;
  const {d,s}=ctx,list=bladeTargets(s,d);
  if(!list.length) return;
  const groups=new Map();
  for(const u of units) {
    const o=lock??(list.includes(u.enemy)?u.enemy:list[u.i%list.length]);
    u.stroke=d.t;u.aim=o.x;u.height=o.y;
    groups.set(o,(groups.get(o)||0)+1);
  }
  for(const [o,n] of groups) shot(o,n);
}
// 僅本體的原始命中會派發模仿。殘影不會再召喚殘影，也不複製百分比傷害。
export function echoContact(ctx,part,o,raw,critical,book) {
  if(!ctx || !raw) return;
  const {d}=ctx,first=book==='firstScroll';
  etchBlade(d,o,first?5:1);
  if(first && o.hp>0) {
    dimensionHit(ctx,o,raw,3,critical,'hero',5);
    dimTrace(d,'cross',o.x,o.y);
  }
  if(part.mirrored || !d.units.length) return;
  part.mirrored=true;
  echoTargets(ctx,d.units,(target,n)=>dimensionHit(ctx,target,raw,n*(first?4:1),critical,'spirit',first?5:1));
}
function drawNine(ctx,index,target) {
  const {s,d,p,random}=ctx;
  if(!target || !bladeTargets(s,d).includes(target)) return;
  const critical=index===8 || luckyRoll(p,'critical',random);
  const power=echoPower(ctx,target,d.drawScale*2**index,critical);
  dimensionHit(ctx,target,power,1,critical,'hero');
  echoTargets(ctx,d.units,(o,n)=>dimensionHit(ctx,o,power,n,critical,'spirit'),target);
  dimTrace(d,'dawn',target.x,target.y,.28,{index});
  if(index===8) p.career.sprint=Math.max(p.career.sprint,4);
}
function hundred(ctx,shot) {
  const {d,s,random}=ctx,list=bladeTargets(s,d);
  if(!list.length) return;
  const counted=new Map();
  for(let j=0;j<10;j++) {
    const o=list[(shot*10+j)%list.length];
    counted.set(o,(counted.get(o)||0)+1);
  }
  for(const [o,n] of counted) {
    const critical=luckyRoll(ctx.p,'critical',random);
    const power=echoPower(ctx,o,13*(o.hp<o.max*.4?2:1),critical);
    dimensionHit(ctx,o,power,n,critical,'hero');
    if(d.units.length) dimensionHit(ctx,o,power,n*d.units.length,critical,'spirit');
    dimTrace(d,'hundred',o.x,o.y,.24,{index:shot,n});
  }
  for(const u of d.units) u.stroke=d.t;
}
function sever(ctx) {
  const {s,d,hit,emit}=ctx;
  let count=0;
  for(const o of bladeTargets(s,d)) {
    const n=scarCount(d,o);
    if(!n) continue;
    const before=o.hp;
    hit(o,o.max*(n/1000),null,'finish',false,'percent');
    if(o.hp>=before) continue;
    d.scars.delete(o);count+=n;
    dimTrace(d,'glass',o.x,o.y,.56,{n});
  }
  if(count) emit('place','寂滅 · 引爆 '+count+' 道刀痕');
}
// 破曉三次拔刀各分三閃。百影每批十道，共十批，避免建立八百套逐幀計時器。
export function dimensionMove(ctx,book,key,spec) {
  if(!ctx || !book) return false;
  const {d}=ctx;
  const later=(delay,act)=>d.pending.push({at:d.t+delay,act});
  if(book.key==='heavenGate' && key==='sunPierce') {
    const start=(book.index-2)*3,target=d.lock;
    if(!start || !d.drawScale) d.drawScale=spec.scale;
    drawNine(ctx,start,target);
    for(let i=1;i<3;i++) later(i*.072,c=>drawNine(c,start+i,target));
    return true;
  }
  if(key==='myriadSwords') {
    d.veil=.52;
    hundred(ctx,0);
    for(let i=1;i<10;i++) later(i*.05,c=>hundred(c,i));
    return true;
  }
  if(key==='worldCut') {
    d.glass=d.t+.6;
    later(.6,sever);
  }
  return false;
}
export function advanceDimension(ctx,dt) {
  const {d,p,s,random}=ctx;
  dimensionClock(s,d,dt);
  if(s.travel || s.dead || p.guild || p.carry) {d.pending=[];return;}
  const due=d.pending;
  d.pending=[];
  for(const evt of due) {
    if(evt.at<=d.t+1e-8) evt.act(ctx);
    else d.pending.push(evt);
  }
  if(d.left && d.t>=d.next-1e-8) {
    // 各影從不同階的刀術起手，只重現攻擊效果，不代替本體開啟增益或支付資源。
    const list=bladeTargets(s,d);
    for(const u of d.units) {
      const o=u.enemy?.hp>0 && list.includes(u.enemy)?u.enemy:list.find(v=>v.hp>0);
      if(!o || o.hp<=0) continue;
      const route=bladeRoutes[(u.i+d.turn)%bladeRoutes.length];
      const key=route[(u.i+Math.floor(d.turn/bladeRoutes.length))%route.length];
      const spec=swordStrike(p,key),n=spec.strikes||1,critical=luckyRoll(p,'critical',random);
      const scale=spec.scale*(spec.execute && o.hp<o.max*.4?2:1);
      u.stroke=d.t;u.aim=o.x;u.height=o.y;
      dimensionHit(ctx,o,echoPower(ctx,o,scale,critical)/n,n,critical,'spirit');
      if(spec.freeze && o.hp>0) o.ice=Math.max(o.ice||0,spec.freeze);
    }
    d.turn++;d.next+=.45;
  }
}
