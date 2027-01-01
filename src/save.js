import { validLodging } from './resident-care.js';
import { validFrontier } from './horizon.js';
import { ingredients } from './pantry.js';
import { validPartners } from './partners.js';
import { migrateRacks } from './warehouse.js';
import { validLocker, validParcels } from './locker.js';
import { validClinicKit } from './clinic-kit.js';
import { validRift } from './rift.js';
import { validSigils } from './sigil.js';
import { validZero } from './zero.js';
import { canWeave } from './voyage.js';
import { validRadio } from './anomaly.js';
import { migrateGodRest } from './divine-rest.js';
import { validDivine } from './divine-state.js';
import { divineArts, hasMask } from './divine-data.js';
import { validOutpost } from './outpost.js';
import { validLegion } from './legion.js';
import { reaperArts } from './reaper-data.js';
import { bloodArts, validBlood } from './blood-data.js';
import { validItinerary } from './floor-log.js';
import { martialHealth } from './combat-attributes.js';
import { assassinArts, validAssassin } from './assassin-data.js';
import { bowArts, validBow } from './bow-data.js';
import { advancedSwordArts } from './sword-tree.js';
import { validSword, migrateSword } from './sword.js';
import { validExploration } from './world-rooms.js';
import { validCourse } from './course-progress.js';
import { validGrid, validUnit, newGrid } from './grid.js';
import { freshHealth } from './domestic-data.js';
import { validHealth } from './health.js';
import { validBatches } from './expiry.js';
import { validRevival, finishRevival } from './revival.js';
import { settleHealth } from './game.js';
import { upgradeCondition, validCondition } from './wellness.js';
import { validInterior } from './interior.js';
import { isSupplyCase, upgradeSnacks } from './supplies.js';
import { validToss } from './ground-gear.js';
import { isGearDrop } from './gear-loot.js';
import { adjustAdamWait, recoverAdamContribution } from './adam-data.js';
import { validMetro, metroZone } from './metro.js';
import { validPort } from './plaza-trade.js';
import { validGuild } from './guild.js';
import { validPantry } from './pantry.js';
import { upgradeLiving, validLiving } from './living.js';
import { upgradeNeeds, upgradeMood, validNeeds, inCabin } from './survival.js';
import { validCoins } from './coins.js';
import { validPatrol } from './patrol.js';
import { validDisaster } from './disaster-save.js';
import { validDuel } from './crown.js';
import { validHunter } from './enemy-types.js';
import { validPack, migratePack, migratePossession } from './contract-save.js';
import { fillJobArts } from './job-combat.js';
import { validCity } from './outbreak.js';
import { validLessons } from './field-guide.js';
import { validStory } from './story.js';
import { migrateJourney, validJourney, worldById } from './destinations.js';
import { CABIN_FIELDS, migrateElevator, stayReady } from './elevator.js';
import { migrateWorld, validWorld } from './world.js';
import { validAttributes, legacyAttributes } from './attributes.js';
import { gearFlags, validGear } from './equipment.js';
import { artKeys, bindingKeys, expandSlots } from './skill-bar.js';
import { suitArts } from './fashion-power.js';
import { makeLook, newWardrobe, validFashion } from './fashion.js';
import { rankLife } from './talents.js';
import { GENES } from './talent-data.js';
import { upgradeTalents, validTalents } from './talent-state.js';
import { career, mission, JOBS, ART, known, BRANCHES } from './careers.js';
import { validFarm } from './farm.js';
import { fitsCabin, widths, validLayout } from './building.js';
import { GOODS, LENGTH, BASE, ARMOR, monster } from './data.js';
import { adventure, baseCamp, trialFloor, WIDTH, DISTRICTS, EVENTS } from './regions.js';
import { RESOURCES, DYES } from './workshop.js';

// 沿用同一把主鍵維持多分頁比對。第一次寫入新版前先保留舊快照。
const SAVE_VERSION=25;
export const gameSaveKey='survivalworld:prototype:v1';
const KEY=gameSaveKey;
const backupKey=v=>KEY+':backup-v'+v;
const count=n=>Number.isSafeInteger(n) && n>=0;
const finite=(o,keys)=>keys.every(k=>Number.isFinite(o?.[k]));
const list=(a,check)=>Array.isArray(a) && a.every(check);
const furnitureOK=o=>Number.isFinite(o?.x) && validUnit(o) && typeof o.type==='string' && Object.hasOwn(GOODS,o.type) && (o.searched===undefined || typeof o.searched==='boolean');
const enemyOK=o=>finite(o,['x','y','hp','max','wind','rest','knock','hurt','vx','vy']) && (o.trail===undefined || [2,9,10].includes(o.trail)) && validHunter(o) && validPatrol(o) && (o.duel===undefined || validDuel(o));
function zoneOK(z) {
  return list(z.objects,furnitureOK) && list(z.loot,o=>finite(o,['x','y']) && validToss(o) && (RESOURCES.includes(o.type) || o.type==='coins' || Object.hasOwn(ingredients,o.type) || typeof o.type==='string' && isGearDrop(o.type)))
    && list(z.blocks,o=>finite(o,['x','w','h','hp','max'])) && list(z.ledges,o=>finite(o,['x','w','h']))
    && list(z.enemies,enemyOK) && (z.resting===undefined || list(z.resting,enemyOK));
}
function basic(s) {
  if(!s?.hero || !s?.home || !s?.floor) return false;
  const {hero:p,home:h,floor:f}=s,c=s.elevator??h;
  return finite(p,['x','y','vx','vy','hp','max','hurt','swing']) && finite(f,['elapsed','repair','aperture']) && (f.limit===null || Number.isFinite(f.limit))
    && Number.isFinite(s.travel) && Number.isFinite(c.door) && c.armor<=ARMOR.max
    && [p.id,p.food,p.gear,p.kills,h.food,h.gear,c.armor,f.n,f.theme].every(count)
    && f.n>0 && f.theme<3 && list(p.traits,n=>count(n) && n<GENES.length) && (p.traits.length>0 || p.career?.stage==='talent')
    && list(c.items,furnitureOK) && (!p.carry || furnitureOK(p.carry)) && zoneOK(f);
}
function migrate(s) {
  const f=s.floor;
  s.hero={...adventure(),points:0,paths:[0,0,0,0,0],...s.hero};
  s.home={...baseCamp(),...s.home};
  if(!s.elevator) s.home={tier:0,decks:[],...s.home};
  if(!f.started && !s.travel && !s.dead) trialFloor(f,Math.random,monster,BASE,LENGTH);
  else Object.assign(f,{room:-1,rooms:[],zones:[],end:LENGTH,sites:[],events:[],ev:0,float:0,recalled:false});
  return s;
}
function upgradeRole(s) {
  s.hero.career=career('job');
  s.hero.career.slots=['echo','sprint'];
  s.floor.mission=mission();
  (s.elevator??s.home).decks=[];
  return s;
}
// 舊編號僅在升級時轉換一次。保留當時已學會的技能，封存的點數不參與遊戲計算。
const previousSkills=['wave','heal','frost','ward','pull'];
const validTraining=t=>count(t?.points) && list(t.paths,count) && t.paths.length===previousSkills.length;
function archiveTraining(s,version) {
  const p=s.hero;
  if(!validTraining(p) || !p.career) return false;
  const {points,paths}=p;
  if(version<4 && !upgradeTalents(s,paths[3]*10)) return false;
  if(!validTalents(p,s.floor)) return false;
  p.career.learned=previousSkills.filter((k,i)=>paths[i]>0);
  if(points || paths.some(Boolean)) p.legacyTraining={points,paths};
  delete p.points;
  delete p.paths;
  // 只截斷超出新上限的生命，不重置獻祭代價，也不復活已陣亡角色。
  if(paths[3]) {
    const hp=p.hp;
    rankLife(p);
    p.hp=Math.min(hp,p.max);
  }
  return true;
}
function validSlots(p,version) {
  const a=p.career,slots=a.slots;
  const canBindPrimary=version>=14 && a.stage==='play' && a.job!==null;
  if(a.primary!==undefined && (!canBindPrimary || typeof a.primary!=='string')) return false;
  if(a.legacyBasics!==undefined && (version<8 || a.legacyBasics!==true)) return false;
  if(!slots.length) return version>=6 && a.job===null && !a.styleSlots && !a.legacyBasics;
  if(version<8) return !a.styleSlots && slots.length===2 && slots[0]!==slots[1] &&
    slots.every(k=>k==='echo' || k==='sprint' || Object.hasOwn(ART,k) && !Object.hasOwn(suitArts,k) && known(p,k));
  if(a.job===null && (a.stage!=='job' || !a.legacyBasics)) return false;
  const keys=slots.filter(k=>k!==null);
  if(a.primary!==undefined) keys.push(a.primary);
  if(slots.length!==artKeys.length || new Set(keys).size!==keys.length ||
    !keys.every(k=>Object.hasOwn(ART,k) && !Object.hasOwn(suitArts,k) && known(p,k))) return false;
  if(a.styleSlots===undefined) return true;
  if(!a.styleSlots || typeof a.styleSlots!=='object' || Array.isArray(a.styleSlots)) return false;
  const styles=Object.entries(a.styleSlots);
  return new Set(Object.values(a.styleSlots)).size===styles.length &&
    styles.every(([index,k])=>(canBindPrimary?bindingKeys:artKeys).some((_,i)=>String(i)===index) && Object.hasOwn(suitArts,k) && known(p,k));
}
function validRole(p,c,f,version) {
  const a=p.career,m=f.mission;
  const route=i=>count(i) && i<BRANCHES.length;
  if(!a || !m || !Array.isArray(a.slots)) return false;
  const newcomer=['ready','haul','loaded'].includes(a.stage);
  if(newcomer && version<6) return false;
  if(!newcomer && !['talent','job','route','play'].includes(a.stage)) return false;
  if((a.stage==='talent')!==(p.traits.length===0)) return false;
  if(newcomer || a.stage==='job' || a.stage==='talent') {
    if(a.job!==null || a.branch!==null) return false;
    if((newcomer || (version>=6 && a.stage==='talent')) &&
      (a.slots.length || a.learned?.length || a.earned?.length)) return false;
  } else if(!count(a.job) || !JOBS[a.job] || (a.branch===null ? a.stage==='play' : !route(a.branch))) return false;
  if(!list(c.decks,i=>count(i) && i>0) || c.decks.length>c.tier) return false;
  if(!validLayout(widths(c),c.tier+1)) return false;
  if(!validDivine(p)) return false;
  if(p.divine && [...a.slots,a.primary].some(k=>divineArts[k]?.slot===4)) return false;
  const allowedCast=k=>Object.hasOwn(divineArts,k)?hasMask(p,divineArts[k].god):Object.hasOwn(reaperArts,k) || Object.hasOwn(bloodArts,k) || Object.hasOwn(assassinArts,k) || Object.hasOwn(bowArts,k)?known(p,k):!Object.hasOwn(advancedSwordArts,k) || !!p.swordplay?.sp?.[k];
  return validLegion(p) && validBlood(p) && validAssassin(p) && validBow(p) && validSword(p) && validPack(p) && list(a.learned,k=>previousSkills.includes(k)) && new Set(a.learned).size===a.learned.length
    && c.items.every((o,i)=>fitsCabin(c,o,i))
    && validSlots(p,version)
    && a.timers && Object.entries(a.timers).every(([k,v])=>Object.hasOwn(ART,k) && allowedCast(k) && Number.isFinite(v) && v>=0)
    && finite(a,['ward','sprint','flash']) && (a.fx===''||Object.hasOwn(ART,a.fx) && allowedCast(a.fx))
    && list(a.earned,route) && list(a.bonus,i=>p.traits.includes(i))
    && list(m.counts,count) && m.counts.length===BRANCHES.length && typeof m.claimed==='boolean';
}
function valid(s,version=SAVE_VERSION,archivedFloor=false) {
  if(s?.floor?.frontierProgress!==undefined && (!Number.isFinite(s.floor.frontierProgress) || s.floor.frontierProgress<0 || s.floor.frontierProgress>LENGTH))return false;
  if(s?.floor?.frontierSeed!==undefined && (s.floor.frontierSeed>>>0)!==s.floor.frontierSeed)return false;
  if(!archivedFloor && s?.home && !validFrontier(s.home))return false;
  if(s?.duel || s?.hero?.duel || s?.hero?.raidForm!==undefined || !basic(s) || !validGuild(s) || !validPort(s.floor) || !validMetro(s)) return false;
  // 共用原有的逐層校驗。角色不會留在已離開的公會、房間或旅途中。
  if(s.itinerary!==undefined) {
    const hero={...s.hero,guild:undefined,salvage:undefined};
    const archived={...s,hero,travel:0,destination:undefined,deathFloor:undefined,deathWorld:undefined,itinerary:undefined};
    if(!validItinerary(s,floor=>valid({...archived,floor},SAVE_VERSION,true))) return false;
  }
  if(s.destination?.returnFloor!==undefined && (!inCabin(s) || !stayReady(s.floor))) return false;
  if(!validSigils(s.hero.sigils) || !validZero(s.elevator?.zero) || (s.floor.weave!==undefined && (!s.elevator?.zero || !canWeave(s.floor,s.floor.weave)))) return false;
  if(typeof s.home.manualStorage!=='boolean' || !validClinicKit(s.home) || !validOutpost(s.home) || !validRadio(s.elevator?.radio)) return false;
  if(!archivedFloor && s.home.lodging!==undefined && (!Array.isArray(s.elevator?.decks) || !validLodging(s.home,widths(s.elevator))))return false;
  if(s.calendarStart!==null && !count(s.calendarStart)) return false;
  const {hero:p,home:h,floor:f}=s,c=s.elevator??h;
  const origin=metroZone(f)?{...f,room:-1,rooms:f.rooms.slice(0,-1)}:f;
  if(h.marketStamp!==undefined && !count(h.marketStamp))return false;
  if(!validPartners(p.partners) || p.partners?.freight.some(o=>!furnitureOK(o) || isSupplyCase(o)) || !validRevival(s) || !validParcels(p))return false;
  if(version>=20 && (!validGrid(c,f) || !validHealth(p.health) || !validBatches(h) || !validBatches(p) ||
    (!!p.health.zombie && !s.dead))) return false;
  const knownSite=o=>Number.isFinite(o?.x) && ['exit','cache','pet','crew','vault','enter'].includes(o.type)
    && (o.type!=='enter' || count(o.to) && o.to<f.rooms.length);
  const targets=f.enemies.filter(m=>m.practice);
  if(f.tutorial!==undefined && typeof f.tutorial!=='boolean') return false;
  if(targets.length && (!f.tutorial || targets.length!==1 || targets[0].hp<=0 ||
      p.career?.stage!=='loaded' || !f.open || f.room!==-1 || s.travel)) return false;
  return (version<12 || validJourney(s) && validDisaster(s)) && (version<11 || !!s.elevator && CABIN_FIELDS.every(k=>!Object.hasOwn(h,k)) && validWorld(f) &&
      (s.deathFloor===undefined || count(s.deathFloor) && !!s.dead && (s.deathFloor+1===f.n || s.itinerary?.top===f.n && s.deathFloor>0 && s.deathFloor<f.n)) &&
      s.travel>=0 && s.travel<=1.25 && c.door>=0 && c.door<=100) &&
    (version<10 || validAttributes(p) && (f.rich===null || typeof f.rich==='boolean'))
    && (version<7 || validFashion(p,h)) && validRole(p,c,f,version) && validTalents(p,f) && p.keep && RESOURCES.every(k=>count(p[k]) && count(h[k]) && (p.keep[k]===undefined || count(p.keep[k]) && p.keep[k]<=p[k]))
    && [c.tier,h.store,h.serial,p.xp,p.rank,p.kits,p.color,f.ev].every(count)
    && validPantry(p,h) && (p.escort===undefined || typeof p.escort==='boolean') && validNeeds(p,h) && (version<11 || validCondition(p,c,f)) && validCoins(h) && validInterior(c.interior) && validFarm(h,c) && validLocker(h) && p.color<DYES.length && p.rank>0
    && list(h.packed,o=>furnitureOK(o) && !isSupplyCase(o)) && !Object.hasOwn(p,'paths') && !Object.hasOwn(p,'points')
    && (p.legacyTraining===undefined || validTraining(p.legacyTraining))
    && (p.raidCards===undefined || count(p.raidCards)) && validStory(p) && validLessons(p) && validCourse(p) && validGear(p)
    && finite(p,['skill','pulse']) && finite(f,['end','float']) && f.end>=LENGTH
    && list(f.events,e=>count(e) && e<EVENTS.length)
    && list(f.zones,z=>finite(z,['left','right']) && count(z.kind) && DISTRICTS[z.kind])
    && f.end===LENGTH+f.zones.length*WIDTH
    && Array.isArray(f.rooms) && Number.isInteger(f.room) && f.room>=-1 && f.room<f.rooms.length
    && list(f.rooms,r=>finite(r,['center','left','right']) && count(r.kind) && DISTRICTS[r.kind] && zoneOK(r) && list(r.sites,knownSite))
    && list(f.sites,knownSite) && validLiving(f) && validCity(origin) && validRift(origin) && validExploration(origin,worldById(f.world?.id));
}
// 領信時先核對完整的候選進度，不觸發讀檔補值或計時。
export const validMailSave=doc=>doc?.version===SAVE_VERSION && valid(doc.state);
// 舊資料只補新欄位，不替舊角色穿上新增時裝或製作裝備。
function expandDoll(p) {
  for(const field of ['owned','wear']) {
    const items=p[field];
    if(!items || !['coat','boots','focus'].every(k=>typeof items[k]==='boolean')) return false;
    p[field]={...gearFlags(),...items};
  }
  if(p.look) {
    if(!['hat','suit','back'].every(k=>Object.hasOwn(p.look,k))) return false;
    p.look={...makeLook(),...p.look};
  }
  return true;
}
export function storage(getStore,notify) {
  let old=null,blocked=false,backup=false,observed=false,retired=false;
  function stop(message) { blocked=true;notify(message);return false; }
  function read() {
    if(retired) return null;
    try {
      old=getStore().getItem(KEY);
      observed=true;
      if(old===null) return null;
      const data=JSON.parse(old);
      if(data.version===25) {
        migratePossession(data.state.hero);
        migrateGodRest(data.state.hero);
      }
      if(data.version<25 && !migrateSword(data.state.hero)) {
        stop('舊刀客資料異常，已保留原檔。');return null;
      }
      if(data.version<22) data.state.home.manualStorage??=false;
      if(data.version<21 && data.state.calendarStart===undefined) data.state.calendarStart=Date.now();
      if(data.version<15) upgradeNeeds(data.state);
      if(data.version<16) upgradeLiving(data.state);
      if(data.version<17) upgradeSnacks(data.state);
      if(data.version<18) upgradeMood(data.state);
      if(data.version<20) {
        const {hero,elevator}=data.state;
        if(hero) hero.health??=freshHealth();
        if(elevator) elevator.grid??=newGrid();
      }
      if(data.version<19) upgradeCondition(data.state);
      if(data.version===13 && !migratePack(data.state.hero)) {
        stop('契約資料異常，已保留原檔。');return null;
      }
      if([1,2,3,4].includes(data.version) && basic(data.state)) {
        if(data.version===1) migrate(data.state);
        if(data.version<3) upgradeRole(data.state);
        if(!archiveTraining(data.state,data.version)) {
          stop('舊存檔檢查失敗，已保留原檔。');
          return null;
        }
      }
      if(count(data.version) && data.version>=1 && data.version<9 && basic(data.state) && !expandDoll(data.state.hero)) {
        stop('舊裝備或外觀欄位異常，已保留原檔。');
        return null;
      }
      if(count(data.version) && data.version>=1 && data.version<=SAVE_VERSION && valid(data.state,data.version)) {
        if(data.version<SAVE_VERSION) backup=data.version;
        if(data.version<11) {
          const {hero,floor}=data.state;
          hero.attributes??=legacyAttributes(old);
          if(!Object.hasOwn(floor,'rich')) floor.rich=floor.started?false:null;
          if(!validAttributes(hero) || !(floor.rich===null || typeof floor.rich==='boolean')) {
            stop('舊角色屬性或樓層異常，已保留原檔。');
            return null;
          }
          data.state.hero.look??=makeLook();
          data.state.home.wardrobe??=newWardrobe();
          if(!validFashion(data.state.hero,data.state.home)) {
            stop('舊衣櫃資料異常，已保留原檔。');
            return null;
          }
          // 舊版尚未出生的兩個通用技能欄只是預設值。已就職或待選職業的角色沿用原進度。
          if(data.state.hero.career.stage==='talent') data.state.hero.career.slots=[];
          else expandSlots(data.state.hero.career);
          migrateElevator(data.state);
          data.state.elevator.grid??=newGrid();
          migrateWorld(floor,LENGTH);
        }
        if(data.version<12) {
          migrateJourney(data.state);
          if(!valid(data.state)) {
            stop('舊存檔穿越資料異常，已保留原檔。');
            return null;
          }
        }
        if(data.version<13) fillJobArts(data.state.hero);
        if(!valid(data.state)) {stop('生存資料異常，已保留原檔。');return null;}
        // 舊角色可能已投入體質。只重算上限，避免讀檔反覆補血。
        if(martialHealth(data.state.hero)) rankLife(data.state.hero,false);
        migrateRacks(data.state.home);
        const city=data.state.elevator.metropolis,owner=data.state.hero;
        adjustAdamWait(city);
        if(city?.until && !city.online)recoverAdamContribution(owner,city.score['p'+owner.id]);
        settleHealth(data.state);
        finishRevival(data.state);
        return data.state;
      }
      stop('存檔格式不同，已保留原檔。本次僅暫存。');
    } catch {stop('無法讀取存檔，保留原檔。本次僅暫存。');}
    return null;
  }
  function write(state) {
    if(blocked) return false;
    try {
      const store=getStore();
      if(store.getItem(KEY)!==old) return stop('另一分頁已更新進度，請重新載入。');
      if(!valid(state)) return stop('進度檢查失敗，已保留原檔。本次僅暫存。');
      const next=JSON.stringify({version:SAVE_VERSION,state});
      if(next===old) return true;
      if(backup && store.getItem(backupKey(backup))===null) store.setItem(backupKey(backup),old);
      backup=false;
      store.setItem(KEY,next);
      old=next;
      observed=true;
      return true;
    } catch { return stop('無法寫入存檔。本次僅暫存。'); }
  }
  // 原分頁仍可能收到離開、失焦或自動存檔事件。清除後永久停用這個存檔實例。
  function retire() {
    retired=blocked=true;
    old=null;
    backup=false;
  }
  function removedElsewhere(event) {
    if(retired || event.key!==KEY || event.newValue!==null) return false;
    try {
      if(event.storageArea!==getStore()) return false;
    } catch {return false;}
    retire();
    return true;
  }
  function clearAccount() {
    if(retired || !observed) return {ok:false,message:'無法核對本機存檔，請重新載入後再試。'};
    const conflict='進度已在其他分頁變更，請重新載入後確認。';
    let store;
    const copies=new Map(),removed=[];
    let mainRemoved=false;
    // 只處理本作實際使用的升級備份。先讀齊再刪，保留主檔到最後一步。
    try {
      store=getStore();
      if(store.getItem(KEY)!==old) return {ok:false,message:conflict};
      for(let v=1;v<SAVE_VERSION;v++) {
        const key=backupKey(v),raw=store.getItem(key);
        if(raw!==null) copies.set(key,raw);
      }
      for(const [key,raw] of copies) {
        if(store.getItem(key)!==raw || store.getItem(KEY)!==old) throw Error(conflict);
        store.removeItem(key);
        removed.push(key);
        if(store.getItem(key)!==null) throw Error('備份未移除');
      }
      if(store.getItem(KEY)!==old) throw Error(conflict);
      store.removeItem(KEY);
      mainRemoved=true;
      if(store.getItem(KEY)!==null) throw Error('主檔未移除');
    } catch {
      // 瀏覽器儲存不支援多鍵交易。失敗時只補回缺少的備份，不覆蓋其他分頁的新資料。
      try {
        if(removed.length) {
          const current=store.getItem(KEY);
          if(current===old || (!mainRemoved && current!==null)) {
            for(const key of removed) if(store.getItem(key)===null) store.setItem(key,copies.get(key));
          }
        }
      } catch {
        return {ok:false,message:'清除中斷，部分備份可能未還原。請檢查瀏覽器儲存權限並重新載入。'};
      }
      return {ok:false,message:'無法確認清除完成。請關閉其他遊戲分頁，檢查儲存權限並重新載入。'};
    }
    retire();
    return {ok:true};
  }
  return {read,write,clearAccount,removedElsewhere,get retired(){return retired;}};
}
