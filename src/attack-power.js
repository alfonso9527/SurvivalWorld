import { summonLevel } from './summon-data.js';
import { martialAttack } from './combat-attributes.js';
import { gearBonus } from './equipment.js';
import { talentStat } from './talent-data.js';
import { fashionStat } from './fashion-power.js';

// 刀客刀術成長的暫定試玩值。累積等級升階不中斷，九階滿級約為原基礎攻擊的 2.9 倍。
export function bladeGrowth(p) {
  const rank=p.rank??1,{tier}=summonLevel(rank);
  return 1+tier*.1+(rank-1)/5500;
}
// 主人與附生夥伴共用主攻，副本套裝倍率留在各自的命中流程套用一次。
export const heroAttackPower=p=>(1+(p.pack?.possession?.attack||0)+gearBonus(p,'hit')+talentStat(p,'hit')+fashionStat(p,'hit')+Number(p.career.job===0 && p.hp<=p.max/2))*martialAttack(p)*(p.swordplay?bladeGrowth(p):1);
