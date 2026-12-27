import { raidRooms } from './raid-rooms.js';
import { adamFee, adamSpec } from './adam-data.js';
import { legionLimit, reaperTier } from './reaper-data.js';
import { soulSpec } from './soul-index.js';
import { keepSoul, soulLoad } from './legion.js';

// 僅給九階隔離試演。每種副本王保留獨立招式，普通亡靈按群組計算。
export function fullTrialLegion(p,withAdam=false) {
  if(!p.legion || reaperTier(p)!==9) return false;
  const a={...p.legion,rows:[],guard:0,seen:[...p.legion.seen]};
  const test={...p,legion:a},add=(d,n=1)=>keepSoul(test,d,n,true);
  for(const tier of raidRooms.keys()) if(!add(soulSpec({},tier,true))) return false;
  if(!add(soulSpec({kind:'king',big:true,duel:true},0)) ||
    !add(soulSpec({kind:'ape',big:true},9),3)) return false;
  const rest=legionLimit(p)-soulLoad(a)-adamFee;
  if(!add(soulSpec({kind:'lynx'},9),rest)) return false;
  if(!add(withAdam?adamSpec():soulSpec({kind:'boar'},9),withAdam?1:adamFee)) return false;
  if(soulLoad(a,true)!==legionLimit(p)) return false;
  p.legion=a;
  return true;
}
