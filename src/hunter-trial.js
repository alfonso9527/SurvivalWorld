import { SWORDSMAN } from './sword-data.js';
import { bestiary, asHunter, hunterType } from './enemy-types.js';
import { start } from './game.js';
import { floorState, GATE, monster } from './data.js';
import { newArrival } from './routes.js';

export const trialHunterKey=key=>Object.hasOwn(bestiary,key)?key:'boar';

// 只有練習場移除街道上的干擾。使用本職刀客和正式場上的怪物行為。
export function hunterTrial(key) {
  const random=()=>.31,s=start(random);
  s.floor=floorState(1,random);
  s.hero.career.stage='job';
  for(const cmd of ['job-'+SWORDSMAN,'route-0','start']) newArrival(s,cmd,random);
  const f=s.floor;
  key=trialHunterKey(key);
  const boss=key==='king',hp=bestiary[key].hp;
  // 練習場讓遠攻怪也有一段接近距離，開門前保持原位。
  const type=bestiary[key];
  const spawn=type.range?s.hero.x+type.range+type.speed*1.25:GATE+(boss?165:102);
  const m={...monster(spawn,boss || key==='ape'),kind:key,hp,max:hp};
  if(boss) Object.assign(m,{duel:true,cycle:0,phase:1,burst:0,aimX:m.x});
  f.enemies=[hunterType(m)?asHunter(m,key):m];
  f.arena=key;
  f.objects=[];f.ledges=[];f.events=[];f.loot=[];
  return s;
}
export function resetHunterTrial(s,key) {
  const fresh=hunterTrial(key);
  for(const k of Object.keys(s)) if(!Object.hasOwn(fresh,k)) delete s[k];
  Object.assign(s,fresh);
}
