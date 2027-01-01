import { STEP } from './data.js';
import { guildTarget } from './guild.js';
import { beginRaid, advanceRaid, raidXP, raidDamage, raidContact, raidHit } from './raid.js';
import { raidMoves } from './raid-data.js';
import { raidRooms } from './raid-rooms.js';
import { rollRaidItem } from './raid-gear.js';
import { roomInput, roomContact, inspectMask } from './raid-rules.js';
import { fighterStep } from './game.js';
import { creditCoop } from './coop-credit.js';
import { lotusSave } from './divine-state.js';

export const coopScale=[0,1,1.8,2.5,3.2];
// 在同一個房間中只推進一份首領時鐘與機關。每位參戰者以自己的技能、位置和防禦判定。
export function enterCoopRaid(team,tier){
  if(!Number.isInteger(tier) || !raidRooms[tier] || team.length<2 || team.length>4 ||
    team.some(a=>a.down || a.end || a.room!==-1 || a.s.hero.raidDrop || !guildTarget(a.s)?.raid))return null;
  const runs=team.map(a=>beginRaid(a.s,{tier}));
  if(runs.some(m=>!m))return null;
  const scene=runs[0].battle,boss=scene.floor.enemies[0];
  boss.hp=boss.max=Math.round(boss.max*coopScale[team.length]);
  team.forEach((a,i)=>{
    a.battle=runs[i].battle;
    if(a.s.hero.divine)a.battle.hero.divine=a.s.hero.divine;
    a.battle.floor=scene.floor;a.battle.duel=scene.duel;
    a.battle.hero.x+=i*19;
  });
  return {runs,team:[...team],scene,tier,boss};
}
export function playCoopRaid(raid,keys,down,random=Math.random){
  const {team,boss,scene,tier,runs}=raid,d=scene.duel;
  const alive=team.filter(a=>!a.down && !a.end);
  if(!alive.length)return;
  const lead=alive[0];
  for(const a of alive.slice(1)){
    const p=a.battle.hero,raw=keys(a),input=roomInput(d,p,raw);
    if(tier===3)inspectMask(d,boss,p,input,a.emit);
    fighterStep(a.battle,input,STEP,a.emit,random,raidDamage(d,a.emit));
  }
  const wind=d.wind;
  const result=advanceRaid(runs[team.indexOf(lead)],keys(lead),lead.emit,random);
  if(wind>0 && !d.wind && d.mark && boss.hp>0){
    for(const a of alive.slice(1)){
      const p=a.battle.hero;
      if(tier?roomContact(d,p):raidContact(p,d.mark)){
        const move=(tier?raidRooms[tier].moves:raidMoves)[d.mark.key];
        if(move)raidHit(p,boss,move.hit,d.mark.shape==='jump' || d.mark.key==='wave',a.emit);
      }
    }
  }
  if(result==='lost')d.result='';
  for(const a of alive){
    const p=a.battle.hero;
    if(p.hp<=0 && !lotusSave(p,a.s.floor.n,a.emit))down(a);
  }
  if(boss.hp>0 || !alive.some(a=>!a.down))return;
  const item=rollRaidItem(lead.s.hero,tier,random);
  for(const a of team){
    if(a.end)continue;
    for(const [key,n] of [['gear:'+item.id,1],['xp',raidXP(a.s.hero,tier)],['kills',1]]){
      creditCoop(a.s,key,n);a.record(key,n);
    }
    a.emit('bank','全隊獲得 '+item.name);
    delete a.battle;
  }
  return item;
}
