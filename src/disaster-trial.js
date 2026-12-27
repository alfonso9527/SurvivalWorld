import { zeroCores } from './zero-data.js';
import { signalFiles, signalJobs } from './anomaly-data.js';
import { newRadio, newSignal } from './anomaly.js';
import { ensurePost } from './outpost.js';
import { SWORDSMAN } from './sword-data.js';
import { start } from './game.js';
import { floorState } from './data.js';
import { newArrival } from './routes.js';
import { disasterOf, disasterProfiles } from './disaster-data.js';
import { knownWorlds, mapRandom } from './destinations.js';
import { summonTierEnd } from './summon-data.js';
import { voyageTicket } from './voyage.js';
import { portal, interact, openFloor } from './expedition.js';

// 兩參數呼叫仍提供舊版固定場地，方便重現舊檔。網頁試演指定階級，使用正式生成流程。
export function fieldTrial(id,seed=17,tier,room=false,role=SWORDSMAN) {
  const demo=tier!==undefined;
  const w=(demo?knownWorlds.find(world=>world.id===id):disasterOf(id))??disasterProfiles[0];
  const rng=mapRandom(seed),s=start(rng),destination={id:w.id,visit:2,region:1};
  if(demo) {
    const level=/^[0-9]$/.test(String(tier))?Number(tier):0;
    s.hero.rank=level?summonTierEnd(level-1)+1:1;
    const roll=((level?1:0)+rng())/(level===9 || !level?2:3);
    destination.seed=Math.floor(roll*4294967296);
    destination.ticket=voyageTicket(destination.seed,level);
  }
  s.floor=floorState(2,demo?mapRandom(destination.seed):rng,{destination});
  if(s.floor.disaster) s.floor.disaster.visitor=(seed-17+300)%3;
  s.hero.career.stage='job';
  for(const cmd of ['job-'+role,'route-0','start']) newArrival(s,cmd,rng);
  s.elevator.logbook=[...new Set(['market',w.id])];
  s.hero.kits=3;
  if(demo) {
    s.hero.gear=3;
    if(room) {
      const f=s.floor;
      f.open=true;f.aperture=1;
      openFloor(s,rng);f.started=true;
      s.hero.x=f.rooms[f.exploration.room].center;
      interact(s,portal(s),()=>{},rng);
    }
  }
  return s;
}
export function resetFieldTrial(s,choice) {
  const fresh=fieldTrial(choice.id,choice.seed,choice.tier,choice.room);
  for(const key of Object.keys(s)) if(!Object.hasOwn(fresh,key)) delete s[key];
  Object.assign(s,fresh);
}

export function outpostTrial() {
  const s=fieldTrial('outbreak',17,2);
  s.floor.n=12;
  Object.assign(s.home,{wood:8,gear:10,research:2,residents:2});
  const o=ensurePost(s.home);
  o.lots[1]='bed';o.lots[3]='stove';o.lots[5]='bench';
  o.crew.push({job:'food',id:1});
  o.stock.food=1;
  return s;
}

export function zeroTrial(stage,kind) {
  const s=fieldTrial('twilight',17,0,false,SWORDSMAN);
  s.floor.n=32;s.home.research=12;
  if(/^[1-6]$/.test(stage)) {
    s.elevator.zero={kind:Object.hasOwn(zeroCores,kind)?kind:'forge',log:Array(Number(stage)-1).fill(0),
      charge:0,docked:false,bent:false};
  }
  return s;
}

export function signalTrial(id) {
  id=Object.hasOwn(signalFiles,id)?id:'rider';
  const s=fieldTrial('twilight',17,0,false,signalJobs[id]?.[0]??SWORDSMAN);
  s.floor.n=12;
  s.home.food=5;
  s.elevator.radio=newRadio();
  s.elevator.radio.live=newSignal(12,id,'leave');
  return s;
}
