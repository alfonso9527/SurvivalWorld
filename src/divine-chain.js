import { godTraits } from './divine-traits.js';

// 天印與蓮瓣跟著個別敵人，龍魂與戰鼓跟著這一次戰鬥。換場或換神由神格場景回收。
export function traitCount(a,m) {
  if(!a.form) return 0;
  if(a.god==='xing') return Math.floor(a.will);
  if(!m || m.tag!==a.god) return 0;
  if(a.god==='guan') return m.souls||0;
  return m.focus?.hp>0?m.marks.get(m.focus)?.stacks||0:0;
}
export function traitRead(a,m) {
  const t=godTraits[a.god],n=traitCount(a,m);
  if(a.god==='xing') return '戰意'+n+' 鼓'+(m?.tag==='xing'?m.drum||0:0)+'/6';
  const force=a.god==='guan'?' 刀勢'+Math.floor(a.force):'';
  return t.name+n+'/'+t.limit+force;
}
export function warGuard(p,m) {
  if(!p.divine?.form || p.divine.god!=='xing' || m?.tag!=='xing' || m.guardUntil>m.t) return;
  m.guardUntil=m.t+.45;
  p.divine.will+=godTraits.xing.ranks[p.divine.form-1].guard;
  m.guard=m.t;
}
export function warTempo(a) {
  return a.form && a.god==='xing'?1+Math.min(godTraits.xing.ranks[a.form-1].haste,a.will*.01):1;
}
// 僅由原始招式實扣後呼叫。追擊經一般傷害管道比較生命保底，不再進入本函式。
export function traitHit(ctx,o,key,last=false,gesture=null) {
  const {a,m,mark,trace,strike}=ctx;
  const t=godTraits[a.god];
  if(!a.form || !t || m.tag!==a.god) return;
  const r=t.ranks[a.form-1],d=mark(o);
  const burst=(effect,scale,finish=false)=>{
    if(!(scale>0) || o.hp<=0) return;
    trace(effect,o,finish?.65:.38);
    strike(o,scale,finish?'finish':'status','trait');
  };
  switch(a.god) {
    case 'yang': {
      m.focus=o;
      if(key==='gdRay') {
        if(last) {
          const n=d.stacks||0;
          d.stacks=0;
          burst('verdict',n*r.end,true);
        }
        return;
      }
      const bonus=key==='gdEye'?r.eye:key==='gdHound'||key==='dog'?r.dog:0;
      const opened=d.eye>m.t || a.form===3;
      d.stacks=Math.min(t.limit,(d.stacks||0)+(opened?2:1)+bonus);
      if(key!=='J' && key!=='gdFlash') return;
      d.blades=((d.blades||0)+1)%3;
      if(!d.blades) {
        burst('spear',r.spear);
        if(m.b.body) burst('twinSpear',r.shadow);
      }
      break;
    }
    case 'nezha': {
      m.focus=o;
      if(key==='gdSilk') d.silk=m.t+4;
      const bind=d.silk>m.t?r.silk:1;
      if(key==='gdLotus') {
        if(last) {
          const n=d.stacks||0;
          d.stacks=0;
          burst('bloom',bind*n*r.end,true);
        }
        return;
      }
      d.stacks=Math.min(t.limit,(d.stacks||0)+1);
      d.rings=((d.rings||0)+1)%6;
      if(!d.rings) burst('ringEcho',bind*r.ring);
      if(key==='gdWheel' && last && d.stacks===t.limit) burst('twinWheel',bind*r.wheel);
      break;
    }
    case 'guan': {
      const fear=d.weak>m.t?r.fear:1;
      if(key==='gdDuel') {
        const n=m.souls||0;
        m.souls=0;
        burst('dragonGate',fear*n*r.end,true);
        return;
      }
      const charged=key==='J' && gesture && gesture.charge+1e-8>=r.charge;
      const turn=key==='gdReturn' && gesture?.mounted;
      if(!charged && !turn && key!=='gdHorse') return;
      // 同一刀即使掃過數名敵人也只集魂一次，追加刀氣仍逐一命中。
      if(!gesture.gained) {
        gesture.gained=true;
        m.souls=Math.min(t.limit,(m.souls||0)+(turn?2:1));
      }
      if(charged || turn) {
        burst('jadeBlade',fear*(turn?r.returnHit:r.slash));
        if(m.b.dragon) burst('dragonFang',fear*r.blade);
      }
      break;
    }
    case 'xing':
      if(key==='gdEnd') {
        burst('warAxe',a.will*r.end,true);
        return;
      }
      if(key==='gdCry') m.roar=m.t+5;
      if(m.roar>m.t && (key==='gdRam' || key==='gdSpin')) a.will+=r.roar;
      m.drum=((m.drum||0)+1)%6;
      if(!m.drum) burst('warDrum',r.quake);
      break;
  }
}
