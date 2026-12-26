import { reaperMana } from './reaper-data.js';
import { bloodCap } from './blood-data.js';
import { abilityKeys, adjustAttributes, commitAttributes, pointsLeft, pointBudget, validAttributes } from './attributes.js';
import { coinBalance, payCoins, validCoins } from './coins.js';
import { martialMana } from './combat-attributes.js';
import { heroLifeLimit } from './hero-life.js';
import { maxMana, maxSpirit } from './contract.js';
import { limitPossession } from './possession.js';

export const resetPrice=10;
export const pointSteps=[1,10,100,1000];
export const assignedPoints=p=>pointBudget(p)-pointsLeft(p);
export function attributePlan(s,trial=false) {
  const original=s.hero.attributes;
  return {original,draft:original,step:1,reset:false,trial};
}
export function canAllocate(p,plan) {
  return p.attributes===plan.original && abilityKeys.some(k=>p.attributes.spent[k]!==plan.draft.spent[k]);
}
function canWash(s) {
  const p=s.hero;
  return !s.dead && !s.travel && !s.duel && !p.duel && p.hp>0 &&
    ['haul','loaded','play'].includes(p.career.stage) && validAttributes(p) && assignedPoints(p)>0 &&
    validCoins(s.home) && coinBalance(s.home)>=resetPrice;
}
// 草稿保留確認前的配置，取消洗點時可以繼續先前尚未提交的加點。
export function editAllocation(s,plan,cmd) {
  const p=s.hero;
  if(plan.original!==p.attributes || s.dead || s.travel || s.duel || p.duel) return false;
  const [,op,key]=cmd.split('-');
  if(op==='wash') {
    if(plan.reset || !canWash(s)) return false;
    const blank={...p.attributes,spent:Object.fromEntries(abilityKeys.map(k=>[k,0]))};
    Object.assign(plan,{reset:true,previous:plan.draft,blank,draft:blank});
  } else if(op==='cancel') {
    if(!plan.reset) return false;
    Object.assign(plan,{reset:false,draft:plan.previous});
  } else if(op==='step') {
    if(!pointSteps.includes(Number(key))) return false;
    plan.step=Number(key);
  } else {
    const base=plan.reset?{...p,attributes:plan.blank}:p;
    const next=adjustAttributes(base,plan.draft,key,op,plan.step);
    if(!next) return false;
    plan.draft=next;
  }
  return true;
}
// 只複製需要調整數值的資料。保留刀客和弓箭手原物件上未完的動作、目標與判定。
function resetCandidate(p,draft) {
  const hero={...p,attributes:structuredClone(draft)};
  if(p.pack) {
    const a=hero.pack=structuredClone(p.pack);
    a.mp=Math.min(a.mp,maxMana(hero));
    for(const u of [...a.units,a.avatar]) if(u) u.hp=Math.min(u.hp,maxSpirit(hero,u));
    limitPossession(hero);
  }
  if(p.blood) {
    hero.max=heroLifeLimit(hero);
    hero.hp=Math.min(hero.max,p.hp+Math.max(0,hero.max-p.max));
    hero.blood={...p.blood,pool:Math.min(p.blood.pool,bloodCap(hero))};
  }
  if(p.legion || p.assassin || p.bow || p.swordplay) {
    hero.max=heroLifeLimit(hero);
    hero.hp=Math.min(hero.max,p.hp+Math.max(0,hero.max-p.max));
    const key=p.legion?'legion':p.assassin?'assassin':p.bow?'bow':'swordplay';
    hero[key]={...p[key],mp:Math.min(p[key].mp,p.legion?reaperMana(hero):martialMana(hero))};
  }
  return hero;
}
export function saveAllocation(s,plan,write) {
  const p=s.hero,{draft,reset}=plan;
  if(!draft?.spent || !canAllocate(p,plan)) return false;
  if(!reset) return commitAttributes(s,draft,write);
  if(!canWash(s) || draft.base!==p.attributes.base || draft.free!==p.attributes.free ||
     !validAttributes({...p,attributes:draft})) return false;
  const home=payCoins(s.home,resetPrice);
  if(!home) return false;
  const hero=resetCandidate(p,draft);
  if(!write({...s,hero,home})) return false;
  s.home.elevatorCoins=home.elevatorCoins;
  Object.assign(p,{attributes:hero.attributes,max:hero.max,hp:hero.hp});
  if(p.pack) p.pack=hero.pack;
  if(p.blood) p.blood.pool=hero.blood.pool;
  if(p.legion) p.legion.mp=hero.legion.mp;
  if(p.assassin) p.assassin.mp=hero.assassin.mp;
  if(p.bow) p.bow.mp=hero.bow.mp;
  if(p.swordplay) p.swordplay.mp=hero.swordplay.mp;
  return true;
}
