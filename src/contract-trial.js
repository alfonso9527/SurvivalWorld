import { floorState, monster, GATE } from './data.js';
import { start } from './game.js';
import { newArrival } from './routes.js';
import { soulCapacity, contractTree, contractArts, spiritList } from './contract-data.js';
import { SUMMONER, summonCommands, summonRoster, summonTierEnd } from './summon-data.js';
import { learnContract, maxMana, maxSpirit, summonAction } from './contract.js';
import { primarySlot } from './skill-bar.js';
import { equipArt, removeArt, equippedArt, known } from './careers.js';

// 獨立分頁只使用記憶體，不接觸正式帳號、舊存檔或跨分頁清除通知。
export function trialStore() {
  const records=new Map();
  return {getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)};
}
export const lastTrialTier=summonRoster.length-1;
export function trialTier(raw) {
  return /^[0-9]$/.test(String(raw)) && Number(raw)<=lastTrialTier?Number(raw):lastTrialTier;
}
export function trialSkills(p) {
  const commands=Object.entries(summonCommands).map(([key,d])=>({...d,key,tier:0}));
  return [...Object.values(contractArts),...commands].filter(d=>known(p,d.key)).sort((a,b)=>b.tier-a.tier);
}
export function contractTrial(tier=lastTrialTier) {
  tier=trialTier(tier);
  const rng=()=>.31,s=start(rng),p=s.hero;
  s.floor=floorState(2,rng);
  p.career.stage='job';p.rank=summonTierEnd(tier);
  for(const cmd of ['job-'+SUMMONER,'route-0','start']) newArrival(s,cmd,rng);
  for(const d of Object.values(contractTree)) if(d.tier && d.tier<=tier) learnContract(p,d.key);
  // 保留原九轉的血脈覺醒，其餘轉數預裝當階代表技能。
  const shortcut=[null,'pullBack','bind','ride','rage','balance','resonate','soulBurst','awaken','awaken'][tier];
  if(shortcut) equipArt(p,2,shortcut);
  p.pack.mp=maxMana(p);
  if(p.pack.sp.reservoir) p.pack.souls=soulCapacity;
  for(const u of p.pack.units) u.hp=maxSpirit(p,u);
  for(const k of ['food','wood','gear','gem']) p.keep[k]=p[k]=10;
  s.floor.blocks=s.floor.blocks.filter(w=>w.x>GATE+470);
  // 低轉試演調低陪練怪的生命，保留原九轉試演與正式世界的數值。
  const hp=[90,160,240,360,540,800,1250,2200,4800,8000][tier];
  s.floor.enemies=[120,190,230,290].map(dx=>({...monster(GATE+dx),hp,max:hp}));
  return s;
}
export function readyTrial(tier) {
  const s=contractTrial(tier),p=s.hero;
  for(const u of p.pack.units) if(spiritList[u.id].tier===p.pack.tier) summonAction(p,'on',u.id);
  p.pack.mp=maxMana(p);
  return s;
}
// 保留畫面及對話持有的狀態物件，清除舊試演的死亡、旅程與戰鬥資料。
export function replaceTrial(s,tier) {
  const fresh=readyTrial(tier);
  // 同階重試保留 J、U（含空格），切階則換回該階預設。
  if(s.hero.pack?.tier===fresh.hero.pack.tier) {
    for(const slot of [primarySlot,2]) {
      const key=equippedArt(s.hero,slot);
      if(key) equipArt(fresh.hero,slot,key);
      else removeArt(fresh.hero,slot);
    }
  }
  for(const k of Object.keys(s)) if(!Object.hasOwn(fresh,k)) delete s[k];
  Object.assign(s,fresh);
}
