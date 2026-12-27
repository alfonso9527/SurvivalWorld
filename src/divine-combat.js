import { area } from './regions.js';
import { edges, bound, obstacles, sealed, inside } from './physics.js';
import { barrierTargets, damageBarrier } from './barriers.js';
import { heroAttackPower } from './attack-power.js';
import { raidPower, raidTempo } from './raid-gear.js';
import { martialTempo, martialAttack } from './combat-attributes.js';
import { hasMask, godWeapon, wearingGod, godFloorPercent } from './divine-data.js';
import { divineClock } from './divine-state.js';
import { invokeMove } from './divine-moves.js';

// 只保存當場的追擊、分身與特效。換房、送神或換面具時不帶出上一場的目標。
const godScenes=new WeakMap();
export const godScene=p=>godScenes.get(p.divine);
function godField(p,field) {
  const a=p.divine,tag=a.form?a.god:'mortal';
  let m=godScene(p);
  if(!m || m.field!==field || m.tag!==tag) {
    m={field,tag,t:0,b:{},waves:[],marks:new WeakMap(),fx:[],actions:[],impacts:[],copies:[],combo:0,last:-1,charge:0,
      spirit:0,change:0,lastX:p.x,depart:!!m && !a.form};
    godScenes.set(a,m);
  }
  return m;
}
export function godContext(s,dt,emit,random,hit) {
  const p=s.hero,a=p.divine,field=area(s.floor);
  divineClock(p,dt,emit);
  const m=godField(p,field),b=m.b,weapon=godWeapon(p),form=a.form;
  const god=id=>wearingGod(p,id);
  m.t+=dt;
  for(const k in b) if((b[k]-=dt)<=0) delete b[k];
  if(m.lastForm!==form) {m.change=m.t;m.lastForm=form;}
  if(m.last+1<m.t) m.combo=0;
  m.fx=m.fx.filter(v=>m.t<v.at+v.life);
  m.actions=m.actions.filter(v=>m.t<v.at+v.life);
  m.impacts=m.impacts.filter(v=>m.t<v.at+.24);
  m.copies=m.copies.filter(t=>t>m.t);
  if(god('guan')) a.force=form===3?100:Math.min(100,a.force+Math.abs(p.x-m.lastX)*.07);
  if(god('xing') && form===3) a.will+=dt*10;
  m.lastX=p.x;
  const walls=obstacles(s),visible=o=>o.hp>0 && !p.guild && (s.duel || field!==s.floor || !sealed(s) || inside(p)===inside(o));
  const foes=field.enemies.filter(visible).sort((x,y)=>Math.abs(x.x-p.x)-Math.abs(y.x-p.x));
  const targets=(range=Infinity)=>foes.filter(o=>o.hp>0 && (form && range===Infinity ||
    Math.abs(o.y-p.y)<155 && Math.abs(o.x-p.x)<=range && !walls.some(w=>w.hp && (o.x-w.x)*(p.x-w.x)<0)));
  const first=targets()[0];
  if(first && !p.swing && !p.carry) p.dir=Math.sign(first.x-p.x)||p.dir;
  // 主動出手與被動追擊分開保留，天罰、六臂的連續命中不會擠掉整段神技動畫。
  function trace(key,o=first,life=.42,from=p.x,gesture=null) {
    const v={key,at:m.t,life,from,fy:p.y,x:o?.x??p.x+p.dir*72,y:o?.y??p.y,dir:p.dir,weapon:weapon.id};
    if(gesture) {
      m.actions.push(Object.assign(v,gesture));
      if(m.actions.length>10) m.actions.shift();
    } else {
      m.fx.push(v);
      if(m.fx.length>24) m.fx.shift();
    }
    return v;
  }
  function moveTo(x,ram=false) {
    if(p.guild || !s.duel && inside(p) && s.elevator.decks.length && p.y<216) return;
    let [l,r]=edges(s);
    if(ram) for(const t of barrierTargets(p,walls,260,true)) damageBarrier(s,t,emit,null,t.block.hp);
    for(const w of walls) if(w.door || w.hp) {
      if(w.x<p.x) l=Math.max(l,w.x+w.w/2);
      else r=Math.min(r,w.x-w.w/2);
    }
    if(l+31<r) {p.x=bound(x,l+22,r-9);p.vx=0;}
  }
  function pull(list) {
    if(s.duel) return;
    for(const o of list) if(!walls.some(w=>(o.x-w.x)*(p.x-w.x)<0)) {
      o.x=p.x+p.dir*24;o.vx=0;o.alert=true;
    }
  }
  function mark(o) {
    if(!m.marks.has(o)) m.marks.set(o,{eye:0,weak:0,armor:0});
    return m.marks.get(o);
  }
  const injured=hasMask(p,'xing')?Math.max(0,1-p.hp/p.max):0;
  const will=()=>a.will*(form===3?2:1);
  // 降神的攻擊力照常套倍率。生命保底留到每段命中的最後，連追擊也不拿保底乘倍率。
  const base=form?Math.max(3200,...foes.map(o=>(o.attack||0)+1))*martialAttack(p):heroAttackPower(p);
  const floor=form?foes.reduce((max,o)=>Math.max(max,o.max),0)*godFloorPercent/100:0;
  function strike(o,scale,source='hero') {
    if(!o || o.hp<=0) return;
    const d=mark(o),eye=d.eye>m.t || god('yang') && form===3;
    const armor=1+d.armor*.055+(d.weak>m.t?.4:0);
    const power=base*scale*raidPower(p)*[1,1,1.65,2.6][form]*(1+injured*.9)*
      (hasMask(p,'guan') && o.hp>p.hp?1.25:1)*(eye?1.65:1)*armor*
      (god('xing')?1+.024*will():1)*(god('guan')?1+a.force*.012:1);
    const slice=(n,who,execute=false)=>{
      if(o.hp<=0) return;
      const before=o.hp;
      hit(o,n,null,who,eye,execute?'execute':god('yang')?'pierce':form?'god':'',execute?0:floor);
      if(o.hp>=before) return;
      // 只在實扣生命時畫命中火花。同幀同一敵人的多段傷害合併顯示。
      const last=m.impacts.at(-1);
      if(last && last.at===m.t && last.x===o.x && last.y===o.y) last.count++;
      else {
        m.impacts.push({at:m.t,x:o.x,y:o.y,big:o.big,dir:p.dir,count:1});
        if(m.impacts.length>10) m.impacts.shift();
      }
      if(god('xing')) a.will++;
      if(god('guan')) a.force=Math.min(100,a.force+4);
      if(injured) p.hp=Math.min(p.max,p.hp+Math.min(p.max*.08,(before-Math.max(0,o.hp))*.06*injured));
      if(god('wukong') && random()<.14 && m.copies.length<8) m.copies.push(m.t+6);
    };
    slice(power,source);
    if(source==='hero') {
      if(b.body || b.dragon || god('guan') && form>=2) slice(power*.65,'spirit');
      if(form>=2 && god('wukong') && m.copies.length) slice(power*.3*m.copies.length,'spirit');
      if(form===3 && god('yang')) {slice(power*.85,'spirit');trace('gdRay',o,.24);}
    }
    if(god('guan') && a.force>=100 && o.hp>0 && o.hp<=o.max*.2) {
      slice(o.hp,'finish',true);trace('gdDuel',o,.6);emit('place','一刀定生死');
    }
  }
  function smash(range) {
    for(const w of barrierTargets(p,walls,range,true)) damageBarrier(s,w,emit);
  }
  function wave(n,gap,fn,delay=0) {
    if(!delay) {fn(0);n--;delay=gap;}
    if(n>0) m.waves.push({next:m.t+delay,n,gap,fn,i:delay===gap?1:0});
  }
  const ctx={s,p,a,m,b,form,first,targets,god,mark,strike,moveTo,pull,trace,smash,wave,emit,weapon,injured,will,dt,hit};
  ctx.castDivine=k=>invokeMove(ctx,k);
  return ctx;
}
export function godUpdate(ctx,attack) {
  const {p,m,a,b,form,god,targets,weapon,strike,mark,trace,smash,will,injured,dt,emit}=ctx;
  for(const v of m.waves) while(v.n && v.next<=m.t+1e-8) {v.fn(v.i++);v.next+=v.gap;v.n--;}
  m.waves=m.waves.filter(v=>v.n);
  if(p.carry || p.guild) {m.charge=0;return;}
  const list=targets(),first=list[0],giant=b.giant || god('wukong') && form===3;
  if(m.t>=m.spirit && first) {
    m.spirit=m.t+.48;
    if(m.copies.length) m.copies.forEach((_,i)=>strike(list[i%list.length],giant?1.2:.65,'spirit'));
    if(god('yang')) {
      const target=list.find(o=>mark(o).eye>m.t)??first;
      strike(target,form>=2?2.2:1,'spirit');trace('dog',target,.34);
    }
    if(b.arms || god('nezha') && form>=2) for(let i=0;i<(b.arms || form===3?6:3);i++) {
      const o=list[i%list.length];strike(o,.48,'spirit');trace('gdRing',o,.32,p.x+(i-2)*14);
    }
    if(god('nezha') && Math.abs(p.vx)>20) for(const o of targets(80)) strike(o,.8,'status');
  }
  if(p.swing) return;
  const id=weapon.id;
  if(id==='guan' && attack && m.charge<.85) {
    m.charge+=dt;a.force=Math.min(100,a.force+dt*50);return;
  }
  if(!attack && !m.charge) return;
  const charge=m.charge;m.charge=0;
  // 七十二變依原型的招式順序、前搖、傷害和攻擊形狀派生普攻。
  const move=b.copy && m.borrow.moves[m.borrowIndex++%m.borrow.moves.length];
  const far=move && /wave|aim|rail|side|sweep|refuge|bubble|gaps|jump|mask|echo|beam/.test(move.shape);
  const reach=giant?Infinity:move?(far?390:m.borrow.grade?218:146):weapon.basic.range+
    (id==='wukong'?Math.min(280,m.combo*18):id==='xing'?will():id==='guan'?charge*220:0);
  const speed=raidTempo(p)*martialTempo(p)*(b.body?2:1)*(1+injured*.8);
  const tempo=move?.wind?Math.min(.55,.17+move.wind*.1):id==='nezha'?Math.max(.08,.21-m.combo*.012):id==='xing'?.33/(1+will()*.012):id==='guan'?.35:.26;
  p.swing=Math.max(.05,tempo/speed);p.combo=1-p.combo;
  emit('swing');smash(reach);
  const near=targets(reach);
  trace(far?'borrow':'swing',near[0],Math.max(.19,p.swing+.08),p.x,{basic:true,combo:m.combo,charge,period:p.swing});
  for(const o of near) {
    if(id==='yang') mark(o).armor=Math.min(10,mark(o).armor+1);
    const n=move?(far?3:1):id==='yang'?3:id==='xing'?2:1;
    const power=move?Math.min(8,1+move.hit*.18+move.wind*.45)*(far?.55:1):0;
    for(let i=0;i<n;i++) strike(o,move?power:id==='guan'?1.5+charge*9:giant?3:id==='yang'?.52:1);
  }
  if(near.length) {m.combo++;m.last=m.t;}
}
