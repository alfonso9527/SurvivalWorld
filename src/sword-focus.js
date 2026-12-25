import { swordArts, swordMana, focusManaPerHit } from './sword-data.js';

// 瞬間動作只屬於本次戰鬥。對手參照、收刀特效與輸入狀態不能寫進角色存檔。
const swordMotions=new WeakMap();
export const readMotion=a=>swordMotions.get(a);
export function bladeMotion(a) {
  if(!swordMotions.has(a)) swordMotions.set(a,{cuts:[],dodge:0,trace:0,finale:0});
  return readMotion(a);
}
export const bladeTempo=a=>(1+(a?.stance==='swiftForm'?.08*a.sp.swiftForm:0)+(a?.focus>=25?.15:0)+(a?.buff?.edgeDomain?.25:0));
export const focusRate=a=>(a.focus>=50?.85:1)*(a.buff?.edgeDomain?.8:1);
export const bladeCost=(a,k)=>k==='thousandCuts' && a.sp?.boundless?14:swordArts[k]?.mp||0;
// 每次實際扣血都獨立檢查劍心。普攻回魔與連招獎勵仍各自只結算一次。
export function manaOnHit(a) {
  if(a?.focus!==100 || a.mp>=swordMana) return;
  const m=bladeMotion(a);
  if(m.stop) return;
  const before=Math.floor(a.mp);
  a.mp=Math.min(swordMana,a.mp+focusManaPerHit);
  // 只顯示這段時間由被動補上的整數，不計自然回復或溢出。
  if(!m.refund) m.refund={left:.8,amount:0};
  m.refund.amount+=Math.floor(a.mp)-before;
}
export function gainFocus(a,n) {
  a.focus=Math.min(100,a.focus+n);
}
export function breakFocus(p,loss) {
  const a=p.swordplay;
  if(!a || loss<=0) return;
  a.focus=Math.max(0,a.focus-(a.sp?.intentWell?15:25));
  const m=readMotion(a);
  if(m) {m.draw=null;m.hold=null;}
}
export function advanceMotion(a,dt) {
  const m=readMotion(a);
  if(!m) return;
  for(const k of ['dodge','trace','finale']) m[k]=Math.max(0,m[k]-dt);
  if(m.refund && (m.refund.left-=dt)<=0) m.refund=null;
  if(m.link && (m.link.time-=dt)<=0) m.link=null;
  if(m.draw) {
    m.draw.age+=dt;
    if(m.draw.age>.56) m.draw=null;
  }
  m.perfect=false;m.charge=0;
}
export function nextDraw(a,key) {
  const d=readMotion(a)?.draw;
  return d && d.key===key && d.age>=.22 && d.age<=.56 && d.left>0?d:null;
}
export function bladeCue(a) {
  const m=readMotion(a);
  if(m?.stop) return m.stop.label;
  if(m?.finale>.18) return '收刀';
  if(m?.auto) return swordArts[m.auto.key].name;
  if(m?.hold) return m.hold.age<.35?'蓄力':m.hold.age<=.65?'放開':'蓄滿';
  if(m?.draw && nextDraw(a,m.draw.key)) return '追斬';
  return a.focus===100?'極意':a.focus>=75?'殘影':a.focus>=50?'速攻':a.focus>=25?'快劍':'劍心';
}
// 只有居合需要保留按住的鍵。放開時重新驗證鍵位、魔力和冷卻。
export function chargeSlot(p,i,slot,dt,equipped) {
  const a=p.swordplay,m=bladeMotion(a);
  if(m.finale>.18) return -1;
  if(m.hold) {
    const h=m.hold;
    if(equipped(p,h.slot)!==h.key || p.carry || (slot>=0 && slot!==h.slot)) m.hold=null;
    else {
      h.age+=dt;
      if((i.heldArts & (1<<h.slot)) && h.age<1) return -1;
      m.charge=h.age;m.hold=null;return h.slot;
    }
  }
  if(slot>=0 && (i.heldArts & (1<<slot))) {
    const key=equipped(p,slot);
    if(swordArts[key]?.charge && !p.carry && a.mp>=bladeCost(a,key) && !p.career.timers[key]) {
      m.hold={key,slot,age:0};
      return -1;
    }
  }
  return slot;
}
export function startDraw(a,key,emit) {
  const m=bladeMotion(a),d=nextDraw(a,key);
  const charge=m.charge>=.35 && m.charge<=.65;
  m.perfect=!!d || charge;
  const extra=key==='sunPierce' || a.focus===100?2:1;
  m.draw=swordArts[key].draw?{age:0,key,left:d?d.left-1:extra}:null;
  if(m.perfect) emit('note',charge?'完美拔刀！':'收刀追斬！');
  if(key==='windCut') m.dodge=.22;
}
