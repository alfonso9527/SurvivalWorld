import { sageRanks, sageFocus, staffRank, staffFall, staffPower, finalPower, sageFinisher } from './wukong-data.js';

// 分身只保存數量。每次同時揮棍依目標合併結算，避免為每隻分身建立計時器。
export function changeSage(a,id,form) {
  if(!form || id!=='wukong') {
    if(a.wu) a.wu=null;
    return;
  }
  if(!a.wu || a.god!==id || !a.form) a.wu={count:0,fight:0,rain:0};
  const limit=sageRanks[form].limit;
  a.wu.count=form===3?limit:Math.min(a.wu.count,limit);
}
export function validSage(a) {
  const v=a.wu;
  if(v===undefined || v===null) return true;
  return a.god==='wukong' && a.form>0 && a.form<=3 && [v.count,v.fight,v.rain].every(n=>Number.isSafeInteger(n)&&n>=0) &&
    v.count<=sageRanks[a.form].limit && v.rain<100;
}
export function sageWeak(o,duel) {
  return !!(o.wind>0 || o.cast?.left>0 || duel?.wind>0 || o.weakness>0);
}
export function sageRecord(ctx,count,origin) {
  const {a,form,m,random}=ctx,v=a.wu,r=sageRanks[form];
  if(!v || !count || origin==='rain' || origin==='seal') return;
  if(origin==='main') {
    for(let i=0;i<count && v.count<r.limit;i++) if(random()<r.spawn) v.count++;
  }
  if(v.fight<r.cap) v.fight=Math.min(Number.MAX_SAFE_INTEGER,r.cap,v.fight+count);
  v.rain+=count;
  m.showers=(m.showers||0)+Math.floor(v.rain/100);
  v.rain%=100;
}
function scatter(ctx,list,n,scale,origin='copy') {
  if(!list.length || n<1) return;
  const share=Math.floor(n/list.length),extra=n%list.length;
  for(let i=0;i<list.length && i<n;i++) {
    ctx.strike(list[i],scale,'spirit',origin,share+Number(i<extra));
  }
}
function command(ctx,delay,act) {
  (ctx.m.orders??=[]).push({at:ctx.m.t+delay,act});
}
function pin(ctx,o,seconds,shred=0) {
  const d=ctx.mark(o);
  d.pinned=Math.max(d.pinned||0,ctx.m.t+seconds);
  if(shred) {d.shred=shred;d.crack=ctx.m.t+seconds;}
  if(!o.adam) o.ice=Math.max(o.ice||0,seconds);
  o.knock=0;
}
export function sageMove(ctx,k,action,all,near,dash) {
  const {p,a,m,form,first,mark,strike}=ctx,v=a.wu,r=sageRanks[form];
  const live=(c,list)=>list.filter(o=>o.hp>0 && c.m.field.enemies.includes(o));
  switch(k) {
    case 'gdCloud': {
      const path=dash(220);
      p.vy=-120;p.vx=0;
      for(const o of path) strike(o,3.5);
      if(v && form>=2) scatter(ctx,live(ctx,all),v.count,3.5*r.inherit);
      break;
    }
    case 'gdArmy':
      if(!v) {
        for(let i=0;i<3 && m.copies.length<8;i++) m.copies.push(m.t+8);
        for(const o of near) strike(o,2);
      } else if(v.count<r.limit) {
        v.count=Math.min(r.limit,v.count+[0,3,12,72][form]);
        for(const o of near) strike(o,2);
      } else {
        action.swarm=true;
        ctx.emit('place','群猴亂舞');
        for(let i=0;i<4;i++) command(ctx,.08*i,c=>{
          c.m.volley=c.m.t;
          scatter(c,live(c,all),v.count*r.rods,r.inherit);
        });
      }
      break;
    case 'gdStop':
      for(const o of all) {
        if(o.adam && form!==3) continue;
        pin(ctx,o,3);
        if(form===3) Object.assign(mark(o),{stopped:m.t+3,marks:0});
      }
      if(form===3) command(ctx,3,c=>{
        for(const o of live(c,all)) {
          const d=c.mark(o),n=d.marks;
          d.marks=0;d.stopped=0;
          if(n) {c.trace('breakSeal',o,.4);c.strike(o,n,'status','seal');}
        }
      });
      break;
    case 'gdChange': {
      // 舊欄位沿用 gdChange，裝備、冷卻與讀檔直接接續。只在落地時計一次中心和震波。
      const i=staffRank(form),scale=staffPower(form,v?.count||0);
      action.staff=true;action.hold=i.hold;
      m.pillar={x:first.x,y:first.y,at:m.t,hold:i.hold,form,origin:p.x};
      m.gather=m.t+staffFall;
      command(ctx,staffFall,c=>{
        const targets=live(c,all);
        const anchor=c.m.pillar;
        if(targets.includes(first)) {anchor.x=first.x;anchor.y=first.y;}
        for(const o of targets) {
          if(Math.abs(o.x-anchor.x)>i.range) continue;
          pin(c,o,i.hold,i.shred);
          if(o===first) c.strike(o,scale);
          if(o.hp>0) c.strike(o,i.wave,'hero','wave');
        }
        c.smash(i.range);
        c.emit('break','');
      });
      break;
    }
    case 'gdGiant': {
      // 齊聚、群擊、收棍、落地。合體只收起畫面中的分身，不消耗隊伍。
      m.b.giant=8;m.gather=m.t+sageFinisher;
      action.life=1.38;
      const count=Math.max(1,v?.count||0);
      for(let i=0;i<3;i++) command(ctx,.16+i*.13,c=>{
        for(const o of live(c,all)) c.strike(o,4);
        scatter(c,live(c,all),count,r.inherit);
      });
      command(ctx,sageFinisher,c=>{
        for(const o of live(c,all)) c.strike(o,finalPower(count),'finish');
        c.smash(Infinity);
      });
      break;
    }
  }
  action.end=p.x;
}
// 命中後排入下一次戰鬥更新，避免在敵人的結算迴圈內重入擊倒、掉落或收魂。
export function sageTick(ctx) {
  const {p,a,m,form,targets,trace,strike,random}=ctx;
  if(m.orders?.length) {
    const old=m.orders;m.orders=[];
    for(const order of old) {
      if(order.at<=m.t+1e-8) order.act(ctx);
      else m.orders.push(order);
    }
  }
  if(!a.wu || p.carry || p.guild) return;
  const r=sageRanks[form],v=a.wu;
  const list=targets();
  if(m.counters?.length) {
    for(const o of m.counters) if(random()<r.guard) {
      const victims=form===1?list.filter(t=>o===t):form===2?targets(195):list;
      for(const t of victims) {trace('palm',t,.45);strike(t,r.counter,'status','counter');}
    }
    m.counters.length=0;
  }
  if(!list.length) {m.showers=0;return;}
  if(m.t>=m.spirit && !(m.gather>m.t)) {
    m.spirit=m.t+.48;
    if(v.count) {
      m.volley=m.t;
      scatter(ctx,list,v.count*r.rods,r.inherit);
    }
  }
  if(m.showers && !(m.gather>m.t)) {
    const n=m.showers*r.rain;
    m.showers=0;
    const rivals=targets();
    for(const o of rivals.slice(0,6)) trace('shower',o,.52);
    command(ctx,.22,c=>scatter(c,c.targets(),n,r.weight,'rain'));
  }
}
export function sageBasic(ctx,speed) {
  const {p,m,a,targets,weapon,strike,emit,trace,smash,form}=ctx;
  const v=a.wu,r=sageRanks[form],stacks=sageFocus(a);
  const rate=speed*(1+stacks*r.haste),tempo=.26/rate;
  p.swing=Math.max(.05,tempo);p.combo=1-p.combo;
  // 動畫上限每秒 20 次，其餘攻速折算為同一揮的額外段數，保留小數進度。
  const swings=Math.max(1,.05/tempo)+(m.extra||0),whole=Math.floor(swings);
  m.extra=swings-whole;
  const reach=form===3 || m.b.giant?Infinity:(weapon.basic.range+Math.min(280,m.combo*18))*(1+stacks*r.reach);
  const near=targets(reach),move=m.combo%4;
  emit('swing');smash(reach);
  trace('swing',near[0],Math.max(.16,p.swing+.08),p.x,{basic:true,combo:m.combo,staffStep:move,period:p.swing});
  if(!near.length) return;
  const n=r.rods*whole+(form===1?Math.floor((m.combo%3+whole)/3):0);
  // 空場不累積。目標不足時其餘金箍棒集中打同一隻。
  for(let i=0;i<near.length && i<n;i++) {
    const hits=Math.floor(n/near.length)+Number(i<n%near.length);
    strike(near[i],move===3?3:1,'hero','main',hits);
  }
  if(v.count && !(m.gather>m.t)) {
    m.volley=m.t;
    scatter(ctx,targets(),v.count*n,r.inherit*(move===3?3:1));
  }
  m.combo+=whole;m.last=m.t;
}
