import { BASE, STEP, monster } from './data.js';
import { summonLevel } from './summon-data.js';
import { guildTarget } from './guild.js';
import { readyFighter } from './promotion.js';
import { fighterStep, eat, monsterGuard } from './game.js';
import { shareDamage } from './pack-defense.js';
import { ordinaryBossXP, xpGain, applyExperience } from './workshop.js';
import { receiveRaidItem } from './equipment.js';
import { rollRaidItem } from './raid-gear.js';
import { clockBounds, clockCenter, raidLife, raidMoves, raidPatterns, clockPhase, clockImpact, clockReference, raidExperienceFactor } from './raid-data.js';

export const raidTier=p=>summonLevel(p.rank).tier;
export const raidXP=(p,tier)=>xpGain(p,ordinaryBossXP)*raidExperienceFactor(tier);
export function beginRaid(s) {
  if(!guildTarget(s)?.raid || s.duel) return null;
  const battle=structuredClone(s),p=battle.hero,tier=raidTier(p),max=raidLife(tier);
  readyFighter(p,clockCenter-105,1);
  const boss={...monster(clockCenter,true),kind:'clock',hp:max,max,clockCore:100*(tier+1),ice:0};
  Object.assign(battle.floor,{enemies:[boss],blocks:[],ledges:[],sites:[],zones:[],loot:[]});
  battle.duel={raid:true,tier,bounds:clockBounds,ticks:0,result:'',phase:1,pattern:0,rest:2,
    wind:0,flash:0,charge:0,open:0,raw:0,reference:clockReference(tier,!!p.pack),dodges:0,hits:0};
  return {battle,origin:s.hero};
}
// 紅框和安全帶只在起手時取座標。繪圖和命中讀同一份範圍，不在落招時追蹤玩家。
export function raidTarget(key,x) {
  const [lo,hi]=clockBounds;
  if(key==='wave') return {key,left:lo,right:hi};
  if(key==='sweep') return {key,left:x<clockCenter?lo:clockCenter-8,right:x<clockCenter?clockCenter+8:hi};
  if(key==='refuge') {
    const to=x<clockCenter?clockCenter+60:clockCenter-60;
    return {key,left:to-44,right:to+44};
  }
  const width=key==='echo'?54:72;
  return {key,left:Math.max(lo,x-width),right:Math.min(hi,x+width)};
}
export function raidContact(p,mark) {
  const inZone=p.x>=mark.left && p.x<=mark.right;
  if(mark.key==='wave') return p.y>BASE-32;
  return mark.key==='refuge'?!inZone:inZone;
}
export function clockHit(p,m,key,emit) {
  if(p.hurt || p.career.ward) return;
  // 滿血且無減傷也能承受十擊。增加生命上限不會提高首領傷害。
  const raw=Math.min(raidMoves[key].hit,Math.floor((p.max-1)/10));
  const net=shareDamage(p,Math.max(0,raw-monsterGuard(p)),emit,m,key==='wave');
  p.hp=Math.max(0,p.hp-net);
  if(key==='sweep') {
    // 擺刃把站在刃側的挑戰者推離射程。沿用移動阻力和場地邊界，不直接改座標。
    p.vx=m.dir*1100;
    emit('note','被擺刃推開！往鐘塔中央靠近');
  }
  p.hurt=.65;
  emit('hurt','',p.x,p.y-26,null,{amount:net,source:'hurt'});
}
function windClock(d,m,p,emit) {
  const phase=clockPhase(m);
  if(d.phase!==phase) {
    d.phase=phase;d.pattern=0;
    emit('note',phase===2?'逆擺 · 找綠色光柱！':'午夜 · 墜錘後還有回音！');
  }
  const pattern=raidPatterns[phase-1],key=pattern[d.pattern];
  d.pattern=(d.pattern+1)%pattern.length;
  d.mark=raidTarget(key,p.x);
  d.wind=d.duration=raidMoves[key].wind;
  m.dir=p.x<m.x?-1:1;
}
function clockStep(d,m,p,emit) {
  d.flash=Math.max(0,d.flash-STEP);
  d.open=Math.max(0,d.open-STEP);
  m.hurt=Math.max(0,m.hurt-STEP);
  m.ice=Math.max(0,m.ice-STEP);
  if(!d.wind) {
    d.rest-=STEP;
    if(d.rest<=0) windClock(d,m,p,emit);
    return;
  }
  d.wind=Math.max(0,d.wind-STEP);
  if(d.wind) return;
  const key=d.mark.key;
  d.flash=.32;
  d.rest=d.phase===3 && key==='hammer' ? .35 : [3.8,3.1,2.4][d.phase-1];
  if(raidContact(p,d.mark)) {
    d.hits++;
    clockHit(p,m,key,emit);
  } else {
    d.dodges++;
    if(++d.charge===3) {
      d.charge=0;d.open=7;
      emit('note','鐘甲破裂！7 秒內傷害提高 50%');
    }
  }
}
// 鐘甲按每秒累計輸出遞減，分次只取新增傷害，避免攻擊段數改變同等輸出的收益。
// 沒有鎖血或最低戰鬥時間。冰凍時鐘芯更脆，招式時序仍與預警同步。
function clockDamage(d,emit) {
  const curve=n=>Math.pow(n/d.reference,n<d.reference ? .24 : .46);
  return (m,amount,cue,source='hero',critical=false)=>{
    if(m.hp<=0 || amount<=0) return;
    const delta=curve(d.raw+amount)-curve(d.raw);
    d.raw+=amount;
    const loss=Math.min(m.hp,delta*clockImpact(d.tier)*(d.open?1.5:1)*(m.ice?1.06:1));
    m.hp-=loss;
    m.hurt=.12;
    emit(critical?'critical':'hit','',m.x,m.y-48,cue,{amount:loss,source,critical,target:m,big:true});
  };
}
export function advanceRaid(match,input,emit=()=>{},random=Math.random) {
  const {battle:s}=match,d=s.duel,p=s.hero,m=s.floor.enemies[0];
  if(d.result) return d.result;
  if(d.ticks%Math.round(1/STEP)===0) d.raw=0;
  d.ticks++;
  if(input.eat) eat(s,emit);
  fighterStep(s,input,STEP,emit,random,clockDamage(d,emit));
  if(m.hp>0) clockStep(d,m,p,emit);
  d.result=p.hp<=0?'lost':m.hp<=0?'won':'';
  return d.result;
}
// 戰利品與經驗同一筆寫入。失敗仍保留本次抽中品項，重試不得重抽、重領或跳過轉階。
export function settleRaid(s,match,write,random=Math.random) {
  const d=match?.battle?.duel;
  if(!d?.raid || d.result!=='won' || match.battle.floor.enemies[0].hp>0 || match.battle.hero.hp<=0 ||
     match.origin!==s.hero || !guildTarget(s)?.raid || d.tier!==raidTier(s.hero)) return null;
  const p=structuredClone(s.hero),xp=raidXP(p,d.tier);
  const item=match.item??=rollRaidItem(p,d.tier,random);
  const message=receiveRaidItem(p,item);
  p.xp+=xp;
  applyExperience(p);
  p.kills++;
  if(!write({...s,hero:p})) return null;
  s.hero=p;
  d.result='settled';
  return {xp,item,message};
}
