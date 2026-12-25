import { martialAttack } from './combat-attributes.js';
import { gearBonus } from './equipment.js';
import { talentStat } from './talent-data.js';
import { fashionStat } from './fashion-power.js';

// 主人與附生夥伴共用主攻，副本套裝倍率留在各自的命中流程套用一次。
export const heroAttackPower=p=>(1+(p.pack?.possession?.attack||0)+gearBonus(p,'hit')+talentStat(p,'hit')+fashionStat(p,'hit')+Number(p.career.job===0 && p.hp<=p.max/2))*martialAttack(p);
