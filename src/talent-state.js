import { GENES, talentStat } from './talent-data.js';
import { talentState, notifyRecipes, talentNotice } from './talents.js';

export function talentEvents() {
  return {trial:'idle',cache:false,clinic:false};
}

// 既有編號對應的是當時已獲得的確切階級。只抄錄結果，不能重抽或重發。
export function upgradeTalents(s,previousLifeBonus) {
  const p=s.hero;
  if(p.traits.some(i=>i>=14)) return false;
  const t=p.talent=talentState();
  for(const i of p.traits) {
    t.grades[i]=GENES[i].min;
    if(GENES[i].extra) t.used.push(i);
  }
  t.baseLife=p.max-previousLifeBonus-talentStat(p,'life');
  s.floor.gifts=talentEvents();
  if(p.traits.length) {
    talentNotice(p,'已沿用原有天賦及階級，未重新抽取');
    notifyRecipes(p);
  }
  return true;
}
export function validTalents(p,f) {
  const t=p.talent,e=f.gifts;
  const natural=n=>Number.isSafeInteger(n)&&n>=0;
  if(!t || !e || !['idle','active','done'].includes(e.trial) ||
    ![e.cache,e.clinic,t.choice,t.started].every(v=>typeof v==='boolean')) return false;
  if(![t.seq,t.read,t.day,t.cards,t.passes,t.debt,t.crystals].every(natural) ||
    t.read>t.seq || !Number.isFinite(t.baseLife) || t.baseLife<1) return false;
  if(!Array.isArray(t.log)||t.log.length>80||!t.log.every(v=>typeof v==='string') ||
    !Array.isArray(t.used)||!t.used.every(i=>natural(i)&&GENES[i]?.extra) ||
    new Set(t.used).size!==t.used.length) return false;
  if(typeof t.grades!=='object'||!t.grades||Array.isArray(t.grades) ||
    Object.keys(t.grades).length!==p.traits.length || new Set(p.traits).size!==p.traits.length) return false;
  return p.traits.every(i=>natural(t.grades[i]) && t.grades[i]>=GENES[i].min && t.grades[i]<=6 &&
    (!GENES[i].extra || t.used.includes(i)));
}
