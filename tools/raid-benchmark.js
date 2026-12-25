import { artInputs } from '../src/skill-bar.js';
import { bladeCost, focusCost } from '../src/sword-focus.js';
import { SWORDSMAN } from '../src/sword-data.js';
import assert from 'node:assert/strict';
import { raidTrial } from '../src/promotion-trial.js';
import { havenTrial } from '../src/haven-trial.js';
import { beginRaid, advanceRaid } from '../src/raid.js';
import { SUMMONER, summonTierEnd } from '../src/summon-data.js';
import { raidPools } from '../src/raid-gear.js';
import { receiveRaidItem, toggleGear } from '../src/equipment.js';
import { defaultJobArts, JOBS } from '../src/careers.js';
import { STEP } from '../src/data.js';
import { fieldAt, valveAt, doorAt } from '../src/raid-rules.js';
import { raidRooms } from '../src/raid-rooms.js';
import { clockCenter } from '../src/raid-data.js';

// 只讀場上公開的提示，使用方向、跳躍和職業鍵完成機制。
function followRoom(d,p,m,input) {
  const r=d.room,a=d.wind&&d.mark;
  let goal=m.x+(p.x<m.x?-34:34);
  const clear=([l,h])=>goal<l-12 || goal>h+12;
  if(r.pool && !clear(r.pool.zone)) goal=clockCenter+(r.pool.zone[0]<clockCenter?-96:0);
  if(r.air<44) goal=r.bubble;
  if(r.heat>=73 && !r.cool) goal=valveAt[Number(p.x>clockCenter)];
  if(r.shield) goal=r.pole===r.shield?fieldAt[Number(r.shield<0)]:clockCenter;
  if(a) {
    switch(a.shape) {
      case 'quiet':return {};
      case 'mask':goal=m.x;input.attack=!r.mirrors || Math.abs(p.x-m.x)<45;break;
      case 'rail':goal=a.pad;input.jump=d.wind<.31 && p.grounded;break;
      case 'jump':input.jump=d.wind<.31 && p.grounded;break;
      case 'gap':case 'bubble':case 'beat':goal=(a.zones[0][0]+a.zones[0][1])/2;break;
      case 'side':goal=m.x-42*a.side;break;
      case 'close':goal=m.x+117*a.side;break;
      case 'aim':case 'gaps':
        goal=[-40,40,-75,75,-120,120,-160,160].map(dx=>clockCenter+dx).find(x=>
          a.zones.every(([l,h])=>x<l-16 || x>h+16))??goal;
        break;
      case 'vent':if(!a.done && (r.heat>=70 || d.wind<1.6)) goal=valveAt[Number(p.x>clockCenter)];break;
      case 'trace':goal=clockCenter+(a.tracks[0][0].x>clockCenter?-142:142);break;
      case 'choice':if(!a.done) goal=doorAt[0];break;
    }
  }
  if(r.play) goal=clockCenter+(r.play.tracks[0][0].x>clockCenter?-142:142);
  input.axis=Math.abs(goal-p.x)>7?Math.sign(goal-p.x):0;
  if(Math.abs(goal-p.x)>80 && a?.shape!=='mask') input.attack=false;
  return input;
}

// 使用固定種子、正常鍵位與物理更新。看到地面預警才選擇落點，過程不更改血量或位置。
function measure(tier,job,set) {
  const trained=job===SWORDSMAN && process.argv.includes('--trained');
  const special=job===SUMMONER || job===SWORDSMAN;
  const s=special?raidTrial(tier,set,job===SWORDSMAN,trained):havenTrial(true),h=s.hero;
  if(!special) {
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
  let prior=null,goal=clockCenter,seed=741,holding=false;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  while(!d.result && d.ticks*STEP<900) {
    const x=p.x;
    if(!tier && d.wind && prior!==d.mark) {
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
    if(trained && tier===9) {
      input.skill=false;input.attack=false;
      // 六鍵都是合招時，入場或受擊後以長按 J 的實際操作補足劍心。
      if(p.swordplay.focus<focusCost(p.career.primary)) {
        input.attack=true;input.attackStart=!holding;
      } else if(d.ticks%15===0) {
        for(const slot of [4,5,0,1,2,3]) {
          const key=slot===5?p.career.primary:p.career.slots[slot];
          if(p.swordplay.focus<focusCost(key) || p.career.timers[key] || bladeCost(p.swordplay,key)>p.swordplay.mp) continue;
          if(slot===4 && (!p.swordplay.focus || p.swordplay.mp<1)) continue;
          if(slot===5) input.attack=input.attackStart=true;
          else input[artInputs[slot]]=true;
          break;
        }
      }
    } else if(trained && d.ticks%30===0 && !input.skill) {
      for(const slot of [1,2,4]) {
        const key=p.career.slots[slot];
        if(p.swordplay.focus<focusCost(key) || p.career.timers[key] || bladeCost(p.swordplay,key)>p.swordplay.mp || p.swordplay.stance===key) continue;
        input[artInputs[slot]]=true;break;
      }
    } else if(p.swordplay && d.ticks%30===0 && !input.skill) {
      if(p.swordplay.focus>=focusCost('thousandCuts') && p.swordplay.mp>=bladeCost(p.swordplay,'thousandCuts') && !p.career.timers.thousandCuts) input.fifth=true;
      else if(p.swordplay.focus>=focusCost('drawCut') && p.swordplay.mp>=bladeCost(p.swordplay,'drawCut') && !p.career.timers.drawCut) input.second=true;
    }
    if(d.ticks%420===0 && p.pack) input.second=true;
    const keys=tier?followRoom(d,p,match.battle.floor.enemies[0],input):input;
    holding=trained && tier===9 && keys.attack && p.swordplay.focus<focusCost(p.career.primary);
    advanceRaid(match,keys,()=>{},random);
  }
  const seconds=Math.round(d.ticks*STEP);
  console.log(tier+' 階 '+raidRooms[tier].name+' '+JOBS[job].name+' · '+(set?'攻擊六件':'鋼鋒短劍')+' · '+seconds+' 秒 · 中招 '+d.hits+' 次');
  if(d.result!=='won' || seconds<(set?180:300) || seconds>600) failures.push([tier,job,set,seconds,d.result]);
}
const failures=[];
for(const set of ['', 'fang']) {
  for(let tier=0;tier<10;tier++) measure(tier,SWORDSMAN,set);
  if(process.argv.includes('--sword')) continue;
  for(let tier=0;tier<10;tier++) measure(tier,SUMMONER,set);
  for(let job=0;job<SUMMONER;job++)
    for(let tier=0;tier<(process.argv.includes('--all')?10:1);tier++) measure(tier,job,set);
}
assert.deepEqual(failures,[]);
