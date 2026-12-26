import { BLOOD, bloodKit, bloodTree } from './blood-data.js';
import { bloodDefense, bloodScene, bloodHeal, bloodSnapshot, addBlood } from './blood-state.js';
import { newHero, STEP, BASE } from './data.js';
import { summonTierEnd } from './summon-data.js';

export function bloodRival(tier) {
  const r=newHero(0,()=>.45,true);
  r.rank=summonTierEnd(tier-1)+1;r.color=3;r.max=400*(tier+1)**2;
  r.blood={pool:60,sp:Object.fromEntries(Object.values(bloodTree).filter(d=>d.tier<=tier).map(d=>[d.key,1])),resist:0,eternal:0};
  Object.assign(r.career,{job:BLOOD,stage:'play',slots:[...bloodKit.arts]});
  return r;
}
// 試血對手輪替低斬與指定範圍。預警結束才扣血，玩家避開時對手無法回復。
export function bloodDecision(s,p,d,emit,guard) {
  const r=s.hero,m=bloodScene(r,s.floor);
  d.decision-=STEP;
  if(d.mark) {
    if(d.decision>0) return {};
    const {key,left,right,high}=d.mark;
    d.mark=null;d.cast=key;d.decision=1.5-.07*d.tier;
    r.swing=.21;
    const shot=bloodSnapshot(r);
    addBlood(r,-1);
    m.trails.push({x:r.x,y:r.y-20,to:(left+right)/2,ty:BASE-22,key,left:.31,index:0});
    if(p.x>=left && p.x<=right && (high || p.y>BASE-42) && !p.hurt && !p.career.ward) {
      const loss=bloodDefense(p,Math.max(1,6+2*d.tier-guard),emit);
      p.hp=Math.max(0,p.hp-loss);p.hurt=.42;
      if(loss>0) bloodHeal(r,shot);
      emit('hurt','',p.x,p.y-22,null,{amount:loss,source:'hurt'});
    }
    return {};
  }
  const dir=Math.sign(p.x-r.x)||1;
  if(d.decision>0) return {axis:Math.abs(p.x-r.x)>120?dir:0};
  if(r.blood.pool<1) return r.hp>1?{giveBlood:true}:{};
  const signature=['','bnRip','bnLance','bnRain','bnBats','bnSpike','bnScythe','bnDomain','bnDisaster','bnRealm'];
  const high=d.pattern++%2===1,key=high?signature[d.tier]:'bnEdge';
  const width=high?55+3*d.tier:40;
  d.mark={key,high,dir,left:p.x-width,right:p.x+width};
  d.duration=d.decision=1.1-.04*d.tier;r.vx=0;
  return {};
}
