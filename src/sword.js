import { validSwordSkills } from './sword-tree.js';
import { bladeCost, swordLimit, lotusTime, bladeAnswer } from './sword-combat.js';
import { SWORDSMAN, swordArts, swordPaths, swordStats } from './sword-data.js';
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
  return !!a?.tree && validSwordSkills(p) && Object.keys(a.tree).length===3 && Object.keys(swordPaths).every(k=>integer(a.tree[k],5))
    && swordPoints(p)>=0 && integer(a.intent,swordLimit(a)) && integer(a.chain,3)
    && time(a.window,swordStats(a.tree).window) && !!a.chain===!!a.window
    && time(a.guard,Math.max(swordStats(a.tree,a.sp).guard,a.sp?.lotusGuard?lotusTime(a):0)) && time(a.riposte,bladeAnswer(a));
}
export function tickSword(a,dt) {
  for(const k of ['window','guard','riposte']) a[k]=Math.max(0,a[k]-dt);
  if(a.buff) for(const k of Object.keys(a.buff)) {
    a.buff[k]-=dt;
    if(a.buff[k]<=0) delete a.buff[k];
  }
  if(!a.window) a.chain=0;
}
export function prepareSword(p,key,emit) {
  const a=p.swordplay,cost=bladeCost(a,key);
  if(!a || a.intent<cost) {emit('note','需要 '+cost+' 點劍意 · 用三連劍或挑月斬蓄力');return false;}
  const s=a.sp??{};
  if(key==='storedEdge' && a.intent===swordLimit(a)) {emit('note','劍意已滿');return false;}
  a.intent-=cost;
  if(key==='bladeGuard') a.guard=Math.max(a.guard,swordStats(a.tree,s).guard);
  if(key==='lotusGuard') a.guard=Math.max(a.guard,lotusTime(a));
  if(key==='storedEdge') a.intent=Math.min(swordLimit(a),a.intent+(s.deepStore?5:3));
  if(key==='windCut') p.career.sprint=Math.max(p.career.sprint,swordArts.windCut.speed+.5*(s.footwork||0));
  if(key==='starArray'||key==='edgeDomain') {
    a.buff??={};
    a.buff[key]=key==='starArray'?7+(s.arrayHeart||0):6+(s.clearSky||0);
  }
  if(swordArts[key].kind==='開關') {
    if(a.stance===key) delete a.stance;
    else a.stance=key;
  }
  return true;
}
export function parrySword(p,emit) {
  const a=p.swordplay;
  if(!a?.guard) return false;
  a.guard=0;a.riposte=bladeAnswer(a);
  a.intent=Math.min(swordLimit(a),a.intent+2+(a.sp?.mirrorGuard||0));
  if(a.sp?.swordBreath) p.hp=Math.min(p.max,p.hp+2*a.sp.swordBreath);
  emit('note','格擋成功！'+a.riposte+' 秒內出劍反擊');
  return true;
}
