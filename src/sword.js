import { SWORDSMAN, swordArts, swordPaths, swordStats, intentLimit } from './sword-data.js';
import { summonLevel } from './summon-data.js';
export function freshSword(tree={chain:0,reach:0,guard:0}) {
  return {tree,intent:0,chain:0,window:0,guard:0,riposte:0};
}
export function swordPoints(p) {
  return summonLevel(p.rank).tier-Object.values(p.swordplay.tree).reduce((sum,n)=>sum+n,0);
}
export function trainSword(p,path) {
  if(!p.swordplay || p.duel || p.career.stage!=='play' || !Object.hasOwn(swordPaths,path) ||
    swordPoints(p)<=0 || p.swordplay.tree[path]>=5) return false;
  p.swordplay.tree[path]++;
  return true;
}
export function validSword(p) {
  const a=p.swordplay;
  if(p.career.job!==SWORDSMAN) return a===undefined;
  const integer=(n,max)=>Number.isInteger(n) && n>=0 && n<=max;
  const time=(t,max)=>Number.isFinite(t) && t>=0 && t<=max;
  return !!a?.tree && Object.keys(a.tree).length===3 && Object.keys(swordPaths).every(k=>integer(a.tree[k],5))
    && swordPoints(p)>=0 && integer(a.intent,intentLimit) && integer(a.chain,3)
    && time(a.window,swordStats(a.tree).window) && !!a.chain===!!a.window
    && time(a.guard,swordStats(a.tree).guard) && time(a.riposte,3);
}
export function tickSword(a,dt) {
  for(const k of ['window','guard','riposte']) a[k]=Math.max(0,a[k]-dt);
  if(!a.window) a.chain=0;
}
export function prepareSword(p,key,emit) {
  const a=p.swordplay,cost=swordArts[key].cost||0;
  if(!a || a.intent<cost) {emit('note','需要 '+cost+' 點劍意 · 用三連劍或挑月斬蓄力');return false;}
  a.intent-=cost;
  if(key==='bladeGuard') a.guard=swordStats(a.tree).guard;
  return true;
}
export function parrySword(p,emit) {
  const a=p.swordplay;
  if(!a?.guard) return false;
  a.guard=0;a.riposte=3;
  a.intent=Math.min(intentLimit,a.intent+2);
  emit('note','格擋成功！3 秒內出劍反擊');
  return true;
}
// 只改本次判定，不改共用招式資料。反擊加成和劍意都在確認命中後才結算。
export function swordStrike(a,key,spec) {
  const stats=swordStats(a.tree);
  let {range,scale=1}=spec;
  if(!key && a.chain===2) scale=stats.third;
  if(key==='drawCut') range=stats.range;
  if(key==='thousandCuts') scale=stats.finish;
  if(a.riposte) scale*=1+stats.counter/100;
  return {...spec,range,scale};
}
export function swordContact(a,key) {
  a.riposte=0;
  let gain=key==='moonCut'?2:0;
  if(!key) {
    a.chain=a.chain%3+1;
    a.window=swordStats(a.tree).window;
    gain=a.chain===3?2:1;
  }
  a.intent=Math.min(intentLimit,a.intent+gain);
}
