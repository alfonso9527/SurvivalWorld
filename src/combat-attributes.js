import { liveBeast } from './partner-data.js';
import { royalHeart } from './reaper-data.js';
import { swordMana, bladeRegen } from './sword-data.js';

// 暫定試玩值。只計入玩家實際投入的自由點，避免出生亂數改變未配點的基準。
// 單項投入 500 點取得該項一半加成，後續收益遞減。幸運沿用原有機率公式。
function invested(p,key) {
  const n=p.attributes?.spent?.[key]??0;
  return Number.isSafeInteger(n) && n>0?n/(500+n):0;
}
export const martialAttack=p=>investedAttack(p)*(1+(liveBeast(p,'w3')?.08:0)+(liveBeast(p,'w5')?.12:0));
function investedAttack(p) {
  if(p.divine) return 1+.25*invested(p,'str')+.15*invested(p,'int');
  if(p.legion) return (royalHeart(p)?3:1)*(1+.2*invested(p,'str')+.1*invested(p,'agi'));
  if(p.assassin || p.bow) return 1+.1*invested(p,'str')+.2*invested(p,'agi');
  if(p.blood || p.swordplay) return 1+.3*invested(p,'str');
  return 1;
}
export const martialTempo=p=>(liveBeast(p,'w2')?1.1:1)*(p.divine || p.legion || p.blood || p.assassin || p.bow || p.swordplay?1+.15*invested(p,'agi'):1);
export const martialHealth=p=>p.divine || p.legion || p.blood || p.assassin || p.bow || p.swordplay?Math.ceil(400*invested(p,'vit')):0;
export const martialMana=p=>swordMana+Math.ceil(100*invested(p,'int'));
export const martialRegen=p=>(p.bow?5:bladeRegen)*(1+.5*invested(p,'spr'));
