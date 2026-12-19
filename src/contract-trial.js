import { floorState, monster, GATE } from './data.js';
import { start } from './game.js';
import { newArrival } from './routes.js';
import { contractTree } from './contract-data.js';
import { SUMMONER } from './summon-data.js';
import { learnContract, maxMana, maxSpirit } from './contract.js';
import { equipArt } from './careers.js';

// 獨立分頁只使用記憶體，不接觸正式帳號、舊存檔或跨分頁清除通知。
export function trialStore() {
  const records=new Map();
  return {getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)};
}
export function contractTrial() {
  const rng=()=>.31,s=start(rng),p=s.hero;
  s.floor=floorState(2,rng);
  p.career.stage='job';p.rank=5490;
  for(const cmd of ['job-'+SUMMONER,'route-0','start']) newArrival(s,cmd,rng);
  for(const d of Object.values(contractTree)) if(d.tier) learnContract(p,d.key);
  equipArt(p,2,'awaken');
  p.pack.mp=maxMana(p);p.pack.souls=100;
  for(const u of p.pack.units) u.hp=maxSpirit(p,u);
  p.food=p.wood=p.gear=p.gem=10;
  s.floor.blocks=s.floor.blocks.filter(w=>w.x>GATE+470);
  s.floor.enemies=[120,190,230,290].map(dx=>({...monster(GATE+dx),hp:8000,max:8000}));
  return s;
}
