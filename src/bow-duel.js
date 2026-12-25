import { ARCHER, bowKit, freshBow, bowTree } from './bow-data.js';
import { bowScene, bowEvade, bowDefense } from './bow-state.js';
import { bowTrace } from './bow-shot.js';
import { newHero, STEP, BASE } from './data.js';
import { summonTierEnd } from './summon-data.js';

// 轉階對手各階展示一招。瞄準時留下可躲避的落點，箭雨需離開範圍，平射可跳過。
export function bowRival(tier) {
  const r=newHero(0,()=>.45,true);
  r.rank=summonTierEnd(tier-1)+1;r.color=3;r.max=90+34*tier;
  r.bow=freshBow(Object.fromEntries(Object.values(bowTree).filter(d=>d.tier<=tier).map(d=>[d.key,1])));
  Object.assign(r.career,{job:ARCHER,stage:'play',slots:[...bowKit.arts]});
  return r;
}
export function bowDecision(s,p,d,emit,guard) {
  const r=s.hero,m=bowScene(r,s.floor),dir=Math.sign(p.x-r.x)||r.dir;
  d.decision-=STEP;
  r.dir=dir;
  if(d.mark) {
    if(d.decision>0) return {};
    const {key,left,right,rain}=d.mark;
    d.mark=null;d.cast=key;d.decision=1.35-.05*d.tier;r.swing=.24;
    const x=(left+right)/2;
    bowTrace(m,rain?x:r.x,rain?20:r.y-22,x,BASE-20,rain?'rain':'pierce',3);
    if(p.x>=left && p.x<=right && (rain || p.y>BASE-48) && !p.hurt && !p.career.ward && !bowEvade(p)) {
      const loss=bowDefense(p,Math.max(1,7+d.tier-guard),emit);
      p.hp=Math.max(0,p.hp-loss);p.hurt=.38;
      emit('hurt','',p.x,p.y-18,null,{amount:loss,source:'hurt'});
    }
    return {};
  }
  if(d.decision>0) return {axis:Math.abs(p.x-r.x)>205?dir:Math.abs(p.x-r.x)<92?-dir:0};
  const signature=['','bowStep','weakShot','skyRain','soulVolley','crossBow','heartVolley','starFallBow','voidSeal','starPierce'];
  const key=[signature[d.tier],'shaftRain','drawBow'][d.pattern++%3];
  const radius=36+3*d.tier;
  d.mark={key,left:p.x-radius,right:p.x+radius,rain:['shaftRain','skyRain','starFallBow','voidSeal'].includes(key)};
  d.duration=d.decision=1.2-.05*d.tier;r.vx=0;
  return {};
}
