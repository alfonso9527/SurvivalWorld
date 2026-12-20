import { start } from './game.js';
import { floorState } from './data.js';
import { newArrival } from './routes.js';
import { disasterOf, disasterProfiles } from './disaster-data.js';
import { mapRandom } from './destinations.js';

export function fieldTrial(id,seed=17) {
  const w=disasterOf(id)??disasterProfiles[0];
  const rng=mapRandom(seed),s=start(rng);
  s.floor=floorState(2,rng,{destination:{id:w.id,visit:2,region:1}});
  s.floor.disaster.visitor=(seed-17+300)%3;
  s.hero.career.stage='job';
  for(const cmd of ['job-0','route-0','start']) newArrival(s,cmd,rng);
  s.elevator.logbook=['market',w.id];
  s.hero.kits=3;
  return s;
}
export function resetFieldTrial(s,choice) {
  const fresh=fieldTrial(choice.id,choice.seed);
  for(const key of Object.keys(s)) if(!Object.hasOwn(fresh,key)) delete s[key];
  Object.assign(s,fresh);
}
