import { reaperKeys, reaperTree, reaperArts } from './reaper-data.js';
import { bloodArts, bloodTree, bloodKeys } from './blood-data.js';
import { assassinArts, assassinTree } from './assassin-data.js';
import { bowArts, bowTree } from './bow-data.js';
import { swordArts } from './sword-data.js';
import { swordTree } from './sword-tree.js';
import { routeFor } from './blade-routes.js';
import { summonCommands } from './summon-data.js';
import { contractArts, contractTree } from './contract-data.js';
import { syncPack } from './contract.js';
import { readySpirits } from './promotion.js';
import { bindingKeys, setBaseArt } from './skill-bar.js';
import { hasRaidSkills } from './raid-data.js';

// 體驗鍵位按 K L U I O J 儲存。J 留空代表本職普攻。
export function raidCardKit(p) {
  if(!hasRaidSkills(p)) return null;
  if(p.legion) return {tree:reaperTree,arts:reaperArts,keys:[...reaperKeys,null],tip:'沿用本人的亡靈與 MP，出征後可施放萬界歸墟。體驗戰不產生殘魂。'};
  if(p.blood) return {tree:bloodTree,arts:bloodArts,keys:[...bloodKeys,null],
    tip:'按住 1 獻血，長按 J 攻擊。血池不足時先累積，血月降臨有存量即可施放。'};
  if(p.swordplay) {
    const [first,...rest]=routeFor(9);
    return {tree:swordTree,arts:swordArts,keys:[...rest,first],tip:'長按 J 普攻蓄劍心。K 召影再按換位，I 引爆刀痕，O 七影終焉。'};
  }
  if(p.pack) return {tree:contractTree,arts:{...summonCommands,...contractArts},
    keys:['summon','rallyPack',p.pack.souls?'soulBurst':'focusPack','revive','possession',null],tip:'全員出戰，先放萬靈附生，再用萬靈解放。'};
  const arts=p.bow?bowArts:assassinArts;
  const keys=Object.keys(arts).filter(k=>arts[k].tier===9);
  return {tree:p.bow?bowTree:assassinTree,arts,keys:[...keys,null],
    tip:p.bow?'召出十二神影，長按 J 疊留矢。萬箭歸宗補滿箭意，射日引爆留矢。':'先用死神契約和暗影天災，長按 J 疊印記再放死亡名單。'};
}
export const raidSkillLevels=kit=>Object.fromEntries(Object.values(kit.tree).filter(d=>d.tier).map(d=>[d.key,d.max]));
// 在星門預覽時換鍵，重複選到同一招就對調，絕不碰正式快捷列。
export function changeRaidKey(p,keys,slot,key) {
  const kit=raidCardKit(p);
  if(!kit || !Number.isInteger(slot) || !bindingKeys[slot] || (key!==null && !Object.hasOwn(kit.arts,key))) return null;
  const next=[...(keys??kit.keys)],old=next.indexOf(key);
  if(key && old>=0) next[old]=next[slot];
  next[slot]=key;
  return next;
}
// 僅在公會已建立的戰鬥分身借用技能。保留累計等級、裝備、天賦、配點、生命與魔力基準。
export function borrowRaidSkills(p,keys) {
  const kit=raidCardKit(p);
  if(!kit || !p.duel || p.raidForm) return false;
  keys??=kit.keys;
  if(!Array.isArray(keys) || keys.length!==bindingKeys.length ||
    bindingKeys.some((_,i)=>keys[i]!==null && (typeof keys[i]!=='string' ||
      !Object.hasOwn(kit.arts,keys[i]) || keys.indexOf(keys[i])!==i))) return false;
  const a=p.legion||p.blood||p.assassin||p.bow||p.swordplay||p.pack;
  p.raidForm=p.blood?{life:p.max}:{life:p.max,mana:a.mp};
  a.sp=raidSkillLevels(kit);
  delete p.career.styleSlots;
  for(const i of bindingKeys.keys()) setBaseArt(p.career,i,keys[i]);
  if(p.pack) {
    syncPack(p);
    a.infuse=a.barrier=a.riding=false;
    a.active=true;
    for(const u of a.units) u.out=true;
    readySpirits(p);
  }
  return true;
}
