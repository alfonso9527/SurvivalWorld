import { hunters, asHunter } from './enemy-types.js';
import { start } from './game.js';
import { floorState, GATE, monster } from './data.js';
import { newArrival } from './routes.js';

export const trialHunterKey=key=>Object.hasOwn(hunters,key)?key:'boar';

// 只有練習場移除街道上的干擾。使用本職破陣者和正式場上的怪物行為。
export function hunterTrial(key) {
  const random=()=>.31,s=start(random);
  s.floor=floorState(1,random);
  s.hero.career.stage='job';
  for(const cmd of ['job-0','route-0','start']) newArrival(s,cmd,random);
  const f=s.floor;
  f.enemies=[asHunter(monster(GATE+102),trialHunterKey(key))];
  f.objects=[];f.ledges=[];f.events=[];f.loot=[];
  return s;
}
export function resetHunterTrial(s,key) {
  const fresh=hunterTrial(key);
  for(const k of Object.keys(s)) if(!Object.hasOwn(fresh,k)) delete s[k];
  Object.assign(s,fresh);
}
