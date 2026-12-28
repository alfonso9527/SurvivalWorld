import { bowTier } from './bow-data.js';

// 暫定試玩值。各敵的留矢分開計，只有命中才可引爆。射日每輪最多引爆十二組。
export const huntGroup=100,sunGroups=12,mirrorTempo=.2,mirrorBurst=6;
export const huntHint='九階逐日追獵每 '+huntGroup+' 支未引爆留矢可另扣該敵 1% 生命上限。萬箭歸宗一次引爆，射日每輪最多 '+sunGroups+' 組，同一支箭只計一次。';
export const huntGroups=t=>Math.floor((t?.charged||0)/huntGroup);
export function chargeHunt(p,t,n,limit) {
  if(bowTier(p)===9) t.charged=Math.min(limit,(t.charged||0)+n);
}
export function huntRelease(ctx,o,solar=false) {
  const {m,p,damage}=ctx,t=m.targets.get(o);
  if(bowTier(p)!==9 || !t || !(o.hp>0 && o.max>0)) return;
  const groups=Math.min(huntGroups(t),solar?sunGroups:Infinity);
  if(!groups) return;
  const before=o.hp;
  // 練習靶被擊倒會在同一幀補滿，仍要消耗本次已結算的留矢。
  const paid=damage(o,o.max*(groups/100),false,'finish','percent');
  if(o.hp===before && !paid) return;
  // 射日只耗用留矢的引爆機會，箭身仍可回收。星矢再生留下的舊箭不能重複引爆。
  t.charged-=groups*huntGroup;
  m.huntFlashes??=[];
  if(m.huntFlashes.length>=24) m.huntFlashes.shift();
  m.huntFlashes.push({x:o.x,y:o.y-(o.big?42:22),at:m.seconds,groups,solar});
}
export function huntCue(p,m,key) {
  if(!p.bow || !m || key!=='allArrows' || !m.lock?.hp || bowTier(p)!==9) return '';
  const n=huntGroups(m.targets.get(m.lock));
  return n?'引爆 '+n+'%':'';
}
