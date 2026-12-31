import { soulCostMP, soulSignature, soulWeight } from './soul-index.js';
import { reaperTier } from './reaper-data.js';

// 槽數取自原契約。沒有第二份亡靈副本，同一列只會位於玩家、真身或遺契其中一處。
export const courtSeats=['步行','骸骨抬轎','冥馬戰車','浮空王座','君王真身'];
export const courtStages=[[0,'初生虛影'],[1000,'君王虛影'],[5000,'骸骨真身'],[10000,'冥界重甲'],
  [30000,'冥王降臨'],[50000,'六翼死靈君王'],[100000,'永恆君王'],[500000,'深淵主宰'],[1000000,'死亡之神']];
export const courtRate=d=>[1,5,10,10,10,30][d.grade];
export const courtSeat=p=>p?.carry?0:p?.legion?.court?.seat||0;
// 戰鬥與繪圖共用座高，登座期間發射的術式也跟著手掌升起。
export function courtRig(p,m,t=m?.t??0,stride=Math.min(1,Math.abs(p.vx||0)/120)){
  const seat=courtSeat(p),bob=Math.sin(t*3)*2;
  if(seat!==4)return {lift:seat===1?37+Math.sin(t*13)*stride:seat===2?34:41+bob};
  const stats=courtStats(p.legion),scale=Math.min(1.1,.85+stats.stage*.034);
  const rise=m?.raised==null?1:Math.min(1,(m.t-m.raised)/m.riseTime),kneel=Math.sin(Math.PI*rise);
  return {stats,scale,rise,kneel,lift:(26+56*rise**2+bob-3*kneel)*scale};
}
export const courtGem={x:20,y:-19};
export const courtBase=()=>({seat:0,preferred:3,loss:0,formed:false,plan:[]});
export function courtStats(a){
  const spells=new Map();
  let load=0,max=0,atk=0,guard=0,speed=0,count=0;
  for(const r of a.rows){
    if(r.bound!=='core')continue;
    const d=r.d,n=r.n*courtRate(d);
    load+=r.n*soulWeight(d);count+=r.n;
    max+=n*d.max;atk+=n*d.atk;guard+=n*d.guard;speed+=n*d.speed;
    if(d.grade>=2 && !spells.has(soulSignature(d))){
      const move=d.moves.reduce((l,h)=>l.hit>=h.hit?l:h);
      spells.set(soulSignature(d),{name:d.name,move,power:move.hit*courtRate(d)/100,adam:d.grade===5});
    }
  }
  const stage=courtStages.findLastIndex(([n])=>load>=n);
  max=Math.ceil(max/100);
  return {load,max,hp:max-(a.court?.loss??0),count,atk:atk/100,guard:guard/100,speed:speed/100,stage,spells:[...spells.values()]};
}
export function validCourt(p){
  const a=p.legion,c=a.court;
  if(c===undefined)return !a.rows.some(r=>r.bound!==undefined);
  if(!c || Array.isArray(c) || reaperTier(p)<7 || !Number.isInteger(c.seat) || c.seat<0 || c.seat>4 ||
    !Number.isInteger(c.preferred) || c.preferred<1 || c.preferred>4 || typeof c.formed!=='boolean' ||
    !Number.isFinite(c.loss) || c.loss<0 || !Array.isArray(c.plan) ||
    !c.plan.every(e=>e && a.seen.includes(e.id) && Number.isSafeInteger(e.n) && e.n>0) ||
    new Set(c.plan.map(e=>e.id)).size!==c.plan.length)return false;
  for(const r of a.rows){
    if(r.bound===undefined)continue;
    if(reaperTier(p)<9 || !['core','lost','restored'].includes(r.bound) || r.lock || r.team)return false;
    if(r.bound==='core'){if(!r.hp)return false;}
    else if(r.out || r.d.grade<2 || r.hp!==(r.bound==='lost'?0:r.d.max))return false;
  }
  const v=courtStats(a);
  return Number.isSafeInteger(v.load) && [v.atk,v.max,v.guard,v.speed].every(Number.isFinite) &&
    (v.load?v.hp>0:!c.loss && c.seat!==4) && (!c.formed || reaperTier(p)>=9) &&
    (c.preferred!==4 || reaperTier(p)>=9);
}
function recordCourt(a){
  const plan=new Map();
  for(const r of a.rows)if(r.bound==='core'){
    const key=soulSignature(r.d);plan.set(key,(plan.get(key)||0)+r.n);
  }
  a.court.plan=Array.from(plan,([id,n])=>({id,n}));
}
export function shatterCourt(a){
  if(!a.court.plan.length)recordCourt(a);
  a.court.seat=0;a.court.loss=0;
  a.rows=a.rows.filter(r=>{
    if(r.bound!=='core')return true;
    if(a.guard===r.id)a.guard=0;
    if(r.d.grade<2)return false;
    r.bound='lost';r.hp=0;r.out=false;
    return true;
  });
}
// 切換御座不回滿血，增加素材時只增加該份生命。復活與再融合分開確認。
export function courtOrder(p,op,id=0,qty=Infinity){
  const a=p.legion;
  if(!a || reaperTier(p)<7 || !Number.isSafeInteger(id) || id<0 ||
    !(qty===Infinity || Number.isSafeInteger(qty) && qty>0))return '';
  const c=a.court??courtBase();
  if(op==='seat'||op==='royal'){
    const k=op==='seat'?id:c.seat?0:c.preferred;
    if(k>4 || k && p.carry || k===4 && (reaperTier(p)<9 || !courtStats(a).load))return '';
    a.court=c;c.seat=k;
    if(k)c.preferred=k;
    if(k===4)c.formed=true;
    return k?'御座 · '+courtSeats[k]:'已下座';
  }
  if(reaperTier(p)<9 || p.duel || p.raidForm)return '';
  if(op==='record' && courtStats(a).load){recordCourt(a);return '已記住融合配置';}
  if(!['merge','restore','repeat','best','reforge'].includes(op))return '';
  const wanted=new Map(c.plan.map(o=>[o.id,o.n]));
  const totals=new Map();
  for(const r of a.rows)if(r.bound==='core'){
    const sig=soulSignature(r.d);wanted.set(sig,Math.max(0,(wanted.get(sig)||0)-r.n));
  }
  const rows=[...a.rows].sort((l,r)=>r.d.grade-l.d.grade || r.d.max-l.d.max);
  let done=0,spent=0;
  for(const r of rows){
    if(id && r.id!==id || r.lock || r.bound==='core' || op==='merge' && r.bound)continue;
    const d=r.d,key=soulSignature(d);
    let n=Math.min(r.n,qty-done);
    if(op==='restore'){
      if(r.bound!=='lost')continue;
      const cost=soulCostMP(p,d,true);
      n=Math.min(n,Math.floor((a.mp+1e-8)/cost));
      if(!n)continue;
      spent+=cost*n;a.mp=Math.max(0,a.mp-cost*n);
    }else{
      if(!r.hp || op==='reforge' && r.bound!=='restored' || op==='best' && r.bound)continue;
      if(op==='repeat')n=Math.min(n,wanted.get(key)||0);
      if(!n)continue;
      wanted.set(key,(wanted.get(key)||0)-n);
    }
    const part=n===r.n?r:{...r,id:++a.seq,n};
    if(part!==r){r.n-=n;a.rows.push(part);}
    if(a.guard===part.id)a.guard=0;
    part.team=0;
    if(op==='restore'){part.bound='restored';part.hp=d.max;}
    else part.bound='core';
    done+=n;
    if(done===qty || op==='best')break;
  }
  if(!done)return '';
  a.court=c;
  // 相同首領可多次投入。合併完全相同的隊列，不讓長期收藏逐隻撐大存檔。
  a.rows=a.rows.filter(r=>{
    if(!r.bound || r.id===a.guard)return true;
    const key=JSON.stringify([r.bound,r.out,r.hp,r.d]);
    const prior=totals.get(key);
    if(!prior){totals.set(key,r);return true;}
    prior.n+=r.n;return false;
  });
  return op==='restore'?'復活 '+done+' 隻 · 消耗 '+Math.ceil(spent)+' MP，請再融合':'融合 '+done+' 隻 · 已投入 '+courtStats(a).load+' 槽';
}
