import { newHero, STEP, BASE } from './data.js';
import { summonTierEnd } from './summon-data.js';
import { becomeReaper } from './legion.js';
import { legionDefense, graveField, spiritTrace } from './legion-battle.js';
import { reaperArts } from './reaper-data.js';

// 鏡像使用本階武技，雙刃低斬和落點技交替。試煉的傷害依關卡調整。
export function reaperRival(tier) {
  const r=newHero(0,()=>.45,true);
  r.rank=summonTierEnd(tier-1)+1;r.color=3;r.career.stage='play';
  becomeReaper(r);r.max=r.hp=360*(tier+1)**2;r.mirror=true;
  return r;
}
export function reaperDecision(s,p,d,emit,guard,random) {
  const r=s.hero,m=graveField(r,s.floor);
  d.decision-=STEP;
  const dir=Math.sign(p.x-r.x)||1;
  if(d.mark) {
    if(d.decision>0) return {};
    const {key,left,right,high}=d.mark;
    d.mark=null;d.cast=key;d.decision=1.4-.06*d.tier;
    r.swing=.23;r.dir=dir;
    m.cast={at:m.t,k:key,weapon:reaperArts[key].weapon};
    spiritTrace(m,r.x,r.y-23,{x:(left+right)/2,y:BASE},m.cast.weapon);
    if(p.x>=left && p.x<=right && (high || p.y>BASE-42) && !p.hurt && !p.career.ward) {
      const loss=legionDefense(p,Math.max(1,7+2*d.tier-guard),emit,r,high,random);
      p.hp=Math.max(0,p.hp-loss);p.hurt=.42;
      emit('hurt','',p.x,p.y-22,null,{amount:loss,source:'hurt'});
    }
    return {};
  }
  if(d.decision>0) return {axis:Math.abs(p.x-r.x)>130?dir:0};
  const high=d.pattern++%2===1,key=high?Object.values(reaperArts).find(v=>v.tier===d.tier).key:'nrCut';
  const width=high?53+3*d.tier:43;
  d.mark={key,high,dir,left:p.x-width,right:p.x+width};
  d.duration=d.decision=1.1-.04*d.tier;r.vx=0;
  return {};
}
