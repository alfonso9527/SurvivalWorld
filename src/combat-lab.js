import { guildDesk } from './guild-data.js';
import { start } from './game.js';
import { newArrival } from './routes.js';
import { masks, godOf, godForms, MEDIUM } from './divine-data.js';
import { godSwitch } from './divine-state.js';
import { fitLabSet, labFormation } from './lab-options.js';
import { bloodKeys } from './blood-data.js';
import { listKeys, swarmKeys } from './assassin-trial.js';
import { abilityKeys } from './attributes.js';
import { raidTrial } from './promotion-trial.js';
import { trainSword } from './sword.js';
import { equipArt, equippedArt, removeArt, artTitle } from './careers.js';
import { primarySlot, artKeys } from './skill-bar.js';
import { basicAttack } from './job-combat.js';
import { STEP } from './data.js';

// 只建立獨立試演角色。沿用同階星門的屬性、技能樹和六件攻擊套。
const handArts=['edgeDomain','swiftPierce','sunPierce','drawCut'];
export const labBuilds={
  sun:{name:'射日',archer:true},
  manual:{name:'手動連招',blade:true,keys:[...handArts,'thousandCuts']},
  finish:{name:'終焉混搭',blade:true,keys:[...handArts,'bladeEnd']},
  scroll:{name:'九階六招',blade:true},
  boost:{name:'全軍增益',blade:false,keys:['rallyPack','infuse','sanctum','rage','overload']},
  focus:{name:'集火指令',blade:false},
  possession:{name:'萬靈附生',blade:false,keys:['summon','bind','sanctum','blink','possession']},
  burst:{name:'靈魂爆發',blade:false,keys:['summon','revive','soulBurst','blink','possession']},
  abyss:{name:'萬界歸墟',reaper:true},
  moon:{name:'血月降臨',blood:true,keys:bloodKeys},
  royal:{name:'血神連擊',blood:true,keys:['bnAncestor','bnGod','bnCopies','bnFury','bnStorm']},
  list:{name:'死亡名單',assassin:true,keys:listKeys},
  swarm:{name:'十二影衛',assassin:true,keys:swarmKeys},
  divine:{name:'萬神錄',medium:true}
};
function labFighter(id) {
  if(id==='divine') {
    const s=start(()=>.31),p=s.hero;
    p.career.stage='job';
    for(const cmd of ['job-'+MEDIUM,'route-0','start']) newArrival(s,cmd,()=>0);
    p.divine.owned=masks.map(g=>g.id);
    godSwitch(p,p.divine.god,1,true);
    p.food=p.keep.food=5;p.kits=3;p.attributes.spent.str=1;
    p.x=guildDesk;p.guild={level:3};p.owned.blade=p.wear.blade=true;
    return s;
  }
  const build=labBuilds[id],s=raidTrial(9,'fang',build.reaper?'reaper':build.blood?'blood':build.assassin?'assassin':build.archer?'archer':build.blade,true),p=s.hero;
  // 各職使用相同補給。九階六招保留原試演未分配的刀術點。
  p.food=p.keep.food=5;
  if(build.keys) {
    if(build.blade) {
      removeArt(p,primarySlot);
      for(let i=0;i<9;i++) trainSword(p,i<5?'reach':'chain');
    }
    build.keys.forEach((key,i)=>{
      if(equippedArt(p,i)!==key && !equipArt(p,i,key)) throw Error('試打預設技能無法配置：'+key);
    });
  }
  return s;
}
export function labKeys(p) {
  return [primarySlot,...artKeys.keys()].map(i=>{
    const k=equippedArt(p,i);
    return k?artTitle(p,k):i===primarySlot?basicAttack(p).name:'空位';
  });
}
export function combatLab(summoner=false) {
  const id=summoner?'boost':'manual';
  const state=labFighter(id);
  // 只屬於本次試打分頁，換預設共用餘額，與正式家園隔離。
  state.home.elevatorCoins=1000;
  return {id,state,room:9,set:'fang',deep:false,heroes:new Map(),last:['boost','manual','sun','list','moon','abyss','divine'],scores:new Map(),limit:0,run:null};
}
export function selectLabBuild(lab,id,reset=false) {
  if(!Object.hasOwn(labBuilds,id) || lab.run) return false;
  lab.heroes.set(lab.id,lab.state.hero);
  lab.id=id;
  lab.last[labBuilds[id].medium?6:labBuilds[id].reaper?5:labBuilds[id].blood?4:labBuilds[id].assassin?3:labBuilds[id].archer?2:Number(labBuilds[id].blade)]=id;
  lab.state.hero=(!reset && lab.heroes.get(id)) || labFighter(id).hero;
  fitLabSet(lab.state.hero,lab.set);
  return true;
}
const labWindow=Math.round(10/STEP);
export function beginLabRun(lab) {
  lab.run={refill:!!(lab.refill && lab.state.hero.divine),rounds:0,set:lab.set,room:lab.room,deep:lab.deep,formation:labFormation(lab.state.hero),frames:0,ticks:0,damage:0,peak:0,history:new Float64Array(labWindow),keys:labKeys(lab.state.hero),spent:{...lab.state.hero.attributes.spent}};
}
// 每個實際模擬幀只記一次首領扣血，包含召喚物、延遲命中及終焉收刀。
// 時停算入試打，暫停及開選單不走幀。星門自身的鐘仍依正式規則凍結。
export function recordLabFrame(lab,battle) {
  const r=lab.run,m=battle.floor.enemies[0],i=r.frames%labWindow;
  if(battle.hero.divine) {
    const name=godOf(battle.hero).name+'・'+godForms[battle.hero.divine.form];
    if(r.lastGod!==name) {
      r.lastGod=name;
      const modes=r.modes??=new Set();
      modes.add(name);r.formation=[...modes].join(' → ');
    }
  }
  r.ticks=battle.duel.ticks;
  r.damage=r.rounds*m.max+m.max-Math.max(0,m.hp);
  // 練招只在獨立試打中補滿同一個目標。保留已造成的實扣傷害、動作、倒數和技能冷卻。
  if(r.refill && battle.duel.result==='won' && m.hp===0) {
    r.rounds++;m.hp=m.max;battle.duel.result='';
  }
  r.sources=battle.duel.sources;
  r.frames++;
  if(r.frames>=labWindow) r.peak=Math.max(r.peak,r.damage-r.history[i]);
  r.history[i]=r.damage;
  return lab.limit>0 && r.frames>=Math.round(lab.limit/STEP);
}
export function labStats(run) {
  const seconds=run.frames*STEP;
  return {seconds,game:run.ticks*STEP,damage:Math.round(run.damage),
    dps:seconds?Math.round(run.damage/seconds):0,peak:run.frames>=labWindow?Math.round(run.peak):null};
}
export function finishLabRun(lab,result) {
  const r=lab.run;
  lab.run=null;
  if(!r.frames) return;
  const row={refill:r.refill,rounds:r.rounds,id:lab.id,set:r.set,room:r.room,deep:r.deep,formation:r.formation,sources:r.sources,limit:lab.limit,result,keys:r.keys,spent:r.spent,...labStats(r)};
  const rows=lab.scores.get(lab.limit)??[];
  // 提前離場與落敗可回顧，保留同一配置上次完整試打以便比對。
  const partial=v=>v.result==='leave' || v.result==='lost';
  const same=v=>v.refill===row.refill && v.id===row.id && v.room===row.room && v.set===row.set && v.deep===row.deep && v.formation===row.formation && v.keys.join()===row.keys.join() && abilityKeys.every(k=>v.spent[k]===row.spent[k]);
  lab.scores.set(lab.limit,[row,...rows.filter(v=>!same(v) || !partial(v) && partial(row))]);
}
