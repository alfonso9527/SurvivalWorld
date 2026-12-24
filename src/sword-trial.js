import { start } from './game.js';
import { newArrival } from './routes.js';
import { floorState, monster, GATE } from './data.js';
import { SWORDSMAN } from './sword-data.js';
import { summonTierEnd } from './summon-data.js';

// 以正式就職流程建立隔離角色。供選職畫面、街頭練習、公會及副本使用。
export function swordTrial(raw,selection=false) {
  const tier=/^[0-9]$/.test(String(raw))?Number(raw):0;
  const random=()=>.31,s=start(random),p=s.hero;
  s.floor=floorState(2,random);
  p.career.stage='job';
  if(selection) return s;
  p.rank=summonTierEnd(tier);
  for(const cmd of ['job-'+SWORDSMAN,'route-0','start']) newArrival(s,cmd,random);
  p.keep.food=p.food=5;
  s.floor.blocks=s.floor.blocks.filter(b=>b.x>GATE+470);
  s.floor.enemies=[110,178,312].map(dx=>({...monster(GATE+dx),hp:48,max:48}));
  return s;
}
