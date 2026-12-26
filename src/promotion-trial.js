import { reaperTrial } from './reaper-trial.js';
import { bloodTrial } from './blood-trial.js';
import { bloodCap } from './blood-data.js';
import { assassinTrial } from './assassin-trial.js';
import { martialMana } from './combat-attributes.js';
import { bowTrial } from './bow-trial.js';
import { swordTrial } from './sword-trial.js';
import { raidPools, raidSets } from './raid-gear.js';
import { receiveRaidItem, toggleGear, equippedItem } from './equipment.js';
import { contractTree } from './contract-data.js';
import { contractTrial } from './contract-trial.js';
import { floorState } from './data.js';
import { guildDesk } from './guild-data.js';
import { summonAction, maxMana, learnReason, learnContract } from './contract.js';

// 各階試演共用正式轉階入口，只使用記憶體存檔。
export function promotionTrial(raw,sword=false,full=false) {
  return guildTrial(/^[0-8]$/.test(String(raw))?Number(raw):0,2,sword,full);
}
export function raidTrial(raw,set,sword=false,full=false) {
  const tier=/^[0-9]$/.test(String(raw))?Number(raw):0;
  const s=guildTrial(tier,3,sword,full);
  if(Object.hasOwn(raidSets,set)) for(const o of raidPools[tier].filter(item=>item.set===set)) {
    receiveRaidItem(s.hero,o);
    if(equippedItem(s.hero,o.slot)!==o.id) toggleGear(s.hero,o.id);
  }
  if(s.hero.blood && full && tier) s.hero.blood.pool=bloodCap(s.hero);
  return s;
}
function guildTrial(tier,level,sword,full) {
  const s=sword==='reaper'?reaperTrial(tier,full):sword==='blood'?bloodTrial(tier,full):sword==='assassin'?assassinTrial(tier,full):sword==='archer'?bowTrial(tier,full):sword?swordTrial(tier,false,full):contractTrial(tier);
  s.floor=floorState(11);
  if(s.hero.legion) s.hero.legion.souls=[];
  Object.assign(s.floor,{started:true,open:true,aperture:1});
  Object.assign(s.hero,{x:guildDesk,guild:{level},kits:3});
  // 試演角色將部分合法點數分給雙攻及速度，正式角色完全沿用本人配置。
  for(const k of level===2?['blade','coat']:['blade']) s.hero.owned[k]=s.hero.wear[k]=true;
  const a=s.hero.attributes.spent,n=s.hero.rank-1;
  a.str=a.int=2*n;a.agi=n;
  if(s.hero.legion || s.hero.blood) return s;
  if(sword) {
    (s.hero.assassin||s.hero.bow||s.hero.swordplay).mp=martialMana(s.hero);
    return s;
  }
  for(const d of Object.values(contractTree)) if(d.tier && d.tier<=s.hero.pack.tier)
    while(!learnReason(s.hero,d.key)) learnContract(s.hero,d.key);
  s.hero.pack.mp=maxMana(s.hero);
  summonAction(s.hero,'allOn');
  s.hero.pack.mp=maxMana(s.hero);
  return s;
}
