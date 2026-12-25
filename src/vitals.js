import { swordLimit } from './sword-combat.js';
import { maxMana, manaGain, manaDrain } from './contract.js';
import { learned, soulCapacity } from './contract-data.js';

// 第三條依職業及技能解鎖，沒有資源的角色不保留空槽。
export function specialGauge(p) {
  if(p.swordplay) return {name:'劍意',current:p.swordplay.intent,max:swordLimit(p.swordplay)};
  if(learned(p,'reservoir')) return {name:'魂力',current:p.pack.souls,max:soulCapacity};
  return null;
}
export function manaRateText(p) {
  const net=manaGain(p)-manaDrain(p);
  return (net>=0?'+':'')+net.toFixed(1)+'/秒';
}
export function updateVitals(p,el,put) {
  function fill(id,current,max) {
    const style=el(id).style;
    const width=Math.min(100,Math.max(0,100*current/max))+'%';
    if(style.width!==width) style.width=width;
  }
  put('life',Math.ceil(p.hp)+' / '+p.max);
  fill('health',p.hp,p.max);
  const mana=el('mana'),resource=el('specialResource'),special=specialGauge(p);
  const hideMana=!p.pack,hideSpecial=!special;
  if(mana.hidden!==hideMana) mana.hidden=hideMana;
  if(resource.hidden!==hideSpecial) resource.hidden=hideSpecial;
  if(p.pack) {
    const max=maxMana(p);
    put('manaValue',Math.floor(p.pack.mp)+' / '+max);
    put('manaRate',manaRateText(p));
    fill('manaFill',p.pack.mp,max);
  }
  if(special) {
    resource.classList?.toggle('swordGauge',!!p.swordplay);
    resource.classList?.toggle('deepGauge',!!p.swordplay && special.max===7);
    resource.classList?.toggle('charged',!!p.swordplay && special.current===special.max);
    put('resourceName',special.name);
    put('resourceValue',special.current+' / '+special.max);
    fill('resourceFill',special.current,special.max);
  }
}
