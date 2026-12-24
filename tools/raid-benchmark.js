import assert from 'node:assert/strict';
import { raidTrial } from '../src/promotion-trial.js';
import { havenTrial } from '../src/haven-trial.js';
import { beginRaid, advanceRaid } from '../src/raid.js';
import { SUMMONER, summonTierEnd } from '../src/summon-data.js';
import { raidPools } from '../src/raid-gear.js';
import { receiveRaidItem, toggleGear } from '../src/equipment.js';
import { defaultJobArts, JOBS } from '../src/careers.js';
import { STEP } from '../src/data.js';
import { clockCenter } from '../src/raid-data.js';

// 使用固定種子、正常鍵位與物理更新。看到地面預警才選擇落點，過程不更改血量或位置。
function measure(tier,job,set) {
  const s=job===SUMMONER?raidTrial(tier,set):havenTrial(true),h=s.hero;
  if(job!==SUMMONER) {
    Object.assign(h,{guild:{level:3},x:clockCenter,rank:summonTierEnd(tier)});
    h.career.job=job;h.career.branch=0;
    h.owned.blade=h.wear.blade=true;
    defaultJobArts(h);
    for(const o of raidPools[tier].filter(item=>item.set===set)) {
      receiveRaidItem(h,o);
      if(h.raidGear.wear[o.slot]!==o.id) toggleGear(h,o.id);
    }
  }
  const match=beginRaid(s),p=match.battle.hero,d=match.battle.duel;
  let prior=null,goal=clockCenter,seed=741;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  while(!d.result && d.ticks*STEP<900) {
    const x=p.x;
    if(d.wind && prior!==d.mark) {
      prior=d.mark;
      const {key,left,right}=d.mark;
      if(key==='sweep') goal=clockCenter+(x<clockCenter?35:-35);
      if(key==='refuge') goal=(left+right)/2;
      if(key==='hammer' || key==='echo') goal=x<clockCenter?right+24:left-24;
    }
    if(!d.wind || d.mark.key==='wave') goal=clockCenter+(x<clockCenter?-41:41);
    const input={attack:true,axis:Math.abs(goal-x)>6?Math.sign(goal-x):0,eat:p.hp<45,
      jump:d.wind>0 && d.wind<.29 && d.mark.key==='wave' && p.grounded};
    if(d.ticks%210===0 && !p.pack) input.skill=true;
    if(d.ticks%420===0 && p.pack) input.second=true;
    advanceRaid(match,input,()=>{},random);
  }
  const seconds=Math.round(d.ticks*STEP);
  console.log(tier+' 階 '+JOBS[job].name+' · '+(set?'攻擊六件':'鋼鋒短劍')+' · '+seconds+' 秒 · 中招 '+d.hits+' 次');
  assert.equal(d.result,'won');
  assert.ok(seconds>=(set?180:300) && seconds<=600);
}
for(const set of ['', 'fang']) {
  for(let tier=0;tier<10;tier++) measure(tier,SUMMONER,set);
  for(let job=0;job<SUMMONER;job++) measure(0,job,set);
}
