import { royalHeart } from './reaper-data.js';
import { martialHealth } from './combat-attributes.js';
import { raidStats } from './raid-gear.js';
import { talentStat } from './talent-data.js';

export function heroLifeLimit(p) {
  // 體驗卡保留本人生命基準，戰鬥中的附生仍由 rankLife 另計。
  if(p.raidForm) return p.raidForm.life;
  const hasRam=p.pack?.units[8]?.out || p.pack?.possession?.ids.includes(8);
  const vitality=hasRam?10*(p.pack.sp.symbiosis||0):0;
  const lineage=p.blood?50*(p.blood.sp.bnBody||0)+100*(p.blood.sp.bnLine||0):0;
  return (royalHeart(p)?3:1)*Math.max(1,(p.legion?.sp.nrBody?50:0)+lineage+p.talent.baseLife+talentStat(p,'life')+vitality+raidStats(p).life+10*(p.pack?.sp.well||0)+martialHealth(p)-p.talent.debt);
}
