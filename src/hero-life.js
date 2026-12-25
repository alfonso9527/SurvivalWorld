import { martialHealth } from './combat-attributes.js';
import { raidStats } from './raid-gear.js';
import { talentStat } from './talent-data.js';

export function heroLifeLimit(p) {
  const hasRam=p.pack?.units[8]?.out || p.pack?.possession?.ids.includes(8);
  const vitality=hasRam?10*(p.pack.sp.symbiosis||0):0;
  return Math.max(1,p.talent.baseLife+talentStat(p,'life')+vitality+raidStats(p).life+10*(p.pack?.sp.well||0)+martialHealth(p)-p.talent.debt);
}
