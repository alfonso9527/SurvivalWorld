import { validCourt } from './sovereign.js';
import { adamId, adamRate, autoPact, trialLoan } from './adam-data.js';
import { REAPER, initLegion, reaperKit, reaperTier, reaperTree, reaperMana, reaperGain, royalHeart, legionLimit, reaperSP } from './reaper-data.js';
import { soulCostMP, soulSpec, soulSignature, soulWeight, validSoulSpec } from './soul-index.js';
import { rankLife } from './talents.js';
import { effectiveChance } from './luck.js';

// 同一種、同一狀態的單位合併記錄。受傷、出戰、撤回或分隊時才拆出個體。
export const soulLoad=(a,active=false)=>a.rows.reduce((s,r)=>s+(!r.bound && (!active || r.out)?r.n*soulWeight(r.d):0),0);
export const soulCount=a=>a.rows.reduce((s,r)=>s+(r.out?r.n:0),0);
export const soulPrice=soulCostMP;
export function becomeReaper(p) {
  if(p.legion || p.duel || p.carry || p.raidDrop || p.career.stage!=='play') return false;
  for(const k of ['pack','blood','assassin','bow','swordplay','divine']) delete p[k];
  const a=p.career;
  Object.assign(a,{job:REAPER,slots:[...reaperKit.arts],learned:[],timers:{},fx:'',flash:0,sprint:0,ward:0});
  delete a.primary;delete a.legacyBasics;
  initLegion(p);rankLife(p);
  return true;
}
export function graveEligible(p) {
  return !!p.graveSeal && (p.graveSeal.birth || p.graveSeal.token || p.graveSeal.bosses>=3);
}
export function graveVictory(p,m,random,emit) {
  if(p.legion || m.practice || m.trial || p.career.stage!=='play') return;
  const boss=m.kind==='king' || m.boss || m.eventBoss;
  if(!boss && !m.big && !m.elite) return;
  const g=p.graveSeal??={bosses:0};
  if(boss) g.bosses=Math.min(3,g.bosses+1);
  if(!g.token && random()<.03) {g.token=true;emit('bank','獲得冥王信物 · V 查看死靈君王轉職');}
  else if(boss) emit('note','冥界試煉 '+g.bosses+' / 3 · V 查看');
}
export function keepSoul(p,d,n=1,out=false) {
  const a=p.legion,id=soulSignature(d);
  if(!Number.isSafeInteger(n) || n<1 || !validSoulSpec(d) || soulLoad(a)+n*soulWeight(d)>legionLimit(p) ||
    d.grade>=2 && (n!==1 || a.rows.some(r=>!r.bound && soulSignature(r.d)===id))) return false;
  if(!a.seen.includes(id)) a.seen.push(id);
  const row=a.rows.find(r=>!r.bound && r.hp===d.max && !r.lock && !r.team && r.out===out && JSON.stringify(r.d)===JSON.stringify(d));
  if(row) row.n+=n;
  else a.rows.push({id:++a.seq,d,n,hp:d.max,out,team:0,lock:false});
  return true;
}
export function leaveSoul(p,m,f,raidTier) {
  if(!p.legion || m.practice || m.trial || m.hp>0 || m.career) return;
  const d=soulSpec(m,raidTier??m.tier??reaperTier(p),raidTier!==undefined);
  if(!validSoulSpec(d)) return;
  if(d.id===adamId && [...p.legion.rows,...p.legion.souls].some(r=>!r.bound && r.d.id===adamId)) return;
  const a=p.legion;
  const soul={id:++a.seq,d,tries:0,x:Math.round(m.x),floor:f.n,room:f.room??-1};
  a.souls.push(soul);
  return soul;
}
export function leaveAdamSoul(p,m,f,damage){
  if(!m.adam || !Number.isFinite(damage) || damage<=0)return;
  const soul=leaveSoul(p,m,f);
  if(soul)soul.adamContribution=damage;
}
export function localSouls(s) {
  const a=s.hero.legion;
  if(!a.souls.length) return a.souls;
  const held=new Set(a.rows.filter(r=>!r.bound && r.d.grade>=2).map(r=>soulSignature(r.d)));
  return a.souls.filter(v=>!held.has(soulSignature(v.d)) &&
    (v.d.grade===3 || v.floor===s.floor.n && v.room===(s.floor.room??-1)));
}
export function callChance(p,v,boost=false) {
  if(v.d.id===adamId) return adamRate(v);
  const diff=reaperTier(p)-v.d.tier,awake=royalHeart(p);
  if(awake && diff>0) return 1;
  const raw=[.8,.5,.25,.1,.1][v.d.grade]+diff*.05+effectiveChance(p,'event')/10000;
  const last=v.tries===2;
  const natural=Math.min(.95,Math.max(.01,raw)*(awake?2:1)*(last?2:1));
  return Math.min(1,natural+(last && boost?.2:0));
}
export const lastPrice=d=>soulWeight(d)*2;
// 只有末日都市滿編試演可讓赤鐵戰豬讓位。先試算，呼喊失敗或無法締約都不會失去援軍。
export function pactRows(s,d) {
  const p=s.hero,a=p.legion;
  let need=soulLoad(a)+soulWeight(d)-legionLimit(p);
  if(need<=0) return a.rows;
  if(d.id!==adamId || !trialLoan(s.elevator)) return null;
  const next=[];
  for(const r of a.rows) {
    if(need>0 && !r.bound && r.d.id==='boar' && r.d.grade===0 && r.d.tier===9 && !r.lock && !r.team && r.id!==a.guard) {
      const n=Math.min(need,r.n);
      need-=n;
      if(n<r.n) next.push({...r,n:r.n-n});
    } else next.push(r);
  }
  return need?null:next;
}
export function commandSouls(s,id,boost=false,random=Math.random) {
  const p=s.hero,a=p.legion;
  if(!a || s.duel || s.dead || s.travel || (!id && !royalHeart(p))) return '';
  const list=localSouls(s).filter(v=>!id || v.id===id);
  if(!list.length) return '此處沒有可呼喊的殘魂';
  let won=0,lost=0,remain=0,skip=0,low=0,duplicate=0;
  const gone=new Set();
  for(const v of list) {
    const d=v.d;
    if(d.grade>=2 && a.rows.some(r=>!r.bound && soulSignature(r.d)===soulSignature(d))) {duplicate++;continue;}
    const rows=pactRows(s,d);
    if(!rows) {skip++;continue;}
    const extra=d.id!==adamId && boost && v.tries===2 && callChance(p,v)<1?lastPrice(d):0;
    if(a.mp<extra) {low++;continue;}
    a.mp-=extra;
    if(d.id===adamId && autoPact(s.elevator) || random()<callChance(p,v,!!extra)) {
      const current=a.rows;
      a.rows=rows;
      if(!keepSoul(p,d)) {a.rows=current;continue;}
      gone.add(v);won++;
    }
    else if(++v.tries===3) {gone.add(v);lost++;}
    else remain++;
  }
  a.souls=a.souls.filter(v=>!gone.has(v));
  return ['臣服吧，亡靈',won?'臣服 '+won:'',lost?'消散 '+lost:'',remain?'未回應 '+remain:'',
    skip?'容量不足 '+skip:'',low?'MP 不足 '+low:'',duplicate?'已有此首領':''].filter(Boolean).join(' · ');
}
export function splitSoul(a,r,n) {
  if(n>=r.n) return r;
  r.n-=n;
  const part={...r,id:++a.seq,n};
  a.rows.push(part);
  return part;
}
// 撤回與復活之後合併同一狀態，避免大量反覆編隊產生永久的零散隊列。
function joinLegion(a) {
  const first=new Map();
  a.rows=a.rows.filter(r=>{
    if(r.id===a.guard || r.d.grade>=2) return true;
    const key=JSON.stringify([r.bound,r.d,r.hp,r.out,r.lock,r.team]);
    if(!first.has(key)) {first.set(key,r);return true;}
    first.get(key).n+=r.n;return false;
  });
}
export function legionOrder(p,cmd,id=0,qty=Infinity,team=0) {
  const a=p.legion;
  if(!a || !(qty===Infinity || Number.isSafeInteger(qty) && qty>0) || !Number.isInteger(team) || team<0 || team>5) return '';
  const actions=['send','back','revive','lock','team','free','guard'];
  if(!actions.includes(cmd) || !id && ['guard','lock','team'].includes(cmd)) return '';
  let done=0;
  for(const r of [...a.rows]) {
    if((id && r.id!==id) || (!id && team && r.team!==team)) continue;
    if(r.bound && (r.bound!=='core' || !['send','back'].includes(cmd)))continue;
    if(cmd==='guard') {a.guard=r.id;return '已指定死亡置換目標';}
    if(cmd==='send' && (r.out || !r.hp) || cmd==='back' && !r.out || cmd==='revive' && r.hp || cmd==='free' && r.lock) continue;
    const price=!r.bound && (cmd==='send'||cmd==='revive')?soulPrice(p,r.d,cmd==='revive'):0;
    const n=Math.min(r.n,qty-done,price?Math.floor((a.mp+1e-8)/price):Infinity);
    if(!n) continue;
    const part=splitSoul(a,r,n);
    a.mp=Math.max(0,a.mp-n*price);
    if(cmd==='send' || cmd==='back') part.out=cmd==='send';
    if(cmd==='revive') part.hp=part.d.max;
    if(cmd==='team') part.team=team;
    if(cmd==='lock') part.lock=!part.lock;
    if(cmd==='free') {
      a.rows.splice(a.rows.indexOf(part),1);
      if(a.guard===part.id) a.guard=0;
    }
    done+=n;
  }
  if(done) joinLegion(a);
  return done?({send:'出征',back:'撤回',revive:'復活',team:'編隊',lock:'更新鎖定',free:'解除契約'})[cmd]+' × '+done:'無符合條件的亡靈或 MP 不足';
}
// 每個出戰槽的暫定維持費。每秒按同一費率回算必須收回的最少數量。
export const soulUpkeep=world=>world?.01:.02;
export function legionTick(p,dt,world,emit) {
  const a=p.legion,rate=soulUpkeep(world),gain=reaperGain(p);
  a.resist=Math.max(0,a.resist-dt);
  const net=gain-soulLoad(a,true)*rate;
  a.mp=Math.min(reaperMana(p),Math.max(0,a.mp+net*dt));
  if(a.mp>0 || net>=-1e-8) return;
  let debt=-net,total=0;
  for(const r of a.rows.filter(r=>r.out && !r.bound).sort((u,v)=>u.d.grade-v.d.grade)) {
    const cost=soulWeight(r.d)*rate;
    const count=Math.min(r.n,Math.ceil((debt-1e-8)/cost));
    splitSoul(a,r,count).out=false;
    total+=count;debt-=count*cost;
    if(debt<=1e-8) break;
  }
  if(total) joinLegion(a);
  if(total) emit('note','魔力不足 · 撤回 '+total+' 隻，按 3 收兵回魔');
}
export function validLegion(p) {
  const a=p.legion,g=p.graveSeal;
  const nat=n=>Number.isSafeInteger(n)&&n>=0;
  const bool=b=>typeof b==='boolean';
  if(g!==undefined && (!g || !nat(g.bosses) || g.bosses>3 || ![g.birth,g.token].every(b=>b===undefined || bool(b)))) return false;
  if(p.career.job!==REAPER) return a===undefined;
  if(g || !a || !a.sp || Array.isArray(a.sp) || typeof a.sp!=='object' || !nat(a.seq) || !nat(a.guard) ||
    !nat(a.weapon) || a.weapon>Math.min(6,reaperTier(p)) || !Number.isFinite(a.mp) || a.mp<0 || a.mp>reaperMana(p)+1e-6 ||
    !Number.isFinite(a.resist) || a.resist<0 || a.resist>60 || !Array.isArray(a.rows) || !Array.isArray(a.souls) ||
    !Array.isArray(a.seen) || a.seen.some(k=>typeof k!=='string'||!/^[\w-]+$/.test(k))) return false;
  for(const [k,n] of Object.entries(a.sp)) if(n!==1 || !Object.hasOwn(reaperTree,k) || reaperTree[k].innate || reaperTree[k].tier>reaperTier(p)) return false;
  const ids=new Set(),bosses=new Set();
  for(const v of [...a.rows,...a.souls]) {
    if(!v || !nat(v.id) || !v.id || v.id>a.seq || ids.has(v.id) || !validSoulSpec(v.d)) return false;
    ids.add(v.id);
  }
  for(const r of a.rows) {
    const id=soulSignature(r.d);
    if(!a.seen.includes(id) || !nat(r.n) || !r.n || !Number.isFinite(r.hp) || r.hp<0 || r.hp>r.d.max ||
      !bool(r.out) || !bool(r.lock) || r.out && !r.hp || !nat(r.team) || r.team>5) return false;
    if(!r.bound && r.d.grade>=2) {if(r.n!==1 || bosses.has(id)) return false;bosses.add(id);}
  }
  if(!validCourt(p) || a.guard && !a.rows.some(r=>!r.bound && r.id===a.guard)) return false;
  if(a.souls.filter(v=>v.d.id===adamId).length>Number(!bosses.has(adamId))) return false;
  return a.souls.every(v=>
    (v.adamContribution===undefined || v.d.id===adamId && Number.isFinite(v.adamContribution) && v.adamContribution>0) &&
    nat(v.tries) && v.tries<3 && nat(v.floor) && Number.isSafeInteger(v.room) && Number.isFinite(v.x)) &&
    reaperSP(p)>=0 && soulLoad(a)<=legionLimit(p);
}
