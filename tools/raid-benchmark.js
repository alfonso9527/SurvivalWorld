import { combatLab, selectLabBuild } from '../src/combat-lab.js';
import { MEDIUM } from '../src/divine-data.js';
import { labMask } from '../src/divine-ui.js';
import { artInputs } from '../src/skill-bar.js';
import { bladeCost, focusCost } from '../src/sword-focus.js';
import { SWORDSMAN } from '../src/sword-data.js';
import assert from 'node:assert/strict';
import { raidTrial } from '../src/promotion-trial.js';
import { REAPER } from '../src/reaper-data.js';
import { BLOOD } from '../src/blood-data.js';
import { ARCHER } from '../src/bow-data.js';
import { ASSASSIN } from '../src/assassin-data.js';
import { beginRaid, advanceRaid } from '../src/raid.js';
import { SUMMONER } from '../src/summon-data.js';
import { JOBS, selectableJobs } from '../src/careers.js';
import { STEP } from '../src/data.js';
import { fieldAt, valveAt, doorAt } from '../src/raid-rules.js';
import { raidRooms } from '../src/raid-rooms.js';
import { clockCenter } from '../src/raid-data.js';

// --roster 用實際技能欄測通關，保留舊版的固定時長基準以便歷史比對。
const roster=process.argv.includes('--roster');
function mediumTrial() {
  const lab=combatLab();
  assert.ok(selectLabBuild(lab,'divine'));
  assert.ok(labMask(lab.state.hero,'wukong',3));
  return lab.state;
}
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
  const trained=job===SWORDSMAN && (roster || process.argv.includes('--trained'));
  const mode=job===REAPER?'reaper':job===BLOOD?'blood':job===ARCHER?'archer':job===ASSASSIN?'assassin':job===SWORDSMAN;
  const s=job===MEDIUM?mediumTrial():raidTrial(tier,set,mode,roster || trained || job===BLOOD);
  assert.equal(s.hero.career.job,job);
  const match=beginRaid(s,{tier}),p=match.battle.hero,d=match.battle.duel;
  let prior=null,goal=clockCenter,seed=741,holding=false,frames=0;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  while(!d.result && frames*STEP<900) {
    frames++;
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
    if(roster && (job===ARCHER || job===ASSASSIN)) {
      // 九階弓手召影後蓄箭意再射日，刺客先疊印再啟動死亡名單。
      input.skill=false;
      const n=d.ticks;
      if(tier<9) {
        if(n%25===0) input[artInputs[n/25%5]]=true;
      } else if(job===ARCHER) {
        input.third=n===0;input.fourth=n===36;
        input.skill=n===72;input.fifth=n%1900===375;
      } else {
        input.fourth=n===0;input.second=n===16;input.skill=n===230;input.fifth=n%1900===270;
      }
    } else if(job===BLOOD) {
      // 零階空池先獻血，再靠噬咬和血爪回補。高階使用各自的試演鍵位。
      input.skill=false;
      if(p.blood.pool<40 && p.hp>p.max*.25) input.giveBlood=true;
      if(!tier) input.second=p.blood.pool>=3 && !p.career.timers.bnBite;
      else if(d.ticks%12===0) {
        const slots=tier===9?[0,3,1,2,4]:[0,1,2];
        const slot=slots.find(i=>!p.career.timers[p.career.slots[i]] && p.career.slots[i]!=='bnPuppet');
        if(slot!==undefined) input[artInputs[slot]]=true;
      }
    } else if(trained && tier===9) {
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
  const seconds=roster?Number((frames*STEP).toFixed(2)):Math.round(d.ticks*STEP);
  if(roster) {
    // 包含時停、名單及血月收招，核對完整血量和實扣來源統計。
    const boss=match.battle.floor.enemies[0],total=Object.values(d.sources).reduce((sum,n)=>sum+n,0);
    assert.ok(Math.abs(boss.max-boss.hp-total)<.001,job+' / '+tier+' 傷害不符');
  }
  console.log(tier+' 階 '+raidRooms[tier].name+' '+JOBS[job].name+' · '+(job===MEDIUM?'悟空成神 · 九階攻擊六件':set?'攻擊六件':'鋼鋒短劍')+' · '+seconds+' 秒 · 中招 '+d.hits+' 次');
  if(d.result!=='won' || !roster && (seconds<(set?180:300) || seconds>600)) failures.push([tier,job,set,seconds,d.result]);
}
const failures=[];
for(const set of ['', 'fang']) {
  if(process.argv.includes('--blood')) {
    for(let tier=0;tier<10;tier++) measure(tier,BLOOD,set);
    continue;
  }
  for(let tier=0;tier<10;tier++) measure(tier,SWORDSMAN,set);
  if(process.argv.includes('--sword')) continue;
  for(let tier=0;tier<10;tier++) measure(tier,SUMMONER,set);
  for(const job of selectableJobs) {
    // 請神使固定零階，各面具與境界另由專屬試打驗證。
    if(job===SUMMONER || job===SWORDSMAN) continue;
    if(job===MEDIUM) {
      if(roster && set) for(let tier=0;tier<10;tier++) measure(tier,job,set);
      continue;
    }
    for(let tier=0;tier<(roster || process.argv.includes('--all')?10:1);tier++) measure(tier,job,set);
  }
}
assert.deepEqual(failures,[]);
