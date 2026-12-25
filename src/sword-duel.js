import { breakFocus } from './sword-focus.js';
import { newHero, STEP, BASE } from './data.js';
import { summonTierEnd } from './summon-data.js';
import { bladeShape } from './sword-combat.js';
import { swordTree } from './sword-tree.js';
import { SWORDSMAN, swordKit } from './sword-data.js';
import { freshSword, parrySword } from './sword.js';
import { realmBounds } from './promotion-data.js';

// 刀客試煉採用同職招式。起手時鎖定方向，在預告的區域內落刀，節奏與生命均為試玩值。
export function swordRival(tier) {
  const r=newHero(0,()=>.45,true);
  Object.assign(r,{rank:summonTierEnd(tier-1)+1,color:3,swordplay:freshSword(),max:100+28*tier});
  Object.assign(r.career,{job:SWORDSMAN,stage:'play',slots:[...swordKit.arts]});
  r.swordplay.sp=Object.fromEntries(Object.values(swordTree).filter(d=>d.tier<=tier).map(d=>[d.key,d.max]));
  return r;
}
export function swordDuelDamage(emit) {
  return (m,amount,cue,source,critical)=>{
    const loss=Math.min(m.hp,amount);
    m.hp-=loss;m.hurt=.12;
    emit(critical?'critical':'hit','',m.x,m.y-18,cue,{amount:loss,source,critical,target:m});
  };
}
export function swordDecision(r,p,d,emit,guard) {
  const dx=p.x-r.x,dir=Math.sign(dx)||r.dir,gap=Math.abs(dx);
  d.decision-=STEP;
  if(d.mark) {
    if(d.decision>0) return {};
    const {key,left,right}=d.mark;
    d.cast=key;d.mark=null;d.decision=1.38-.06*d.tier;
    r.swing=.34;r.combo=1-r.combo;
    Object.assign(r.career,{fx:key,flash:.42});
    if(p.x>=left && p.x<=right && p.y>BASE-45 && !p.hurt && !p.career.ward && !parrySword(p,emit)) {
      const loss=Math.max(1,8+d.tier+(key==='thousandCuts'?5:0)-guard);
      p.hp=Math.max(0,p.hp-loss);breakFocus(p,loss);p.hurt=.38;
      emit('hurt','',p.x,p.y-18,null,{amount:loss,source:'hurt'});
    }
    return {};
  }
  if(!r.swing) r.dir=dir;
  if(gap>72) return {axis:dir};
  if(d.decision>0) return {};
  const signature=['','swiftPierce','cragCut','flyingBlade','shadowChase','rainBlades','sunPierce','thunderCut','fallingSky','worldCut'][d.tier];
  const pattern=[signature,'moonCut','drawCut',d.tier<4?'windCut':'thousandCuts'];
  const key=pattern[d.pattern++%pattern.length],spec=bladeShape(r.swordplay,key);
  r.vx=0;r.dir=dir;
  d.mark={key,left:Math.max(realmBounds[0],r.x-(spec.radial||dir<0?spec.range:13)),
    right:Math.min(realmBounds[1],r.x+(spec.radial||dir>0?spec.range:13))};
  d.decision=d.duration=1.15-.048*d.tier;
  return {};
}
