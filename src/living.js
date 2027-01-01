import { coopGain } from './coop-hooks.js';
import { petBundles, petRejects } from './pet-loot.js';
import { works, worn } from './grid.js';
import { groundedByIllness, immobile } from './health.js';
import { sleepInBed } from './wellness.js';
import { luckyRoll, rareGems } from './luck.js';
import { cabinHappiness } from './happiness.js';
import { furnishings } from './furnishings.js';
import { atHaven } from './haven-data.js';
import { housewares, searchableChests, searchKinds, searchSpots, fixtureTypes, regionalFinds, rainYield } from './living-data.js';
import { ingredients, storeIngredient } from './pantry.js';
import { mealSlots } from './provision-data.js';
import { fitsCabin, bottom, fieldCargo, deckLeft, DECK } from './building.js';
import { GOODS, GATE } from './data.js';
import { area } from './regions.js';
import { inProfession } from './progression.js';
import { inCabin, moodGain } from './survival.js';
import { MATERIALS, salvage } from './workshop.js';
import { coinBalance } from './coins.js';
import { collapsing } from './world.js';

// 保留已安置家具。依樓層找出最左側空位，無空位時收納，不更動艙房排列。
export function installStove(s) {
  const c=s.elevator,h=s.home;
  if([...c.items,...h.packed,s.hero.carry].some(o=>o?.type==='stove')) return '';
  const width=housewares.stove.w;
  const item={type:'stove',id:'工坊-壁爐',x:GATE+1,crafted:true};
  for(let level=0;level<=c.decks.length;level++) {
    const rise=level*DECK;
    const edges=[deckLeft(c,level)+20,...c.items.map(o=>o.x+GOODS[o.type].w/2+2)].sort((a,b)=>a-b);
    for(const left of edges) {
      const placed={...item,x:left+width/2,rise};
      if(!fitsCabin(c,placed)) continue;
      c.items=[...c.items,placed];
      return '已安置在電梯內';
    }
  }
  h.packed=[...h.packed,item];
  return '空間不足，已收納';
}

export function upgradeLiving(s) {
  if(!s?.hero || !s.home) return;
  for(const bag of [s.hero,s.home]) for(const k of Object.keys(mealSlots())) if(bag[k]===undefined) bag[k]=0;
  if(s.home.hearth!==undefined && s.elevator) installStove(s);
}
export function validLiving(f) {
  const flags=z=>z.searched===undefined || Array.isArray(z.searched) &&
    new Set(z.searched).size===z.searched.length && z.searched.every(k=>fixtureTypes.includes(k));
  return flags(f) && f.rooms.every(flags) && ['relaxed','rested','collected','rescued'].every(k=>f[k]===undefined || typeof f[k]==='boolean');
}
export function contextTarget(s) {
  const {floor:f,hero:p}=s;
  if(!inProfession(p) || !p.grounded || p.carry || s.dead || s.travel || f.arena || f.tutorial || collapsing(f)) return null;
  const cabin=inCabin(s),a=area(f);
  if(!cabin && (groundedByIllness(p) || immobile(p) || atHaven(f) || !f.started)) return null;
  let best=null,distance=Infinity;
  function consider(o,fixed) {
    const dx=Math.abs(o.x-p.x),dy=bottom(o)-p.y;
    const height=fixed?0:GOODS[o.type].h;
    const range=fixed?30:GOODS[o.type].w/2+20;
    if(dx>range || Math.min(Math.abs(dy),Math.abs(dy-height))>14 || dx>=distance) return;
    if(!cabin && !fixed && (!fieldCargo(o) || !Object.hasOwn(searchKinds,o.type))) return;
    const name=fixed?searchKinds[o.type].name:GOODS[o.type].name;
    const done=fixed?a.searched?.includes(o.type):o.searched;
    if(!cabin && fixed && done) return;
    if(cabin && !Object.hasOwn(furnishings,o.type) && !['bed','stove','barrel','fridge','bench','generator'].includes(o.type)) return;
    best={o,name,cabin,fixed,done:!!done,label:(cabin?'使用':done?'拆解或搬運':'搜索')+name};
    distance=dx;
  }
  for(const o of cabin?s.elevator.items:a.objects) consider(o,false);
  if(!cabin) for(const o of searchSpots(f)) consider(o,true);
  return best;
}
export function performContext(s,cmd,random) {
  const target=contextTarget(s);
  if(!target) return '';
  const {o,cabin,done,fixed}=target,{hero:p,home:h,floor:f}=s,a=area(f);
  if(cabin) {
    if(cmd==='relax' && works(o) && furnishings[o.type]?.relax && !f.relaxed) {
      const gain=moodGain(p.needs,cabinHappiness(s.elevator));
      if(!gain) return '';
      p.needs.mood+=gain;
      f.relaxed=true;worn(o);
      return furnishings[o.type].relax+' · 心情 +'+gain;
    }
    if(cmd==='rest' && o.type==='bed') return sleepInBed(s);
    if(cmd==='rain' && o.type==='barrel' && !f.collected && storeIngredient(h,'raw',rainYield)) {
      f.collected=true;
      return '生水 +'+rainYield+' 已入庫 · 請先煮沸';
    }
    return '';
  }
  if(cmd==='break' && !fixed) {
    a.objects.splice(a.objects.indexOf(o),1);
    p.carry=o;
    return salvage(s)?'拆解完成，材料已放入背包':'';
  }
  if(cmd!=='search' || done) return '';
  return searchFurniture(s,o,fixed,random);
}
export function searchFurniture(s,o,fixed,random,byPet=false){
  const {hero:p,home:h,floor:f}=s,a=area(f);
  if(fixed?a.searched?.includes(o.type):o.searched)return '';
  let rare=false;
  const drops=petBundles(p,()=>{
    const pack={...searchKinds[o.type].loot};
    if(searchableChests.has(o.type) && luckyRoll(p,'chest',random)){
      rare=true;pack.gem=(pack.gem??0)+rareGems;
    }
    const extra=regionalFinds[f.world.id];
    if(extra && !fixed)pack[extra]=(pack[extra]??0)+1;
    return pack;
  },random);
  if(byPet)petRejects(s,o.x,drops);
  const result=[];
  for(const [k,n] of Object.entries(drops)) {
    const raw=Object.hasOwn(ingredients,k),coins=k==='coins';
    const before=coins?coinBalance(h):raw?p.finds?.[k]??0:p[k];
    if(!Number.isSafeInteger(before+n)) return '';
    if(coins) h.elevatorCoins=before+n;
    else if(raw) (p.finds??={})[k]=before+n;
    else p[k]+=n;
    coopGain(p,k,n);
    result.push((coins?'電梯幣':ingredients[k]??MATERIALS[k])+' +'+n);
  }
  if(fixed) (a.searched??=[]).push(o.type);
  else o.searched=true;
  if(o.type==='locker' && f.world.id==='outbreak' && f.room>=0 && !f.rescued && !p.escort) {
    f.rescued=true;p.escort=true;result.push('找到倖存者，請護送回艙');
  }
  return (rare?'珍稀開箱 · ':'')+result.join(' · ');
}
// 先在副本完成搜索、拆解或使用設施，寫入失敗時保留原物件及原進度。
export function contextAction(s,cmd,write,random=Math.random) {
  if(!contextTarget(s)) return '';
  const next=structuredClone(s);
  const message=performContext(next,cmd,random);
  if(!message || !write(next)) return '';
  Object.assign(s.hero,next.hero);
  Object.assign(s.floor,next.floor);
  Object.assign(s.elevator,next.elevator);
  s.home=next.home;
  return message;
}
