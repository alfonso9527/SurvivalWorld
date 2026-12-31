import { nextFloorNumber, validReturn } from './floor-log.js';
import { summonLevel } from './summon-data.js';
import { specialStops, voyageTicket, validTicket } from './voyage.js';
import { havenNumber, havenProfile, atHaven } from './haven-data.js';
import { packVersion } from './monster-packs.js';
import { cityLayoutVersion } from './outbreak.js';
import { disasterProfiles } from './disaster-data.js';
// 區域名稱、數量及等機率抽選均為試玩設定。入口美術與碰撞仍使用原主題編號。
export const worldProfiles=[
  {id:'market',theme:0,name:'廢棄超市',rule:'追獵',tip:'首次開門後起算最低停留，怪物會跟進電梯。',
    regions:['入口大廳','生鮮專區','卸貨後巷'],limit:300,outer:100,inner:45},
  {id:'warehouse',theme:1,name:'冷鏈倉庫',rule:'破門',tip:'紅晶巨猿能撞壞關閉的門。擊退牠，再修門。',
    regions:['集貨站台','低溫貨架','冷凍庫房'],limit:360,outer:120,inner:60},
  {id:'twilight',theme:2,name:'暮光賣場',rule:'低重力',tip:'跳躍高度提升，巨獸仍可破門。',
    regions:['霓虹廣場','空中走廊','星光天台'],limit:null,outer:0,inner:0},
];
export const travelWorlds=[...worldProfiles,...disasterProfiles];
export const knownWorlds=[...travelWorlds,...specialStops];
export const worldById=id=>id===havenProfile.id?havenProfile:knownWorlds.find(profile=>profile.id===id);
export const worldName=world=>worldById(world.id).name;
export const regionName=world=>worldById(world.id).regions[world.region-1];
export const stopName=world=>worldName(world)+' · '+regionName(world);

export function validStop(stop) {
  const profile=worldById(stop?.id);
  return !!profile && Number.isSafeInteger(stop.visit) && stop.visit>0 &&
    Number.isInteger(stop.region) && stop.region>0 && stop.region<=profile.regions.length;
}

// 目的地策略只決定去哪裡，地圖、幸運事件與天賦抽取各自處理。
// 同世界尚有下一區才可續行；完全崩塌及陣亡接替改往其他世界。
export function drawDestination({previousWorld,forceChange=false,random=Math.random,hero,elevator,home,floorNumber=1}) {
  // 尚未完成首趟搬運的角色只抽取原有入口。
  const ready=hero && ['loaded','play'].includes(hero.career.stage);
  const choices=(ready?travelWorlds:worldProfiles).filter(w=>w.id!==previousWorld?.id ||
    (!forceChange && previousWorld.region<w.regions.length));
  if(ready && !forceChange && canNavigate(elevator,previousWorld,elevator?.target,home)) {
    return worldById(elevator.target);
  }
  let roll=random();
  if(ready && floorNumber>=11 && previousWorld?.id!=='harvest') {
    if(roll>=.95) return worldById('harvest');
    roll/=.95;
  }
  return choices[Math.floor(roll*choices.length)];
}
export function nextStop(previous,profile) {
  // 回訪商街後可能直接前往另一座安全層。只有原世界還有下一區才能續行。
  const same=previous?.id===profile.id && previous.region<profile.regions.length;
  return {id:profile.id,visit:same?previous.visit:(previous?.visit??0)+1,
    region:same?previous.region+1:1};
}
export function planDestination(s,random,forceChange=false,policy=drawDestination) {
  const previousWorld=s.floor.world;
  const profile=havenNumber(nextFloorNumber(s))?havenProfile:policy({floorNumber:nextFloorNumber(s)-1,previousWorld,forceChange,random,elevator:s.elevator,home:s.home,hero:s.hero});
  const stop={...nextStop(previousWorld,profile),packVersion,seed:Math.floor(random()*4294967296)};
  if(stop.id==='outbreak') stop.cityVersion=cityLayoutVersion;
  if(profile!==havenProfile && ['loaded','play'].includes(s.hero.career.stage) && (!s.dead || s.reviveAt)) {
    stop.ticket=voyageTicket(stop.seed,summonLevel(s.hero.rank).tier,s.hero.career.stage==='loaded');
  }
  return stop;
}
export function validJourney(s) {
  const {floor:f,destination:d,deathFloor,deathWorld}=s;
  // 舊版已生成的樓層和運行中目的地不改寫。新安全層拒絕敵人、襲擊及錯誤樓號。
  if(atHaven(f) && (!havenNumber(f.n) || f.limit!==null || f.stay?.required!==0 || f.enemies.length ||
    f.resting?.length || (f.rooms?.length && !(f.room===0 && f.rooms.length===1 && f.rooms[0]?.sector!==undefined)) || f.events?.length || f.sites?.length || f.zones?.length ||
    f.gifts?.trial==='active' || f.registered!==undefined && typeof f.registered!=='boolean')) return false;
  if(d?.id===havenProfile.id && !havenNumber(nextFloorNumber(s))) return false;
  if(!validStop(f.world) || worldById(f.world.id).theme!==f.theme) return false;
  if(deathFloor===undefined ? deathWorld!==undefined : !validStop(deathWorld)) return false;
  if(!s.travel) return d===undefined;
  if(d?.returnFloor!==undefined) return !s.dead && validReturn(s,d);
  if(s.dead || !validStop(d) || !Number.isInteger(d.seed) || d.seed<0 || d.seed>=4294967296) return false;
  if(d.packVersion!==undefined && d.packVersion!==packVersion) return false;
  if(d.cityVersion!==undefined && (d.id!=='outbreak' || d.cityVersion!==cityLayoutVersion)) return false;
  if(d.ticket!==undefined && (d.id==='haven' || !validTicket(d.ticket) || d.ticket.seed!==d.seed ||
    d.ticket.playerTier!==summonLevel(s.hero.rank).tier)) return false;
  if(!d.ticket && specialStops.some(w=>w.id===d.id)) return false;
  const expected=nextStop(f.world,worldById(d.id));
  return d.visit===expected.visit && d.region===expected.region;
}

// 出發時記錄種子。運行中讀檔，地圖及事件仍由同一個亂數序列生成。
export function mapRandom(seed) {
  return ()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

// 舊版固定輪替，只在遷移已離開的樓層和運行中的目的地時還原舊順序。
export function migrateJourney(s) {
  const f=s.floor;
  const legacyStop=n=>({id:['market','warehouse','twilight'][(n-1)%3],visit:n,region:1});
  f.world.visit=f.n;
  f.world.region=1;
  if(s.deathFloor) s.deathWorld=legacyStop(s.deathFloor);
  if(s.travel) {
    const seed=Math.imul(f.n,2654435761)^Math.imul(s.hero.id,2246822519);
    s.destination={...legacyStop(f.n+1),seed:seed>>>0};
  }
}

export const relicAccess=c=>travelWorlds.filter(w=>c?.logbook?.includes(w.id)).length>=4;
export const orbitAccess=h=>new Set(h?.outpost?.echoes.filter(e=>e.stage>=3).map(e=>e.kind)).size===4;
export const knownCourse=(c,id,h)=>id==='orbit'?orbitAccess(h):id==='relic'?relicAccess(c):id!=='harvest' && c?.logbook?.includes(id);
export function canNavigate(c,previous,id,h) {
  const profile=worldById(id);
  return !!profile && profile!==havenProfile && c?.radar===2 && c.power>0 && knownCourse(c,id,h) &&
    (previous.id!==id || previous.region<profile.regions.length);
}
