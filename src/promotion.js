import { reaperRival, reaperDecision } from './reaper-duel.js';
import { reaperMana } from './reaper-data.js';
import { bloodDecision, bloodRival } from './blood-duel.js';
import { assassinDecision, assassinRival } from './assassin-duel.js';
import { freshAssassin } from './assassin-data.js';
import { martialMana } from './combat-attributes.js';
import { bowDecision, bowRival } from './bow-duel.js';
import { freshBow } from './bow-data.js';
import { endPossession } from './possession.js';
import { swordRival, swordDecision, swordDuelDamage } from './sword-duel.js';
import { freshSword } from './sword.js';
import { BASE, newHero, STEP } from './data.js';
import { SUMMONER, summonKit, summonLevel, summonTierEnd, awaitingTrial } from './summon-data.js';
import { contractTree } from './contract-data.js';
import { syncPack, maxMana, maxSpirit, summonAction, regroupPack } from './contract.js';
import { rankLife } from './talents.js';
import { applyExperience } from './workshop.js';
import { guildTarget } from './guild.js';
import { eat, fighterStep, monsterGuard } from './game.js';
import { promotionSeconds, realmBounds } from './promotion-data.js';
import { rivalInput, realmDamage } from './promotion-combat.js';

export function promotionReason(s) {
  const p=s.hero;
  if(!guildTarget(s)?.promotion || (!p.pack && !p.legion && !p.blood && !p.assassin && !p.swordplay && !p.bow) || s.duel) return '請到公會二樓的轉階水晶';
  const {tier,max}=summonLevel(p.rank);
  if(tier===9) return '已達最高階';
  if(!awaitingTrial(p)) return '本階達到 '+max+' 級即可挑戰';
  return '';
}
// 固定的同職業模板不抽天賦、不穿裝備。滿技只存在於試煉對手，不受玩家 SP 限制。
function pactRival(tier) {
  const p=newHero(0,()=>.45,true);
  p.rank=summonTierEnd(tier-1)+1;
  const n=Math.floor((p.rank-summonTierEnd(0)-1)/3);
  Object.assign(p.attributes.spent,{str:0,int:n,vit:n,agi:0,spr:n});
  p.color=3;
  Object.assign(p.career,{job:SUMMONER,stage:'play',slots:[...summonKit.arts]});
  syncPack(p);
  for(const d of Object.values(contractTree)) if(d.tier && d.tier<=tier) p.pack.sp[d.key]=d.max;
  p.pack.mp=maxMana(p);
  summonAction(p,'allOn');
  rankLife(p);
  return p;
}
export function readyFighter(p,x,dir) {
  endPossession(p);
  delete p.guild;
  if(p.legion) p.legion.mp=reaperMana(p);
  if(p.assassin) p.assassin=freshAssassin(p.assassin.sp);
  if(p.bow) p.bow=freshBow(p.bow.sp);
  if(p.swordplay) {
    const {tree,sp}=p.swordplay;
    p.swordplay=freshSword(tree);
    if(sp) p.swordplay.sp=sp;
  }
  if(p.assassin || p.bow || p.swordplay) (p.assassin||p.bow||p.swordplay).mp=martialMana(p);
  Object.assign(p,{x,dir,y:BASE,vx:0,vy:0,grounded:true,jumpBuffer:0,grace:0,hurt:0,skill:0,swing:0,
    pulse:0,hp:p.max,duel:true,ice:0,knock:0});
  Object.assign(p.career,{timers:{},flash:0,sprint:0,ward:0,fx:''});
  if(p.pack) readySpirits(p);
}
export function readySpirits(p) {
  const a=p.pack,dir=p.dir;
  Object.assign(a,{mp:maxMana(p),avatar:null,focus:0,rally:0,buff:{},shield:0,feast:0,clock:0});
  regroupPack(p);
  for(const u of a.units) Object.assign(u,{dx:(u.id%2?-1:1)*dir*Math.min(104,38+12*Math.floor(u.id/2)),hp:maxSpirit(p,u),attack:0,skill:0,second:0,third:0,
    shield:0,guard:0,awake:0,fed:0,revived:0,passive:0,form:0,slow:0,egg:0,lives:0,stack:0,cast:0});
}
// 整場只使用分身。包含暫停、重整與關頁的任何自動存檔都只能看見公會原檔。
export function beginPromotion(s) {
  if(promotionReason(s)) return null;
  const battle=structuredClone(s),p=battle.hero,tier=summonLevel(p.rank).tier+1;
  const rival=p.legion?reaperRival(tier):p.blood?bloodRival(tier):p.assassin?assassinRival(tier):p.bow?bowRival(tier):p.swordplay?swordRival(tier):pactRival(tier);
  readyFighter(p,543,1);readyFighter(rival,877,-1);
  battle.floor.enemies=[rival];
  battle.duel={bounds:realmBounds,tier,ticks:0,decision:1.5,cast:'',result:''};
  if(p.legion || p.blood || p.assassin || p.swordplay || p.bow) battle.duel.pattern=0;
  for(const actor of [p,rival]) actor.recoveryScale=1/(1+tier*tier*.55);
  const opponent={...battle,hero:rival,floor:{...battle.floor,enemies:[p]}};
  return {battle,opponent,origin:s.hero};
}
export const timeRemaining=d=>Math.max(0,Math.ceil(promotionSeconds-d.ticks*STEP));
export function advancePromotion(match,input,emit=()=>{},random=Math.random) {
  const {battle,opponent}=match,d=battle.duel,p=battle.hero,rival=opponent.hero;
  if(d.result) return d.result;
  d.ticks++;
  function move(side,keys,report) {
    const hero=side.hero;
    // 冰凍定身可限制走位，保留施法與補給，避免雙方連續控制到無法操作。
    hero.ice=Math.max(0,hero.ice-STEP);
    if(hero.knock) {hero.vx=hero.knock;hero.knock=0;}
    if(hero.ice) keys={...keys,axis:0,jump:false};
    const hit=p.legion || p.blood || p.assassin || p.swordplay || p.bow?swordDuelDamage(emit):realmDamage(hero,d,emit);
    const art=fighterStep(side,keys,STEP,report,random,hit);
    if(art && hero===rival) d.cast=art;
  }
  if(input.eat) eat(battle,emit);
  move(battle,input,emit);
  if(rival.hp>0 && p.legion) move(opponent,reaperDecision(opponent,p,d,emit,monsterGuard(p),random),()=>{});
  else if(rival.hp>0 && p.blood) move(opponent,bloodDecision(opponent,p,d,emit,monsterGuard(p)),()=>{});
  else if(rival.hp>0 && p.assassin) move(opponent,assassinDecision(opponent,p,d,emit,monsterGuard(p),random),()=>{});
  else if(rival.hp>0 && p.bow) move(opponent,bowDecision(opponent,p,d,emit,monsterGuard(p)),()=>{});
  else if(rival.hp>0 && p.swordplay) move(opponent,swordDecision(rival,p,d,emit,monsterGuard(p)),()=>{});
  else if(rival.hp>0) move(opponent,rivalInput(rival,p,d),(kind,label,x,y,cue)=>{
    if(kind==='swing') d.shot=cue && {...cue,startX:x,startY:y};
    if(kind==='place' && cue) emit('place','',x,y,cue);
  });
  d.result=p.hp<=0?'lost':rival.hp<=0?'won':!timeRemaining(d)?'timeout':'';
  return d.result;
}
// 勝利只套用升階及累積經驗。寫入失敗可以重試，已結算的對戰不能再次領取。
export function settlePromotion(s,match,write) {
  const d=match.battle.duel;
  if(d.result!=='won' || match.origin!==s.hero || promotionReason(s) || summonLevel(s.hero.rank).tier+1!==d.tier) return false;
  const p=structuredClone(s.hero);
  p.rank++;
  syncPack(p);
  applyExperience(p);
  if(p.legion) {rankLife(p);p.legion.mp=reaperMana(p);}
  if(p.pack) p.pack.mp=s.hero.pack.mp;
  if(!write({...s,hero:p})) return false;
  s.hero=p;
  d.result='settled';
  return true;
}
