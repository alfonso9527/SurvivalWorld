import { ASSASSIN, freshAssassin, assassinKit, assassinTree } from './assassin-data.js';
import { hiddenAssassin, shadowScene, shadowDefense, shadowEvade } from './assassin-state.js';
import { shadowTrail } from './assassin-hits.js';
import { newHero, STEP, BASE } from './data.js';
import { summonTierEnd } from './summon-data.js';
import { bound } from './physics.js';

export function assassinRival(tier) {
  const r=newHero(0,()=>.45,true);
  r.rank=summonTierEnd(tier-1)+1;r.color=3;r.max=95+42*tier;
  r.assassin=freshAssassin(Object.fromEntries(Object.values(assassinTree).filter(d=>d.tier<=tier).map(d=>[d.key,1])));
  Object.assign(r.career,{job:ASSASSIN,stage:'play',slots:[...assassinKit.arts]});
  return r;
}
// 試影對手在地面標出鎖定範圍。玩家可離開、跳過低斬或靠隱匿避開。
export function assassinDecision(s,p,d,emit,guard,random) {
  const r=s.hero,m=shadowScene(r,s.floor);
  d.decision-=STEP;
  if(hiddenAssassin(p)) {d.mark=null;d.decision=.65;return {};}
  if(d.mark) {
    if(d.decision>0) return {};
    const {key,left,right,high,dir}=d.mark;
    d.mark=null;d.cast=key;d.decision=1.48-.07*d.tier;
    const x=(left+right)/2;
    shadowTrail(m,r.x,r.y,x-dir*25,BASE,'step');
    r.x=bound(x-dir*25,d.bounds[0]+22,d.bounds[1]-9);r.dir=dir;r.swing=.21;
    shadowTrail(m,r.x,BASE-16,x,BASE-20,'back',4);
    if(p.x>=left && p.x<=right && (high || p.y>BASE-42) && !p.hurt && !p.career.ward && !shadowEvade(p,random)) {
      const loss=shadowDefense(p,Math.max(1,6+2*d.tier-guard),emit);
      p.hp=Math.max(0,p.hp-loss);p.hurt=.42;
      emit('hurt','',p.x,p.y-22,null,{amount:loss,source:'hurt'});
    }
    return {};
  }
  const dir=Math.sign(p.x-r.x)||1;
  if(d.decision>0) return {axis:Math.abs(p.x-r.x)>120?dir:0};
  const signature=['','throat','pincer','huntSoul','bloodCut','blinkChain','sixSides','lastBreath','shadowSwarm','calamity'];
  const high=d.pattern%3===2,key=['ambush','knifeDance',signature[d.tier]][d.pattern++%3];
  const width=high?55+3*d.tier:38;
  d.mark={key,high,dir:p.dir,left:p.x-width,right:p.x+width};
  d.duration=d.decision=1.1-.04*d.tier;r.vx=0;
  return {};
}
