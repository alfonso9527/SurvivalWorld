import { readReaper } from './legion-battle.js';
import { soulLoad, soulUpkeep } from './legion.js';
import { reaperMana, legionLimit, reaperGain } from './reaper-data.js';
import { bloodAmount, bloodLimit, readBlood } from './blood-state.js';
import { intentLimit } from './assassin-data.js';
import { shadowCue } from './assassin-state.js';
import { martialMana, martialRegen } from './combat-attributes.js';
import { bowCapacity } from './bow-data.js';
import { bowCue, readBow } from './bow-state.js';
import { bladeCue, readMotion } from './sword-focus.js';
import { maxMana, manaGain, manaDrain } from './contract.js';
import { contractTree, learned, soulCapacity } from './contract-data.js';

// 第三條依職業及技能解鎖，沒有資源的角色不保留空槽。
export function specialGauge(p) {
  if(p.legion) return {name:'亡靈槽',current:soulLoad(p.legion),max:legionLimit(p)};
  if(p.blood) return {name:'血池',current:Math.floor(bloodAmount(p)),max:bloodLimit(p)};
  if(p.assassin) return {name:'殺意',current:p.assassin.intent,max:intentLimit(p)};
  if(p.bow) return {name:'箭意',current:p.bow.intent,max:bowCapacity(p)};
  if(p.swordplay) return {name:'劍心',current:p.swordplay.focus,max:100};
  if(learned(p,'reservoir')) return {name:'魂力',current:p.pack.souls,max:soulCapacity};
  if(p.pack?.possession) return {name:'萬靈附生',current:Math.ceil(p.career.timers.possession),max:contractTree.possession.seconds};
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
  const hideMana=!p.legion && !p.assassin && !p.bow && !p.pack && !p.swordplay,hideSpecial=!special;
  const transfer=el('bloodTransfer');
  if(transfer && transfer.hidden===!!p.blood) transfer.hidden=!p.blood;
  if(mana.hidden!==hideMana) mana.hidden=hideMana;
  if(resource.hidden!==hideSpecial) resource.hidden=hideSpecial;
  if(p.legion) {
    const a=p.legion,cap=reaperMana(p),rate=readReaper(p)?.end?0:reaperGain(p)-soulUpkeep(readReaper(p)?.b.nrWorld)*soulLoad(a,true);
    put('manaValue',Math.floor(a.mp)+' / '+cap);
    put('manaRate',(rate>0?'+':'')+Number(rate.toFixed(2))+'/秒');
    fill('manaFill',a.mp,cap);
  } else if(p.assassin || p.bow || p.swordplay) {
    const a=p.assassin||p.bow||p.swordplay,cap=martialMana(p),motion=readMotion(p.swordplay);
    const rate=martialRegen(p)-(p.bow && readBow(p.bow)?.rush?3:0);
    put('manaValue',Math.floor(a.mp)+' / '+cap);
    put('manaRate',motion?.stop?'時停':motion?.refund?'命中+'+motion.refund.amount:'+'+Number(rate.toFixed(3))+'/秒');
    fill('manaFill',a.mp,cap);
  } else if(p.pack) {
    const max=maxMana(p);
    put('manaValue',Math.floor(p.pack.mp)+' / '+max);
    put('manaRate',manaRateText(p));
    fill('manaFill',p.pack.mp,max);
  }
  if(special) {
    resource.classList?.toggle('legionGauge',!!p.legion);
    resource.classList?.toggle('bloodGauge',!!p.blood);
    resource.classList?.toggle('shadowGauge',!!p.assassin);
    resource.classList?.toggle('bowGauge',!!p.bow);
    resource.classList?.toggle('swordGauge',!!p.swordplay);
    resource.classList?.toggle('rippling',!!p.swordplay && special.current>=75);
    resource.classList?.toggle('charged',!!p.swordplay && special.current===special.max);
    const blood=readBlood(p.blood);
    const cue=p.blood?(blood?.moon?'第'+blood.beat+'擊':blood?.shield?'盾'+Math.ceil(blood.shield):''):p.assassin?shadowCue(p):p.bow?bowCue(p):p.swordplay?bladeCue(p.swordplay):p.pack?.possession && special.name==='魂力'?'附生 '+Math.ceil(p.career.timers.possession)+'秒':'';
    put('resourceName',cue && cue!==special.name?special.name+' · '+cue:special.name);
    put('resourceValue',p.swordplay?special.current+'%':special.name==='萬靈附生'?special.current+' 秒':special.current+' / '+special.max);
    fill('resourceFill',special.current,special.max);
  }
}
