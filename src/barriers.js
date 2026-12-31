import { petBundles, scatterLoot } from './pet-loot.js';
import { BASE, drop } from './data.js';
import { area } from './regions.js';
import { progressMission } from './careers.js';
import { gearBonus } from './equipment.js';
import { fashionStat } from './fashion-power.js';
import { talentStat } from './talent-data.js';

// 每側只取最前方的實體，關閉的門會擋住後方路障。以面向玩家的柱面判定射程。
export function barrierTargets(p,walls,range,radial=false) {
  const targets=[];
  for(const dir of radial?[-1,1]:[p.dir]) {
    let front,dist=Infinity;
    for(const wall of walls) {
      const dx=(wall.x-p.x)*dir,edge=Math.max(0,dx-wall.w/2);
      if(dx>0 && edge<=range && edge<dist) {front=wall;dist=edge;}
    }
    if(front?.hp>0 && !front.door && p.y>BASE-front.h) {
      targets.push({block:front,x:p.x+dir*dist,y:Math.max(BASE-front.h+1,p.y-22),dir});
    }
  }
  return targets;
}

// 玩家技能沿用拆障加成。夥伴每次普攻拆一點（試玩值），不觸發擊殺與吸血。
export function damageBarrier(s,target,emit,cue,impact=0,random=Math.random) {
  const p=s.hero,b=target.block;
  if(!b.hp || b.door) return;
  const power=impact || (cue?.unit?1:1+talentStat(p,'smash')+fashionStat(p,'smash')+gearBonus(p,'smash')+Number(p.career.branch===2));
  const amount=Math.min(b.hp,power);
  b.hp=Math.max(0,b.hp-power);
  emit('hit','',target.x,target.y,cue,{amount,source:cue?.unit?'spirit':'hero',kind:'pillar',target:b});
  if(b.hp) return;
  progressMission(s,2,emit);
  scatterLoot(area(s.floor),b.x,petBundles(p,()=>({gear:1}),random));
  emit('break',b.secret?'發現密室！在入口按 E':'路障已破壞',b.x,BASE-42);
}
