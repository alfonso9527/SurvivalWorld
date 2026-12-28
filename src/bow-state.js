import { martialMana, martialRegen } from './combat-attributes.js';
import { arrowLimit, bowCapacity, bowArts } from './bow-data.js';

// 目標引用、動作與傷害排程只屬於本場，不得經過存檔複製或換房重播。
const bowScenes=new WeakMap();
export const readBow=b=>bowScenes.get(b);
export function bowScene(p,field) {
  let m=readBow(p.bow);
  if(!m || m.field!==field) {
    m={field,arrows:[],burns:[],queue:[],buff:{},targets:new Map(),clones:0,shield:0,credit:0,chain:0,
      seconds:0,rapid:0,volley:0,streak:0,dodge:0,returning:0};
    bowScenes.set(p.bow,m);
  }
  return m;
}
export function bowTarget(m,target) {
  if(!m.targets.has(target)) m.targets.set(target,{stuck:0,armor:0,seal:0});
  return m.targets.get(target);
}
// 按發射計數，不按命中個數。分身、落空與被牆擋下的箭都算，拔箭與折返不重複算。
export function earnArrows(p,m,count) {
  const b=p.bow,max=bowCapacity(p),gain=Math.min(max-b.intent,count);
  b.intent+=gain;
  if(count>gain) b.mp=Math.min(martialMana(p),b.mp+(count-gain)*(b.sp.godHeart?2:1));
  if(b.sp.starShield) {
    m.credit+=gain;
    m.shield=Math.min(Math.ceil(p.max*.2),m.shield+Math.floor(m.credit/20));
    m.credit%=20;
  }
}
export function bowDefense(p,amount,emit) {
  const m=readBow(p.bow);
  if(!m || !amount) return amount;
  const absorb=Math.min(amount,m.shield);
  m.shield-=absorb;
  const net=amount-absorb;
  if(net>=p.hp && m.clones && p.bow.sp.mirrorLife && !m.buff.guard) {
    m.clones--;m.buff.guard=60;p.career.ward=1;
    emit('note','虛實交錯 · 幻影代受致命一擊');
    return Math.max(0,p.hp-1);
  }
  return net;
}
export function bowEvade(p) {
  const m=readBow(p.bow);
  if(!m?.dodge) return false;
  if(p.bow.sp.swiftReturn) {p.career.timers.skyStep=0;m.jumped=false;}
  return true;
}
export function bowHold(p,i,slot,dt,equipped) {
  const m=readBow(p.bow);
  if(!m) return slot;
  m.charge=0;
  if(m.hold) {
    const h=m.hold;
    if(p.carry || equipped(p,h.slot)!==h.key || (slot>=0 && slot!==h.slot)) m.hold=null;
    else {
      h.age+=dt*(p.bow.sp.quickNock?1.35:1);
      if(i.heldArts & (1<<h.slot)) return -1;
      m.charge=h.age;m.hold=null;return h.slot;
    }
  }
  if(slot>=0 && i.heldArts & (1<<slot)) {
    const k=equipped(p,slot);
    if(['drawBow','starPierce'].includes(k) && !p.career.timers[k] && !p.carry) {
      m.hold={key:k,age:0,slot};return -1;
    }
  }
  return slot;
}
export const bowPerfect=n=>n>=.55 && n<=.86;
export function bowCue(p) {
  const m=readBow(p.bow);
  if(!m) return '';
  if(m.hold) return bowPerfect(m.hold.age)?'放箭':m.hold.age<.55?'蓄力':'滿弦';
  if(m.sun && m.sun.age<2) return '射日';
  if(m.clones) return '幻影×'+m.clones;
  return m.shield?'盾+'+m.shield:'';
}
export function bowUpkeep(p,dt,keys) {
  const b=p.bow,m=readBow(b);
  b.mp=Math.min(martialMana(p),b.mp+dt*martialRegen(p));
  if(!m) return;
  if(m.rush) {
    if(!keys.includes('bowRush') || b.mp<3*dt) m.rush=false;
    else b.mp-=3*dt;
  }
  if(m.limit) {
    if(!keys.includes('bowLimit') || !b.intent) m.limit=false;
    else {
      m.drain+=20*dt;
      const cost=Math.floor(m.drain);
      m.drain-=cost;b.intent=Math.max(0,b.intent-cost);
    }
  }
}
// 萬箭歸宗直接掛滿可引爆留矢，不走實射、溢出回魔或護盾判定。
export function gatherArrows(p,m,enemies) {
  p.bow.intent=bowCapacity(p);
  m.gatherAt=m.seconds;
  const limit=arrowLimit(p);
  for(const o of enemies) {
    const t=bowTarget(m,o);
    t.stuck=t.charged=limit;
    t.markedAt=m.seconds;
  }
  // 開場未射過箭也要顯示留矢。保留玩家已指定的有效目標。
  const target=enemies.includes(m.pinned)?m.pinned:enemies.includes(m.lock)?m.lock:
    enemies.find(o=>o.big)??enemies[0];
  if(target!==m.lock) {m.lock=target;m.streak=0;}
}
export function bowCost(p,key,enemies=[]) {
  const m=readBow(p.bow);
  if(key==='allArrows' && p.bow.intent>=bowCapacity(p)) {
    const limit=arrowLimit(p);
    if(!enemies.some(o=>(m?.targets.get(o)?.charged||0)<limit)) return '箭意已滿';
  }
  if(key==='sunShot' && !p.bow.intent) return '需要箭意';
  if(key==='heartVolley' && p.bow.intent<60) return '箭意 60';
  if(key==='bowLimit' && !m?.limit && !p.bow.intent) return '需要箭意';
  if(bowArts[key]?.mp>p.bow.mp) return '魔力不足';
  return '';
}
