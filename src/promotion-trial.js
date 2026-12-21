import { contractTree } from './contract-data.js';
import { contractTrial } from './contract-trial.js';
import { floorState } from './data.js';
import { guildDesk } from './guild-data.js';
import { summonAction, maxMana, learnReason, learnContract } from './contract.js';

// 各階試演共用正式轉階入口，只使用記憶體存檔。
export function promotionTrial(raw) {
  const s=contractTrial(/^[0-8]$/.test(String(raw))?Number(raw):0);
  s.floor=floorState(11);
  Object.assign(s.floor,{started:true,open:true,aperture:1});
  Object.assign(s.hero,{x:guildDesk,guild:{level:2},kits:3});
  // 試演角色將部分合法點數分給雙攻及速度，正式角色完全沿用本人配置。
  for(const k of ['blade','coat']) s.hero.owned[k]=s.hero.wear[k]=true;
  const a=s.hero.attributes.spent,n=s.hero.rank-1;
  a.str=a.int=2*n;a.agi=n;
  for(const d of Object.values(contractTree)) if(d.tier && d.tier<=s.hero.pack.tier)
    while(!learnReason(s.hero,d.key)) learnContract(s.hero,d.key);
  s.hero.pack.mp=maxMana(s.hero);
  summonAction(s.hero,'allOn');
  s.hero.pack.mp=maxMana(s.hero);
  return s;
}
