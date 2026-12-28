import { martialMana } from './combat-attributes.js';
import { bladeRoutes, bookFor, routeFor, routeSlots } from './blade-routes.js';
import { bladeMotion, gainFocus } from './sword-focus.js';
import { swordArts } from './sword-data.js';
import { known, equipArt, equippedArt } from './careers.js';
import { summonLevel } from './summon-data.js';
import { area } from './regions.js';
import { obstacles } from './physics.js';

export function canBindRoute(p,t) {
  return !!p.swordplay && Number.isInteger(t) && t>=0 && t<=summonLevel(p.rank).tier && routeFor(t).every(k=>known(p,k));
}
export function bindRoute(p,t) {
  if(!canBindRoute(p,t)) return false;
  const keys=routeFor(t),slots=routeSlots(t);
  for(const [i,key] of keys.entries()) {
    if(equippedArt(p,slots[i])!==key && !equipArt(p,slots[i],key)) return false;
  }
  return true;
}
// 只依實際命中的刀技推進。換樓或超過時限後不能接續上一段。
export function linkBlade(p,field,key,emit) {
  const a=p.swordplay,m=bladeMotion(a);
  if(m.auto || m.stop) return;
  const prior=m.link;
  const follow=prior?.field===field && prior.next===key;
  if(!follow && prior?.field===field && key==='drawCut' && m.perfect) return;
  const tier=follow?prior.tier:bladeRoutes.findIndex(route=>route[0]===key);
  const index=follow?prior.index+1:1;
  const next=bladeRoutes[tier]?.[index];
  m.link=next?{tier,index,next,time:1.6,field}:null;
  if(follow && !next) {
    a.mp=Math.min(martialMana(p),a.mp+8);
    gainFocus(a,10);
    emit('note',tier+' 階連招完成 · MP +8　劍心 +10');
  }
}
// 一套只扣一次劍心、MP 和自身冷卻。內部沿用原刀技、牆壁、命中、位移與延遲攻擊。
export function beginBook(p,field,key) {
  const m=bladeMotion(p.swordplay);
  m.link=m.draw=m.hold=null;
  m.auto={key,field,steps:bookFor(key).steps,index:0,wait:0};
}
export function playBook(s,dt,cut) {
  const p=s.hero,a=p.swordplay,m=bladeMotion(a),book=m.auto;
  if(!book) return;
  if(area(s.floor)!==book.field || s.travel || p.carry || p.hp<=0 || s.duel?.result) {m.auto=null;return;}
  book.wait-=dt;
  if(book.wait>1e-8) return;
  const key=book.steps[book.index++],art=swordArts[key];
  const walls=obstacles(s);
  const target=book.field.enemies.filter(o=>o.hp>0 && Math.abs(o.y-p.y)<90 &&
    !walls.some(w=>(w.x-o.x)*(w.x-p.x)<0)).sort((x,y)=>Math.abs(x.x-p.x)-Math.abs(y.x-p.x))[0];
  if(target) p.dir=Math.sign(target.x-p.x)||p.dir;
  // 未學會來源技能也能使出合招，但不贈送其常駐增益或技能等級。
  if(a.sp?.[key] && (key==='starArray' || key==='edgeDomain')) {
    a.buff??={};
    a.buff[key]=key==='starArray'?7+(a.sp.arrayHeart||0):6+(a.sp.clearSky||0);
  }
  if(key==='windCut') p.career.sprint=Math.max(p.career.sprint,art.speed+.5*(a.sp?.footwork||0));
  m.perfect=key==='sunPierce' && book.steps[book.index-2]===key;
  m.charge=0;
  book.current=key;
  p.career.flash=.42;
  cut(key);
  m.perfect=false;
  if(book.index===book.steps.length) m.auto=null;
  else book.wait+=book.key==='firstScroll'?.062:book.key==='secondScroll'?.11:
    key==='sunPierce'?.25:art.strikes>=5?.28:.18;
}
