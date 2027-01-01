import { coopGain, coopActors } from './coop-hooks.js';
import { BASE } from './data.js';
import { area } from './regions.js';
import { fieldCargo } from './building.js';
import { isSupplyCase } from './supplies.js';
import { searchKinds, searchableChests, searchSpots } from './living-data.js';
import { searchFurniture } from './living.js';
import { openCache } from './expedition.js';
import { damageBarrier } from './barriers.js';
import { raidItems, raidItemText } from './raid-gear.js';
import { isGearDrop } from './gear-loot.js';
import { gearItems, gearName, gearText, equippedItem } from './equipment.js';
import { petGearMode, collectEquipment } from './recycling.js';
import { petOf, petAllowed } from './partner-data.js';
import { bagFind } from './pet-loot.js';
import { cargoKey, warehouseCounts, roomFor } from './warehouse.js';
import { atHaven } from './haven-data.js';
import { metroZone } from './metro.js';

const petMotions=new WeakMap();
export const petPositions=p=>petMotions.get(p.partners);
const canPackPet=o=>fieldCargo(o) && !isSupplyCase(o);
const freightRoom=(h,b,type)=>{
  const counts=warehouseCounts(h);
  for(const o of b.freight){
    const key=cargoKey(o.type);
    counts.set(key,(counts.get(key)??0)+1);
  }
  return roomFor(h,cargoKey(type),counts)>0;
};
export function recallFreight(s,lost=false){
  const b=s.hero.partners;
  if(!b?.freight.length)return;
  if(lost)b.freight.length=0;
  while(b.freight.length && roomFor(s.home,cargoKey(b.freight[0].type)))s.home.packed.push(b.freight.shift());
  b.delivery=0;
}
function canWork(s){
  const f=s.floor;
  return f.started && !s.dead && !s.travel && !s.duel && !s.hero.guild && !f.tutorial && !f.arena && (!atHaven(f) || !!metroZone(f));
}
function canSend(s,pet,o){
  const b=s.hero.partners;
  return pet && canWork(s) && canPackPet(o) && !b.off.includes('transport') && b.freight.length<pet.load &&
    (!metroZone(s.floor) || pet.i>=4) && petAllowed(b,2,o.type);
}
export function freightChoices(s){
  const pet=petOf(s.hero,2);
  return area(s.floor).objects.flatMap((o,i)=>canSend(s,pet,o)?[{i,o}]:[]);
}
function searchFirst(s,o,random){
  const p=s.hero,b=p.partners,pet=petOf(p,0);
  if(pet && !o.searched && Object.hasOwn(searchKinds,o.type) &&
    (searchableChests.has(o.type)?pet.i>=1 && !b.off.includes('open'):pet.i>=2 && !b.off.includes('search')))
    searchFurniture(s,o,false,random,true);
}
function loadPet(s,o,pet,random){
  const p=s.hero,b=p.partners,z=area(s.floor);
  searchFirst(s,o,random);
  z.objects.splice(z.objects.indexOf(o),1);
  b.freight.push(o);
  coopGain(p,'prop:'+o.type);
  if(coopActors.has(p) || pet.i===5 || b.freight.length===pet.load && pet.i===4)recallFreight(s);
  else if(!b.delivery)b.delivery=[5,4,3,2,1][pet.i];
}
export function sendFurniture(s,o,write,random=Math.random){
  const i=area(s.floor).objects.indexOf(o),pet=petOf(s.hero,2);
  if(i<0 || !canSend(s,pet,o) || !freightRoom(s.home,s.hero.partners,o.type))return false;
  const next=structuredClone(s);
  loadPet(next,area(next.floor).objects[i],pet,random);
  if(!write(next))return false;
  Object.assign(s.hero,next.hero);s.home=next.home;s.floor=next.floor;return true;
}
function petJob(s,pet){
  const {hero:p,floor:f}=s,b=p.partners,g=pet.group,i=pet.i,current=area(f);
  const reach=[[115,340,Infinity],[110,350,Infinity],[145,360,680,Infinity]][g][i]??Infinity;
  const enabled=k=>!b.off.includes(k);
  const rooms=[f.room];
  if(!metroZone(f) && (g!==0 || enabled('rooms')) && i>=4){
    for(let j=-1;j<f.rooms.length;j++)if(j!==f.room && (j<0 || i===5 || f.rooms[j].visited))rooms.push(j);
  }
  for(const room of rooms){
    if(g===0 && room>=0 && !metroZone(f) && !enabled('rooms'))continue;
    const z=room<0?f:f.rooms[room],local=z===current?s:{...s,floor:{...f,room}};
    const near=o=>z!==current || Math.abs(o.x-p.x)<=reach;
    const job=(kind,o)=>({kind,o,local,remote:z!==current});
    if(g===2){
      if(!b.manual)for(const o of z.objects)if(near(o) && canSend(local,pet,o))return job('carry',o);
      continue;
    }
    for(const o of z.loot){
      if(o.toss || !near(o))continue;
      if(g===1?isGearDrop(o.type) && petGearMode(p,o.type)>=0:
        !isGearDrop(o.type) && enabled('get') && petAllowed(b,0,o.type))return job('take',o);
    }
    if(g || !i)continue;
    if(enabled('open'))for(const o of z.sites)if(!o.done && near(o) &&
      (o.type==='cache' || o.type==='vault' && !f.enemies.some(m=>m.kind==='king' && !m.duel)))return job('chest',o);
    for(const o of z.objects)if(!o.searched && fieldCargo(o) && near(o) && Object.hasOwn(searchKinds,o.type) &&
      (searchableChests.has(o.type)?enabled('open'):i>=2 && enabled('search')))return job('search',o);
    if(i>=2 && enabled('search') && !metroZone(f))for(const o of searchSpots(local.floor))
      if(!z.searched?.includes(o.type))return job('fixed',o);
    if(i>=3 && enabled('break'))for(const o of z.blocks)if(o.hp>0 && !o.door)return job('smash',o);
  }
}
function performPetJob({kind,o,local:s},pet,emit,random){
  const p=s.hero,z=area(s.floor);
  if(kind==='take'){
    if(pet.group){
      const item=gearItems[o.type],old=equippedItem(p,item.slot);
      const msg=collectEquipment(p,s.home,o.type,petGearMode(p,o.type));
      if(!msg)return false;
      coopGain(p,'gear:'+o.type);
      const compare=pet.i>=3 && old && old!==o.type && !p.wear[o.type]?
        ' · '+gearText(o.type)+'／原裝 '+gearName(old)+' '+(raidItems[old]?raidItemText(raidItems[old]):gearText(old)):'';
      emit('pickup',msg+compare,p.x,p.y-20);
    }else if(!bagFind(p,s.home,o.type))return false;
    z.loot.splice(z.loot.indexOf(o),1);
  }else if(kind==='chest')openCache(s,o,emit,random,true);
  else if(kind==='smash')damageBarrier(s,{block:o,x:o.x,y:BASE},emit,null,o.hp,random);
  else if(kind==='carry'){
    if(!freightRoom(s.home,p.partners,o.type))return false;
    loadPet(s,o,pet,random);
  }else{
    const text=searchFurniture(s,o,kind==='fixed',random,true);
    if(text)emit('pickup',text,p.x,p.y-25);
  }
  return true;
}
export function advancePets(s,dt,emit,random){
  const p=s.hero,b=p.partners;
  if(!b || s.dead)return;
  if(b.freight.length && (b.delivery-=dt)<=0)recallFreight(s);
  if(!canWork(s) || !b.slots.some(Boolean))return;
  let motions=petMotions.get(b);
  if(!motions){motions=[];petMotions.set(b,motions);}
  for(let g=0;g<3;g++){
    const pet=petOf(p,g);
    if(!pet)continue;
    const v=motions[g]??={x:p.x,rest:0};
    if((v.rest-=dt)>0)continue;
    const instant=pet.i===5 || g===0 && pet.i>=3;
    // 大量掉落分幀處理，避免吞寶龍連續掃描整張地圖而阻塞畫面。
    for(let n=0;n<(instant?24:1);n++){
      const job=petJob(s,pet);
      if(!job){v.rest=.14;v.target=false;v.warn=false;break;}
      v.target=true;
      const x=job.remote?p.x:job.o.x;
      if(instant || job.remote || Math.abs(v.x-p.x)>1100)v.x=x;
      else v.x+=Math.sign(x-v.x)*Math.min(Math.abs(x-v.x),(240+pet.i*155)*dt);
      if(Math.abs(x-v.x)>15)break;
      if(!performPetJob(job,pet,emit,random)){
        if(!v.warn)emit('note','空間不足 · '+pet.name+'已暫停收取');
        v.rest=1;v.warn=true;break;
      }
      if(job.local!==s && job.local.floor.rescued)s.floor.rescued=true;
      v.warn=false;v.rest=instant?.04:.16;
    }
    if(!v.target)v.x=p.x-(28+g*23)*p.dir;
  }
}
