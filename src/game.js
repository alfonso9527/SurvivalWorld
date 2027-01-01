import { coopGain, coopActors, coopSupport } from './coop-hooks.js';
import { steerSaddle, saddleId } from './cavalry.js';
import { courtSeat } from './sovereign.js';
import { frontierArrival, scanFrontier } from './horizon.js';
import { stepBeast, takeMountHit, woundBeast, beastBait } from './mount-battle.js';
import { partnerSteps, mountOf, petOf } from './partner-data.js';
import { advancePets, recallFreight } from './pet-work.js';
import { bagFind, petBundles, scatterLoot } from './pet-loot.js';
import { gearItems } from './equipment.js';
import { ingredients } from './pantry.js';
import { startRevival, finishRevival } from './revival.js';
import { adamSessions, metroZone, metroNames, metroLeave, metroTarget, metroRecall, metroRoute, metroDiscovery, metroClock } from './metro.js';
import { metroCredit, metroFinish, metroTick } from './metro-combat.js';
import { riftHere, riftTick } from './rift.js';
import { bufferedSlot, handleKeys, steerHero } from './handling.js';
import { zeroArrival } from './zero.js';
import { tuneRadio, radioTravel, radioArrival, radioStep } from './anomaly.js';
import { godContext, godUpdate, divineGuard } from './divine-combat.js';
import { wearingGod } from './divine-data.js';
import { divineClock, divineWin, lotusSave } from './divine-state.js';
import { stepEcho } from './echo.js';
import { sighting, rememberLife } from './outpost.js';
import { reaperContext, reaperUpdate } from './reaper-combat.js';
import { graveVictory, leaveSoul } from './legion.js';
import { royalHeart } from './reaper-data.js';
import { bloodContext, bloodUpdate } from './blood-combat.js';
import { bloodKill, addBlood, bloodSnapshot, bloodHeal } from './blood-state.js';
import { nextFloorNumber, canRevisit, advancePast, exchangeFloor } from './floor-log.js';
import { martialTempo } from './combat-attributes.js';
import { bowHold, bowEvade } from './bow-state.js';
import { bowContext, bowUpdate } from './bow-combat.js';
import { endPossession } from './possession.js';
import { linkBlade, beginBook, playBook } from './blade-combo.js';
import { bookFor, finalBlade } from './blade-routes.js';
import { dimensionState, dimensionSlow, dimensionHidden, openDimension, exchangeEcho, scarBoost } from './blade-dimension.js';
import { advanceDimension, dimensionMove, echoContact } from './blade-echo.js';
import { startEnd, advanceEnd, endTargets, timeStop } from './blade-end.js';
import { bladeTempo, breakFocus, chargeSlot, nextDraw, readMotion, manaOnHit, gainFocus, holdBasic } from './sword-focus.js';
import { bladeTravel, resolveBlades, stageBlade, isDojoTarget } from './sword-action.js';
import { swordArts } from './sword-data.js';
import { parrySword, evadeBlade } from './sword.js';
import { swordStrike, swordContact, bladeGain } from './sword-combat.js';
import { diving } from './world-rooms.js';
import { liveRules, voyageSpeed } from './voyage.js';
import { questDefeat, questSkill } from './quest-record.js';
import { prepareQuestFloor, escortTick } from './quest-field.js';
import { assassinContext, assassinUpdate } from './assassin-combat.js';
import { shadowKill, hiddenAssassin, shadowEvade } from './assassin-state.js';
import { afflict, groundedByIllness, immobile, lethalCondition, missRate, walkFactor } from './health.js';
import { drawDrive, gridPower, unitInfo, deviceGrades } from './grid.js';
import { CABIN_RIGHT } from './physics.js';
import { advanceCondition } from './wellness.js';
import { cabinHappiness } from './happiness.js';
import { tossGear, advanceDrops, lootReach, nearbyGear } from './ground-gear.js';
import { rollGear, receiveGear, isGearDrop } from './gear-loot.js';
import { isSupplyCase, caseSize } from './supplies.js';
import { raidPower, raidTempo } from './raid-gear.js';
import { climbGuild, useGuild } from './guild.js';
import { atPort } from './plaza-data.js';
import { guildHall } from './guild-data.js';
import { atHaven } from './haven-data.js';
import { advanceNeeds, replenish, inCabin } from './survival.js';
import { awardCoins } from './coins.js';
import { patrolStep } from './patrol.js';
import { travelBenefits, bossPrize, fieldTick, recordVisit, fieldInteraction } from './disaster.js';
import { fieldRule } from './disaster-data.js';
import { barrierTargets, damageBarrier } from './barriers.js';
import { crownAction } from './crown.js';
import { hunterType } from './enemy-types.js';
import { huntSpecial } from './hunter-ai.js';
import { SUMMONER, awaitingTrial } from './summon-data.js';
import { regroupPack, withdrawPack, bonusOf, hasUnit } from './contract.js';
import { shareDamage } from './pack-defense.js';
import { updatePack, packEncounter, boltHit } from './summons.js';
import { basicAttack, newJobArts } from './job-combat.js';
import { practiceTarget, approachPlayer, practiceFloor } from './practice.js';
import { planDestination, mapRandom, stopName } from './destinations.js';
import { newElevator, advanceStay, departureReason } from './elevator.js';
import { advanceWorld, collapsed, collapsing } from './world.js';
import { levelNotice } from './attributes.js';
import { gearBonus } from './equipment.js';
import { artInputs, primarySlot } from './skill-bar.js';
import { activeSuit, fashionStat, suitArts } from './fashion-power.js';
import { exploring, arriveForJob, inProfession } from './progression.js';
import { talentStat } from './talent-data.js';
import { trialKill } from './talent-events.js';
import { DECK, deckLeft, bottom, footDeck, fitsCabin, carryDestination, fieldCargo, finishDelivery } from './building.js';
import { remaining, recharge, beginArt, equippedArt, advanceArts, progressMission } from './careers.js';
import { area, baseCamp } from './regions.js';
import { deposit, award, ordinaryBossXP, attackPower, pulsePower, pulseRange, speedOf, MATERIALS, RESOURCES, hasDevice, craft, quote, pack } from './workshop.js';
import { luckyRoll, criticalFactor } from './luck.js';
import { portal, interact, expeditionTick, frontier, openFloor } from './expedition.js';
import { ARMOR, BASE, GATE, GOODS, drop, floorState, newHero } from './data.js';
import { bound, furniture, inside, near, sealed, obstacles, integrate, edges } from './physics.js';

export function start(random=Math.random,interactive=false) {
  return { calendarStart:null, hero:newHero(1,random,interactive), floor:floorState(1,random,{tutorial:true}),
    elevator:newElevator(), home:{...baseCamp(),food:0,gear:0,manualStorage:interactive}, dead:false, travel:0 };
}
export function nearestItem(s) {
  const p=s.hero;
  if(!p.grounded) return null;
  return furniture(s).filter(o=>Math.abs(p.y-bottom(o))<=13 && (!s.floor.tutorial || !isSupplyCase(o)) && near(p,o,38) && (o.x<GATE)===inside(p))
    .sort((a,b)=>Math.abs(p.x-a.x)-Math.abs(p.x-b.x))[0] || null;
}
export function placement(s) {
  const p=s.hero;
  if (!p.carry || !p.grounded || (!inside(p) && p.y<BASE-1)) return null;
  if(inside(p)) {
    if(isSupplyCase(p.carry)) return null;
    const d=GOODS[p.carry.type], rise=Math.round(BASE-p.y), i=Math.floor(rise/DECK);
    if(i>s.elevator.decks.length) return null;
    const x=bound(Math.round(p.x),deckLeft(s.elevator,i)+20+d.w/2,GATE-14-d.w/2);
    const item={type:p.carry.type,id:p.carry.id,x,rise,...unitInfo(p.carry)};
    return fitsCabin(s.elevator,item)?item:null;
  }
  const w=GOODS[p.carry.type].w;
  const [lo,hi]=edges(s);
  const min=Math.max(lo+12,GATE+14)+w/2;
  const max=hi-10-w/2;
  const x=bound(Math.round(p.x),min,max);
  const item={type:p.carry.type,id:p.carry.id,x,...unitInfo(p.carry)};
  if(p.carry.searched) item.searched=true;
  // 放到門外再搬回的家園物件仍是家產。
  if(!fieldCargo(p.carry)) item.fromHome=true;
  if(furniture(s).some(o=>near(item,o,(GOODS[o.type].w+w)/2+2))) return null;
  if(area(s.floor).blocks.some(o=>o.hp>0 && near(item,o,(o.w+w)/2+2))) return null;
  return item;
}
function moveItem(s, emit) {
  const p=s.hero;
  if(!p.carry) {
    const item=nearestItem(s);
    if(!item) return emit('note','靠近家具或補給箱底部再搬起');
    const list=inside(p)?s.elevator.items:area(s.floor).objects;
    list.splice(list.indexOf(item),1);
    p.carry=item;
    const score=inside(p) && !s.floor.tutorial?' · 幸福度 '+cabinHappiness(s.elevator).score:'';
    emit('pickup','搬起'+(item.grade===undefined?'':deviceGrades[item.grade])+GOODS[item.type].name+(isSupplyCase(item)?' · 回艙自動入庫 '+caseSize+' 份':'，放下後可攻擊')+score);
  } else {
    const item=placement(s);
    if(!item) return emit('note','請回到地面空位再放下');
    const home=inside(p);
    const before=home?cabinHappiness(s.elevator).score:0;
    (home?s.elevator.items:area(s.floor).objects).push(item);
    const delivered=home && finishDelivery(s,p.carry);
    p.carry=null;
    const note=practiceTarget(s.floor)?'已交貨 · 按住攻擊練習':'已搬回電梯 · 下一層自選職業';
    const gain=home?cabinHappiness(s.elevator).score-before:0;
    const change=home && !delivered?' · 幸福度'+(gain?' +'+gain:'不變'):'';
    emit('place',GOODS[item.type].name+(delivered?note:home?'已安置在電梯':'已放下')+change);
  }
}
export function canDoor(s) {
  return inside(s.hero) || s.hero.x<=GATE+44;
}
// 電梯旁保留開關門，末日主街上只有可用的互動點才啟用共用按鍵。
export function interactionEnabled(s,site=portal(s)) {
  const f=s.floor;
  return !s.dead && !s.travel && (!f.disaster || f.tutorial || f.room>=0 || canDoor(s) || !!site);
}
export function gateBlocked(s) {
  return s.floor.open && [s.hero,...s.floor.enemies].some(o=>near(o,{x:GATE},11.99));
}
function toggleDoor(s,emit,random) {
  const f=s.floor;
  if(!canDoor(s)) return emit('note','回到電梯旁才能操作');
  if(!s.elevator.door) {
    if(f.repair>0) return emit('note','門板冷卻中，請稍候');
    s.elevator.door=100;
    emit('place','修復完成');
  }
  if(gateBlocked(s)) {
    return emit('note','門口有阻擋，先離開門縫');
  }
  f.open=!f.open;
  if(f.open && !f.started) openFloor(s,random);
  f.started=true;
  emit('gate',f.open?(f.rich?'晶礦層 · 主街散落額外晶石':''):'電梯門已關閉');
}
function bank(s,emit) {
  const hand=s.hero.carry,total=deposit(s);
  if(isSupplyCase(hand) && !s.hero.carry) emit('bank',GOODS[hand.type].name+'已拆封 · '+caseSize+' 份入庫');
  else if(total) emit('bank','存入電梯箱  +'+total);
}
export function canUpgrade(s) { return !quote(s,'armor').reason; }
export function reinforce(s) { return craft(s,'armor'); }
export function healing(s) {
  return (hasDevice(s.elevator,'fridge')?50:30)+talentStat(s.hero,'food')+fashionStat(s.hero,'food')+gearBonus(s.hero,'food')+(s.hero.career.job===1?10:0);
}
export function eat(s,emit,onlyKit=false) {
  const p=s.hero;
  if(p.hp>=p.max) return emit('note','生命已滿');
  if(onlyKit && !p.kits)return emit('note','沒有隨身藥包');
  const source=onlyKit?null:p.food?p:inCabin(s)?s.home:null;
  const kit=!source?.food && p.kits>0;
  if(!source?.food && !kit) return emit('note',s.home.food?'回電梯使用庫存罐頭':'沒有罐頭或藥包');
  if(kit) p.kits--;
  else {
    source.food--;
    replenish(p,'food');
    if(source===p && p.keep.food) p.keep.food--;
  }
  const gain=Math.min(kit?45:healing(s),p.max-p.hp);
  p.hp+=gain;
  emit('bank','生命 +'+gain);
}
function depart(s,emit,random) {
  const reason=departureReason(s,s.floor.room===-1 && inside(s.hero));
  if(reason) return emit('note',reason);
  if(!drawDrive(s.elevator)) return;
  recallFreight(s);
  bank(s,emit);
  s.destination=planDestination(s,random);
  if(s.elevator.target && s.destination.id===s.elevator.target) s.elevator.power--;
  delete s.elevator.target;
  s.travel=1.25;
  tuneRadio(s);
  emit('leave',s.hero.career.stage==='haul'?'尚未交貨 · 下一層繼續首趟搬運':'');
}
// 由回訪頁直接出發，寫入失敗不扣驅動電力、不變更已選航線。
export function revisitFloor(s,n,write) {
  if(!inProfession(s.hero) || s.hero.guild || s.duel || s.floor.arena || !canRevisit(s,n) ||
     departureReason(s,inCabin(s)) || collapsed(s.floor) || timeStop(s.hero)) return false;
  // 回訪前只會改動當前場景與入庫資料，舊地圖到站時才交換。
  const next={...s,hero:structuredClone(s.hero),floor:structuredClone(s.floor),
    elevator:structuredClone(s.elevator),home:structuredClone(s.home)};
  if(!drawDrive(next.elevator)) return false;
  recallFreight(next);
  bank(next,()=>{});
  delete next.elevator.target;
  next.destination={returnFloor:n};
  next.travel=1.25;
  if(!write(next)) return false;
  Object.assign(s.hero,next.hero);
  Object.assign(s,{elevator:next.elevator,home:next.home,floor:next.floor,travel:next.travel,destination:next.destination});
  return true;
}
function nextFloor(s,random,tutorial,intruders=[]) {
  const destination=s.destination??planDestination(s,random,true);
  if(destination.returnFloor!==undefined) {
    const n=destination.returnFloor;
    // 只有尚未保存過街景的舊版安全層需要還原固定商街。
    delete s.destination;
    return exchangeFloor(s,null,intruders,n)??{...floorState(n),started:true,registered:true};
  }
  // 舊檔可能已在前往殭屍都市的途中，這趟維持原生成順序。
  const legacyCity=destination.id==='outbreak' && destination.cityVersion===undefined;
  const legacyPacks=destination.packVersion===undefined;
  const next=floorState(nextFloorNumber(s),mapRandom(destination.seed),{destination,tutorial,legacyCity,legacyPacks});
  if(next.n>=11)next.frontierSeed=destination.seed>>>0;
  delete s.destination;
  return exchangeFloor(s,next,intruders);
}
function arrive(s, random, emit) {
  const f=s.floor;
  const continuing=!s.dead || !!s.reviveAt;
  const tutorial=s.hero.career.stage==='haul' || !continuing;
  const intruders=f.enemies.filter(m=>!m.practice && inside(m));
  const returning=s.destination?.returnFloor!==undefined;
  s.floor=nextFloor(s,random,tutorial,intruders);
  if(s.hero.legion) s.hero.legion.souls=s.hero.legion.souls.filter(v=>v.d.grade===3);
  if(s.hero.bow) s.hero.bow.intent=0;
  if(s.hero.assassin) s.hero.assassin.intent=0;
  const spoiled=s.home.spoiled??0;
  travelBenefits(s,f.world.id,!returning && continuing && !collapsed(f));
  const lost=(s.home.spoiled??0)-spoiled;
  if(s.hero.pack && f.world.visit!==s.floor.world.visit) s.hero.pack.devour=0;
  for(const m of intruders) delete m.patrol;
  // 入站時清場，跟進電梯的敵人不帶入安全層，也不結算擊殺。
  if(atHaven(s.floor)) intruders.length=0;
  s.floor.enemies.push(...intruders);
  if(tutorial && intruders.length) s.floor=practiceFloor(s.floor);
  if(!returning) s.elevator.door=Math.min(100,s.elevator.door+(hasDevice(s.elevator,'generator')?20:0));
  s.travel=0;
  if(continuing) arriveForJob(s.hero);
  prepareQuestFloor(s);
  regroupPack(s.hero);
  s.hero.x=140;
  s.hero.y=BASE;
  s.hero.vy=s.hero.vx=0;
  s.hero.swing=0;
  const fresh=!returning && continuing && !collapsed(f);
  const production=frontierArrival(s,fresh);
  emit('arrive',(!tutorial && intruders.length?'警告！電梯內有怪物':'抵達 '+s.floor.n+'F · '+stopName(s.floor.world))+
    (lost?' · 食物腐敗 '+lost+' 份':'')+(!gridPower(s.elevator)?' · 停電，請手搖復電':'')+production);
  radioArrival(s,fresh,emit);
  zeroArrival(s,fresh,emit);
}
export function residentStrikeDeath(s,emit){
  if(!s.hero.hp && !lotusSave(s.hero,s.floor.n,emit))die(s,emit,'遭造反居民擊倒');
}
export function coopDeath(s,cause,emit=()=>{}){die(s,emit,cause);}
function die(s, emit, cause, now=Date.now()) {
  if(coopActors.get(s.hero)?.fallen(cause))return;
  if(s.dead) return;
  if(metroZone(s.floor)) metroLeave(s,false);
  if(startRevival(s,now)) {emit('dead');return;}
  if(!s.duel) rememberLife(s);
  const p=s.hero;
  const dest=carryDestination(s.elevator,p.carry);
  if(dest) (dest==='items'?s.elevator:s.home)[dest].push(p.carry);
  p.carry=null;
  for(const k of RESOURCES) p[k]=0;
  delete p.partners;
  delete p.parcels;
  delete p.salvage;
  delete p.finds;
  delete p.cargo;
  delete p.dated;
  delete p.escort;
  delete p.guild;
  p.hp=p.kits=0;p.keep={};
  endPossession(p);
  withdrawPack(p);
  s.dead=cause;
  emit('dead');
}
// 所有現實時限先於操作結算，包含旅途中離線的存檔。死亡只結算一次。
export function settleHealth(s,now=Date.now(),emit=()=>{}) {
  if(s.dead) return false;
  const cause=lethalCondition(s.hero,now);
  if(!cause) return false;
  if(s.travel) {s.travel=0;delete s.destination;}
  if(cause==='infection') s.hero.health.zombie=true;
  die(s,emit,cause==='infection'?'感染已滿一小時，角色已屍變為喪屍，永久死亡':'中毒一小時未解毒，角色永久死亡',s.hero.health[cause]);
  return true;
}
export function successor(s,random=Math.random,interactive=false) {
  if(!s.dead || s.reviveAt) return;
  s.hero=newHero(s.hero.id+1,random,interactive);
  if(!s.deathFloor) {
    recordVisit(s.elevator,s.floor.world.id);
    s.floor=nextFloor(s,random,true);
    recordVisit(s.elevator,s.floor.world.id);
    delete s.elevator.target;
  }
  else if(!s.floor.tutorial) s.floor=practiceFloor(s.floor);
  delete s.deathWorld;
  delete s.deathFloor;
  s.elevator.door=100;
  s.dead=false;
  s.travel=0;
}
// 主人與召喚物共用一次擊倒結算，保留分支、試煉、掉落及經驗。
function finishEnemy(s,f,m,emit,random) {
  if(m.adam) return metroFinish(s,m,emit);
  if(m.horde) return;
  if(isDojoTarget(m)) {m.hp=m.max;emit('note','練習靶已復原');return;}
  const p=s.hero;
  if(m.practice) {
    emit('break','練習完成，關門準備換樓',m.x,m.y-22);
    return;
  }
  const rift=riftHere(s.floor);
  if(rift && m.elite===3 && !rift.won) {
    rift.won=true;rift.clock=0;
    emit('bank','守門者倒下 · 王座右側按 E 拿星印');
  }
  if(!s.duel && !s.floor.arena && !m.trial) {
    sighting(s.home,m);
    if(p.divine) divineWin(p,m,emit);
    if(p.legion) leaveSoul(p,m,s.floor);
    else graveVictory(p,m,random,emit);
  }
  if(p.blood) bloodKill(p);
  if(p.assassin) shadowKill(p,emit);
  const coinsBefore=s.home.elevatorCoins??0;
  awardCoins(s.home,m);
  coopGain(p,'coins',s.home.elevatorCoins-coinsBefore);
  coopGain(p,'kills');
  p.kills++;progressMission(s,0,emit);
  p.hp=Math.min(p.max,p.hp+talentStat(p,'drain')+fashionStat(p,'drain')+gearBonus(p,'drain'));
  const prior=p.rank;
  if(award(p,metroZone(s.floor)?(m.big?8:4)*(m.tier+1)**2:m.kind==='king'?ordinaryBossXP:m.big?4:2)) {
    const extra=awaitingTrial(p)?'　滿級！前往公會二樓轉階':p.pack||p.legion||p.blood||p.assassin||p.swordplay||p.bow?'　SP +'+(p.rank-prior)+' · V 技能樹':'';
    emit('bank','角色'+levelNotice(p)+extra);
  }
  scatterLoot(f,m.x,petBundles(p,()=>({gem:Number(luckyRoll(p,'drop',random))+Number(m.kind==='king'),[m.big?'food':'gear']:1}),random));
  if(!s.duel && !s.floor.tutorial && !s.floor.arena) {
    const id=rollGear(p,m,random);
    if(id){
      f.loot.push(tossGear(s,m.x,id));
      const chance=petOf(p,1)?.rate;
      if(chance && random()<chance){
        const pool=Object.keys(gearItems);
        f.loot.push(tossGear(s,m.x,pool[Math.floor(random()*pool.length)]));
      }
    }
  }
  if(metroZone(s.floor)) return;
  if(questDefeat(s,m)) prepareQuestFloor(s,m.x);
  emit('break','',m.x,m.y-22);
  trialKill(s,m,emit);
  bossPrize(s,m,emit);
}
// 飄字只傳結算結果和目標外形，避免改動靈魂印記及夥伴瞄準用的命中資料。
function enemyNumber(m,amount,source,critical) {
  return {amount,source,critical,target:m,kind:m.kind,big:m.big,duel:m.duel};
}
function strike(s,emit,art,random,ctx,focus) {
  const p=s.hero, f=area(s.floor);
  const bloodShot=p.blood && bloodSnapshot(p,ctx.night);
  if(bloodShot) addBlood(p,-1);
  const base=art?newJobArts[art]:basicAttack(p);
  const blade=p.swordplay && (!art || Object.hasOwn(swordArts,art));
  const spec=blade?swordStrike(p,art,base,focus):base;
  const book=blade && readMotion(p.swordplay)?.auto;
  const cast=blade?{field:f,key:art,book:book?.key,gain:bladeGain(p.swordplay,art)}:null,marked=[];
  let connected=false;
  const pulse=art==='echo' || art==='frost';
  const throneFire=p.legion && ctx.throne?.(p.legion.weapon);
  const radial=pulse || spec?.radial;
  const fire=art==='foxfire'?suitArts.foxfire:null;
  const elite=activeSuit(p)?.elite||0;
  let hits=0;
  if(art==='echo') p.pulse=.4;
  p.combo=1-p.combo;
  p.swing=.34/(art?1:raidTempo(p)*bladeTempo(p.swordplay)*martialTempo(p))/(1+(p.pack?.buff.haste?.25:0)+.05*bonusOf(p,1));
  const spirit=!art && p.career.job===SUMMONER;
  if(!spirit) emit('swing');
  if(missRate(p) && random()<missRate(p)) {
    emit('note','MISS · 長期缺眠，請回艙睡覺');
    return;
  }
  const range=spec?.range??(pulse?(art==='frost'?150:pulseRange(p)):fire?fire.range:art==='wave'?168:64);
  const inFront=o=>(radial || (o.x-p.x)*p.dir>=(fire?0:-13)) && near(p,o,range);
  const walls=obstacles(s);
  // 靈彈沿用瞬間命中。傳給畫面的落點只在這次攻擊有效，空發也要停在關閉的門前。
  let shot,blocker;
  if(spirit) {
    let distance=range;
    for(const w of walls) {
      const gap=(w.x-p.x)*p.dir;
      if(gap>0 && gap-w.w/2<=distance) {
        distance=Math.max(0,gap-w.w/2);
        blocker=w;
      }
    }
    shot={dir:p.dir,x:p.x+p.dir*distance,y:p.y-24,impact:false};
  }
  for(const target of barrierTargets(p,walls,range,radial)) {
    damageBarrier(s,target,emit);
    if(throneFire)throneFire({x:target.x,y:target.y+25});
    if(target.block===blocker) shot.impact=true;
  }
  if(blade && dimensionMove(ctx?.dimension,book,art,spec)) return;
  const targets=spec?.limit?[...f.enemies].sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x)):f.enemies;
  for(const m of targets) {
    if(spec?.limit && hits>=spec.limit) break;
    if(m.hp<=0 || !inFront(m) || Math.abs(p.y-m.y)>(radial?110:m.big?53:39)) continue;
    if(walls.some(w=>(w.x-m.x)*(w.x-p.x)<0)) continue;
    const damage=bloodShot?bloodShot.power*bloodShot.bonus*(fire?fire.scale:pulsePower(p)):art==='frost'?2:pulse?pulsePower(p):attackPower(p)*(spec?.scale??(fire?fire.scale:art==='wave'?3:1));
    hits++;
    const critical=luckyRoll(p,'critical',random);
    const execution=blade && spec.execute && m.hp<m.max*.4?2:1;
    let dealt=(damage*execution+(m.big?elite+(p.career.branch===0?2:0):0))*(critical?criticalFactor:1)*(p.pack || bloodShot?1:raidPower(p));
    if(blade) {
      if(s.duel?.room?.mirrors) continue;
      marked.push(m.x);
      dealt=stageBlade(p.swordplay,spec,m,dealt,critical,cast);
      if(!dealt) continue;
    }
    if(throneFire)throneFire(m);
    const raw=dealt;
    if(blade && ctx?.dimension) dealt*=scarBoost(ctx.dimension.d,m);
    if(spirit) {
      shot.x=m.x;shot.y=m.y-19;shot.impact=true;
      boltHit(ctx,m,dealt,shot,critical);
      if(!m.duel) {m.wind=m.target==='shock'?m.wind:0;m.rest=.16;m.knock=m.big?53*p.dir:130*p.dir;}
      continue;
    }
    if(s.duel) {
      const before=m.hp;
      ctx.hit(m,dealt,null,'hero',critical);
      if(m.hp<before) {
        connected=true;
        if(blade) echoContact(ctx.dimension,cast,m,raw,critical,cast.book);
        if(bloodShot) bloodHeal(p,bloodShot);
        manaOnHit(p);
      }
      if(art==='frost') m.ice=2;
      if(spec?.freeze) m.ice=Math.max(m.ice||0,spec.freeze);
      continue;
    }
    m.hp-=dealt;
    if(bloodShot) bloodHeal(p,bloodShot);
    manaOnHit(p);
    if(art==='frost') m.ice=2;
    if(spec?.freeze) m.ice=Math.max(m.ice||0,spec.freeze);
    m.hurt=.16;
    if(!m.duel) {
      // 旋斬會打斷普通近戰。打斷前先判定這一下是否正好閃過已進入命中範圍的攻擊。
      if(art==='windCut' && m.target==='hero' && m.wind>0 && m.wind<=.22 &&
        Math.abs(p.x-m.x)<(m.big?39:31) && p.y>BASE-(m.big?48:36)) evadeBlade(p,emit);
      if(m.target!=='shock' || !m.wind) m.wind=0;
      m.rest=.16;
    }
    m.alert=true;
    m.knock=(radial?(Math.sign(m.x-p.x)||p.dir):p.dir)*(spec?.push?(m.big?spec.push*.4:spec.push):m.big?53:130);
    emit(critical?'critical':'hit','',m.x,m.y-19,null,enemyNumber(m,dealt,'hero',critical));
    if(m.hp<=0) finishEnemy(s,f,m,emit,random);
    if(blade) echoContact(ctx?.dimension,cast,m,raw,critical,cast.book);
  }
  if(blade) {
    if(!spec.finish && (s.duel?connected:hits)) {
      swordContact(p,art,cast.gain);
      if(art) linkBlade(p,f,art,emit);
    }
    bladeTravel(s,spec,walls,marked);
  }
  // 刀客另外裝備的天賦與套裝攻擊也按實際命中段數蓄心。
  if(!blade && p.swordplay && (s.duel?connected:hits)) gainFocus(p.swordplay,bladeGain(p.swordplay,art));
  if(shot) emit('swing','',p.x,p.y,shot);
  if(spec?.heal && (!blade || !s.duel || connected)) p.hp=Math.min(p.max,p.hp+Math.min(spec.cap??spec.heal,hits*spec.heal));
  if(fire) p.hp=Math.min(p.max,p.hp+Math.min(fire.cap,hits*fire.heal));
  if(!s.duel) f.enemies=f.enemies.filter(m=>m.hp>0);
}
// 星幕和氣旋只影響當前區域，沿用技能的牆壁及電梯門遮擋。
function suitField(s,key) {
  const spec=suitArts[key],p=s.hero,walls=obstacles(s);
  if(spec.heal)for(const q of [p,...(coopSupport.get(p)??[])])q.hp=Math.min(q.max,q.hp+spec.heal);
  for(const m of area(s.floor).enemies) {
    if(!near(p,m,spec.range) || Math.abs(p.y-m.y)>110 || walls.some(w=>(w.x-m.x)*(w.x-p.x)<0)) continue;
    if(spec.freeze) m.ice=Math.max(m.ice||0,spec.freeze);
    if(spec.push) m.knock=(Math.sign(m.x-p.x)||p.dir)*spec.push;
  }
}
// 普通攻擊、特殊攻擊和守衛衝擊共用減傷、靈魂契約、無敵時間及死亡結算。
export function monsterGuard(p) {
  return (royalHeart(p)?3:1)*(gearBonus(p,'guard')+talentStat(p,'guard')+fashionStat(p,'guard')+(p.career.job===3?2:0));
}
function enemyHit(s,m,damage,emit,wave=false) {
  const p=s.hero;
  if(dimensionHidden(p)) return;
  if(wearingGod(p)) {divineGuard(p,m);return;}
  if(shadowEvade(p) || bowEvade(p) || p.hurt || p.career.ward || parrySword(p,emit)) return;
  const defense=monsterGuard(p);
  const hp=p.hp,net=takeMountHit(p,shareDamage(p,Math.max(0,damage-defense),emit,m,wave),m,wave,emit);
  p.hp=Math.max(0,(p.blood?p.hp:hp)-net);breakFocus(p,net);
  const street=metroZone(s.floor);
  if(street?.signal && net>0) {street.signal=0;emit('note','受到傷害，信標中斷');}
  p.hurt=.72;
  emit('hurt','',p.x,p.y-26,null,{amount:net,source:'hurt'});
  if(!p.hp) {if(!lotusSave(p,s.floor.n,emit)) die(s,emit,'遭怪物擊倒');}
  else if(net>0 && !m.adam && !s.floor.tutorial && !s.floor.arena && p.career.stage==='play') {
    if((m.undead || m.infectedLook) && !s.floor.protectedTrip) afflict(p,'infection',emit);
    else if(m.big && (wave || net>=15)) afflict(p,'fracture',emit);
  }
}
function hunt(s,m,dt,walls,emit,random) {
  if(isDojoTarget(m)) {
    m.hurt=Math.max(0,m.hurt-dt);m.ice=Math.max(0,(m.ice||0)-dt);m.knock=0;
    return;
  }
  const f=s.floor;
  let p=s.hero;
  if(m.ice>0) {m.ice=Math.max(0,m.ice-dt);return;}
  let distance=Math.abs(p.x-m.x);
  m.hurt=Math.max(0,m.hurt-dt);
  m.rest=Math.max(0,m.rest-dt);
  if(hiddenAssassin(p)) {
    m.alert=false;m.vx=0;m.wind=0;m.target='';
    if(m.patrol) patrolStep(s,m,dt,walls,Infinity,false);
    return;
  }
  const spotted=f.started && distance<(m.big?350:189);
  if(m.patrol && patrolStep(s,m,dt,walls,distance,spotted)) return;
  if(spotted || inside(m)) m.alert=true;
  if(m.kind==='king' && m.duel) {
    crownAction(m,p,dt,walls,(damage,wave)=>enemyHit(s,m,damage,emit,wave));
    m.knock=0;
    integrate(s,m,dt,walls);
    return;
  }
  const type=hunterType(m);
  if(type) {
    m.vx=0;
    return huntSpecial(s,m,type,dt,walls,damage=>enemyHit(s,m,damage,emit));
  }
  const bait=beastBait(p,m);
  if(bait){p=bait;distance=Math.abs(p.x-m.x);}
  const wall=walls.find(b=>(b.x-p.x)*(b.x-m.x)<0);
  const reach=m.big?39:31;
  const close=distance<reach && p.y>BASE-(m.big?48:36);
  const atGate=m.big && wall?.door && near(m,wall,28);
  m.vx=0;
  if(m.burst) m.burst=Math.max(0,m.burst-dt);
  if(m.kind==='king') {
    m.delay=Math.max(0,(m.delay||0)-dt);
    if(m.alert && !m.delay && !m.wind && !wall && distance<160) {
      m.wind=.92;
      m.target='shock';
      m.delay=4.2;
    }
  }
  if(m.wind>0) {
    m.wind=Math.max(0,m.wind-dt);
    if(!m.wind) {
      m.rest=m.big?.9:.72;
      m.burst=.19;
      if(m.kind==='king') m.shockFlash=false;
      if(m.target==='door' && atGate) {
        s.elevator.door=Math.max(0,s.elevator.door-(25-s.elevator.armor*ARMOR.reduction));
        emit('hurt','門板耐久 '+s.elevator.door+'%',GATE,BASE-44);
        if(!s.elevator.door) {
          f.open=true;
          if(!f.started) {openFloor(s,random);f.started=true;}
          f.repair=3;
          emit('break','電梯門被撞開了！',GATE,BASE-55);
        }
      } else if(!wall) {
        const wave=m.target==='shock';
        if(m.kind==='king') m.shockFlash=wave;
        if(wave) { m.burst=.22;emit('break','',m.x,BASE); }
        const hit=wave?distance<156 && p.y>BASE-25:m.target==='hero' && close;
        m.target='';
        if(!hit) return;
        if(bait && !wave)return woundBeast(s.hero,m.big?25:14,emit,random);
        enemyHit(s,m,wave?30:m.kind==='king'?36:m.big?25:14,emit,wave);
      }
    }
  } else if(m.alert && !m.hurt) {
    m.dir=p.x<m.x?-1:1;
    if((!wall && close) || atGate) {
      if(!m.rest) {
        m.wind=m.big?.57:.38;
        m.target=atGate?'door':'hero';
      }
    } else if(distance>8 && m.rest<.48) {
      m.vx=m.dir*(p.blood?.sp.bnRule && !m.big && distance<300?.65:1)*((m.kind==='runner'||m.kind==='lynx')?131:m.kind==='king'?80:m.big?58:86);
    }
  }
  m.vx+=m.knock;
  m.knock*=Math.pow(.87,dt*60);
  integrate(s,m,dt,walls);
}
export function edge(f) {
  return frontier(f);
}
function evacuate(s,random,emit) {
  recallFreight(s,true);
  const p=s.hero;
  if(s.floor.room!==-1 || !inside(p)) {
    s.deathFloor=s.floor.n;
    const {id,visit,region}=s.floor.world;
    s.deathWorld={id,visit,region};
    die(s,emit,'世界完全崩塌，未能撤回電梯');
  } else {
    bank(s,emit);
    if(p.carry) {
      if(placement(s)) moveItem(s,emit);
      else pack(s);
    }
  }
  s.elevator.door=Math.max(1,s.elevator.door);
  arrive(s,random,emit);
}
// 主街與公會試煉共用移動、技能、靈魂彈與契約。試煉改由雙方角色承傷，不進行怪物結算。
export function fighterStep(s,i,dt,emit,random,receive) {
  const p=s.hero,f=s.floor,a=area(f);
  if(timeStop(p)) {
    advanceEnd(s,dt,emit,random,target=>finishEnemy(s,a,target,emit,random),receive?.mitigate);
    return null;
  }
  const confined=!s.duel && groundedByIllness(p) && inCabin(s);
  const still=immobile(p);
  const startX=p.x;
  if(still) {i={};p.jumpBuffer=p.vx=0;}
  const handling=handleKeys(p,a,i,dt,!still && !equippedArt(p,primarySlot) && !s.travel && !s.duel?.result,
    !still && !p.carry && !p.pack?.riding && !wearingGod(p) && !diving(f));
  i=handling.i;
  advanceArts(p,dt);
  const direct=(mountOf(p)?.attack || p.divine || p.legion || p.blood || p.assassin || p.bow || p.swordplay) && (receive || ((target,amount,cue,source,critical,_authority,minimum=0)=>{
    if(amount<minimum) {amount=minimum;critical=false;}
    const loss=Math.min(amount,target.hp);
    target.hp-=amount;target.hurt=.16;target.alert=true;
    emit(critical?'critical':'hit','',target.x,target.y-19,null,enemyNumber(target,amount,source,critical));
    if(target.hp<=0) finishEnemy(s,a,target,emit,random);
    return loss;
  }));
  if(p.partners){
    stepBeast(s,dt,direct,emit,random);
    if(!s.duel && mountOf(p)?.attack && a.enemies.some(m=>m.hp<=0))a.enemies=a.enemies.filter(m=>m.hp>0);
  }
  const dim=!s.duel?.result && dimensionState(p,a);
  const dimension=dim?{s,p,d:dim,hit:direct,emit,random}:null;
  const motion=readMotion(p.swordplay);
  if(motion && !s.duel?.result) {
    resolveBlades(s,dt,receive,(target,amount,critical)=>{
      target.hp-=amount;target.hurt=.16;target.alert=true;
      emit(critical?'critical':'hit','',target.x,target.y-19,null,enemyNumber(target,amount,'hero',critical));
      if(target.hp<=0) finishEnemy(s,a,target,emit,random);
    },emit,dimension);
    if(dimension) advanceDimension(dimension,dt);
    if(motion.finale>.18) i={};
    if(motion.auto && (still || p.carry || s.travel || a!==motion.auto.field)) motion.auto=null;
    if(motion.auto) {
      const held=i.attackStart?primarySlot:artInputs.findIndex(key=>i[key]);
      if(!still && dim?.left && held>=0 && equippedArt(p,held)==='secondScroll') exchangeEcho(s,dim,emit);
      i={axis:i.axis,jump:i.jump,down:i.down};
    }
    if(still) motion.hold=null;
  }
  p.pulse=Math.max(0,p.pulse-dt);
  p.skill=Math.max(0,p.skill-dt);
  p.hurt=Math.max(0,p.hurt-dt);
  p.swing=Math.max(0,p.swing-dt);
  if(p.grounded) p.grace=.125;
  else p.grace=Math.max(0,p.grace-dt);
  p.jumpBuffer=i.jump?.16:Math.max(0,p.jumpBuffer-dt);
  const burden=p.carry && !talentStat(p,'carry');
  const divine=p.divine && !s.duel?.result && godContext(s,dt,emit,random,direct);
  const reaper=p.legion && reaperContext(s,dt,emit,random,direct);
  if(reaper?.m.end) i={};
  const blood=p.blood && bloodContext(s,i,dt,emit,random,direct);
  if(blood?.m.moon) i={};
  const bow=p.bow && bowContext(s,i,dt,emit,random,direct);
  const shadow=p.assassin && assassinContext(s,i,dt,emit,random,direct);
  if(shadow?.m.list) i={};
  if(bow && !p.grounded && !p.carry && !still) {
    if(i.jump && p.bow.sp.skyStep && !p.career.timers.skyStep) {
      if(!bow.castBow('skyStep')) {p.jumpBuffer=0;p.career.timers.skyStep=recharge(p,'skyStep');}
    }
    if(i.jumpHeld && p.bow.sp.glideBow) p.vy=Math.min(p.vy,46);
    if(bow.m.buff.float && p.vy>0) p.vy=0;
  }
  if(p.pack && p.grounded) p.pack.double=false;
  const saddle=saddleId(p),riding=saddle>=0,seat=courtSeat(p);
  const outside=!s.duel && !p.guild && !inside(p) && f.started;
  const swim=outside && diving(f);
  if(!swim && i.down && p.grounded && p.y<BASE && !inside(p) && (!p.guild || atPort(p))) {
    // 下穿的第一瞬間取消離台寬限，避免同時按跳反而往上。
    p.grace=p.jumpBuffer=0;
    if(!obstacles(s).some(b=>p.y===BASE-b.h && near(p,b,b.w/2+9))) p.vy=132;
  }
  let launched=false;
  if(swim && i.down) {p.vy=190;p.jumpBuffer=0;}
  if(swim && p.jumpBuffer && p.y>=BASE-90) {
    p.vy=-286;p.grounded=false;p.grace=p.jumpBuffer=0;
    emit('jump');
  } else if(p.jumpBuffer && (p.grace || saddle===4&&!p.pack.double)) {
    launched=true;
    if(riding&&!p.grace) p.pack.double=true;
    const up=footDeck(p)+1;
    if(inside(p) && up<=s.elevator.decks.length && p.x>=deckLeft(s.elevator,up)+22) {
      const g=f.theme===2 || f.float>0 ? 630 : 985;
      p.vy=-Math.sqrt(2*g*(DECK+16));
    } else p.vy=burden && !activeSuit(p)?.light?-337:saddle===6?-535:riding?-510:-430;
    handling.h.short=!inside(p) && !swim && !p.carry && !riding && (!p.guild || atPort(p)) && !wearingGod(p);
    if(outside && !swim && liveRules(f).includes('spring')) p.vy*=1.08;
    p.grace=p.jumpBuffer=0;
    p.grounded=false;
    emit('jump');
  }
  const axis=i.axis || 0;
  if(axis && p.swing<.21) p.dir=axis;
  const speed=speedOf(p)*partnerSteps(p)*walkFactor(s)*(1+(saddle===4?.55:riding?.3:seat===2?.65:seat?.4:0)+.04*bonusOf(p,4)+(p.pack?.buff.wind?.25:0)+(p.pack?.buff.haste?.15:0))*(burden && p.career.branch!==2?.65:1);
  const free=wearingGod(p,'wukong');
  const wind=!free && axis>0 && !inside(p) && f.room<0?fieldRule(f)?.wind??1:1;
  const terrain=free?1:swim?.58:outside?voyageSpeed(f,axis):1;
  const desired=axis*(blood?.speed??1)*speed*wind*terrain*(p.bow?p.swing && !p.bow.sp.bowFeet?.72:1:1-.31*Math.min(1,p.swing/.21));
  steerHero(p,desired,axis,dt);
  if((free || wearingGod(p,'nezha')) && !p.carry && !p.guild && (s.duel || !inside(p))) {
    if(i.jumpHeld || i.jump) p.vy=p.y>BASE-135?-170:0;
    else if(!p.grounded) p.vy=i.down?210:Math.max(0,p.vy)*.4;
  }
  steerSaddle(s,p,i,dt,swim,still || !!p.ice || !!s.duel?.room?.root,launched);
  const rideWalls=obstacles(s);
  if(saddle===7 && axis && !still){
    const obstacle=barrierTargets(p,rideWalls,15)[0];
    if(obstacle && obstacle.dir===axis)damageBarrier(s,obstacle,emit,null,obstacle.block.hp,random);
  }
  integrate(s,p,dt,saddle===3?rideWalls.filter(w=>w.door):rideWalls,true,i.down);
  // 副本戰後只保留移動與跳躍，契約獸和主動技能不再攻擊。
  if(s.duel?.result==='loot') return null;
  // 單按技能失敗不補打普攻。刀客的自訂 J 缺劍心時可長按蓄心。
  const customAttack=i.attack && equippedArt(p,primarySlot);
  const basicHeld=holdBasic(p.swordplay,customAttack,i,dt);
  let slot=customAttack && i.attackStart?primarySlot:artInputs.findIndex(key=>i[key]);
  if(p.swordplay) slot=chargeSlot(p,i,slot,dt,equippedArt);
  if(bow) slot=bowHold(p,i,slot,dt,equippedArt);
  if(blood && slot<0 && i.heldArts) {
    for(let n=0;n<=primarySlot;n++) {
      const k=equippedArt(p,n);
      if(i.heldArts&(1<<n) && (k==='bnGive'||k==='bnTake') && !p.career.timers[k]) {slot=n;break;}
    }
  }
  const ctx=divine || reaper || blood || shadow || bow || (p.pack?packEncounter(p,a.enemies,obstacles(s),edges(s),(m,damage,cue,source,critical,authority)=>{
    if(receive) return receive(m,damage,cue,source,critical,authority);
    m.hp-=damage;m.hurt=.16;m.alert=true;
    emit('hit','',m.x,m.y-19,cue,enemyNumber(m,damage,source,critical));
    if(m.hp<=0) finishEnemy(s,a,m,emit,random);
  },(target,cue)=>damageBarrier(s,target,emit,cue)):(receive || dimension)?{hit:receive}:null);
  if(bow) bow.hit=receive;
  if(p.pack) ctx.destination=p.x+p.dir*Math.max(0,Math.min(100+15*(p.pack.sp.blink||0),(p.dir>0?ctx.right:-ctx.left)-14));
  if(dimension) ctx.dimension=dimension;
  if(dim?.left && slot>=0 && equippedArt(p,slot)==='secondScroll') {
    exchangeEcho(s,dim,emit);slot=-1;
  }
  // 蓄力放開與連段特例仍先判定。只保留冷卻末段一次意圖，不預支資源。
  slot=bufferedSlot(handling.h,slot,dt,k=>equippedArt(p,k),k=>nextDraw(p.swordplay,k)?0:remaining(p,k),
    still || p.carry || i.door || i.moveItem || i.next || i.eat || s.travel || s.duel?.result || motion?.auto || motion?.hold || motion?.finale>.18 || reaper?.m.end);
  const end=slot>=0 && equippedArt(p,slot)===finalBlade;
  const marks=end?endTargets(s):null;
  const focus=p.swordplay?.focus;
  const art=slot<0?null:beginArt(p,slot,emit,end?{marks}:ctx);
  if(divine && wearingGod(p,'nezha')) {
    for(let j=0;j<artInputs.length;j++) if(j!==slot && i[artInputs[j]]) beginArt(p,j,emit,ctx);
  }
  if(art===finalBlade) {startEnd(s,marks,focus);return art;}
  if(art && bookFor(art)) {
    beginBook(p,a,art);
    openDimension(s,dim,art);
  }
  if(readMotion(p.swordplay)?.auto) {
    playBook(s,art?0:dt,key=>strike(s,emit,key,random,ctx,focus));
    return art;
  }
  if(p.pack && !receive) a.enemies=a.enemies.filter(m=>m.hp>0);
  if(art==='echo' || art==='frost' || art==='wave' || art==='foxfire' || newJobArts[art]?.hit) strike(s,emit,art,random,ctx,focus);
  if(art==='stasis' || art==='cyclone'){
    if(reaper)reaper.throne(p.legion.weapon);
    suitField(s,art);
  }
  if(bow) {
    bowUpdate(bow,i.attack && !customAttack,dt,[0,1,2,3,4,5].map(n=>equippedArt(p,n)));
    if(!s.duel) a.enemies=a.enemies.filter(o=>o.hp>0);
  }
  if(shadow) {
    assassinUpdate(shadow,i.attack && !customAttack);
    if(!receive) a.enemies=a.enemies.filter(o=>o.hp>0);
  }
  if(blood) {
    bloodUpdate(blood,i.attack && !customAttack,art);
    if(!receive) a.enemies=a.enemies.filter(o=>o.hp>0);
  }
  if(reaper) {
    reaperUpdate(reaper,i.attack && !customAttack,art);
    if(!receive) a.enemies=a.enemies.filter(o=>o.hp>0);
  }
  if(divine) {
    godUpdate(divine,i.attack && !customAttack);
    if(!receive) a.enemies=a.enemies.filter(o=>o.hp>0);
  }
  if(!divine && !reaper && !blood && !shadow && !bow && !p.carry && !p.swing && i.attack && (!customAttack || basicHeld) && !readMotion(p.swordplay)?.hold) {
    if(!axis) {
      const closest=a.enemies.filter(m=>near(m,p,basicAttack(p).range) && Math.abs(p.y-m.y)<=(m.big?53:39) && (!sealed(s) || inside(m)===inside(p)) && !obstacles(s).some(w=>(w.x-m.x)*(w.x-p.x)<0))
        .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
      if(closest) p.dir=Math.sign(closest.x-p.x) || p.dir;
      else if(i.face===1 || i.face===-1) p.dir=i.face;
    }
    strike(s,emit,null,random,ctx);
  }
  if(i.attack && !customAttack && p.carry && i.attackStart) emit('note','放下手中物品才能攻擊');
  if(p.pack) {
    Object.assign(ctx,packEncounter(p,a.enemies,obstacles(s),edges(s),ctx.damage,ctx.hitBarrier));
    if(!receive || a.enemies.length) updatePack(ctx,dt,emit,random);
    if(!receive) a.enemies=a.enemies.filter(m=>m.hp>0);
  }
  if(confined && p.x>CABIN_RIGHT) {p.x=CABIN_RIGHT;p.vx=0;}
  if(still) {p.x=startX;p.vx=0;}
  return art;
}
export function step(s,i,dt,emit=()=>{},random=Math.random) {
  if(s.dead){finishRevival(s);return;}
  const group=coopActors.get(s.hero);
  if(settleHealth(s,Date.now(),emit) || !s.hero.traits.length) return;
  if(s.travel>0) {
    s.travel-=dt;
    radioTravel(s,emit);
    if(s.travel<=0) arrive(s,random,emit);
    return;
  }
  const p=s.hero, f=s.floor;
  if(!exploring(p)) return;
  const shared=adamSessions.get(s),core=shared && metroZone(f);
  if(core?.sector===10 && !shared.ready(core)) {
    // 分頁恢復後先等伺服器更新亞當，不重演攻擊。個人的請神時間及冷卻照常推進。
    if(p.divine)divineClock(p,dt,emit);
    if(i.next) metroRecall(s);
    if(core.signal>0 && (core.signal-=dt)<=0) {metroLeave(s);emit('gate','回程完成 · 回到原樓層電梯');}
    return;
  }
  if(timeStop(p)) {
    advanceEnd(s,dt,emit,random,target=>finishEnemy(s,area(f),target,emit,random));
    if(metroZone(f)) metroCredit(s,emit);
    return;
  }
  if(!group?.guest)advancePast(s,dt);
  if(!wearingGod(p) && !f.tutorial && !f.arena && p.career.stage==='play' && f.started) {
    const before=missRate(p);
    p.health.awake+=dt;
    if(before<missRate(p)) emit('note','長期缺眠，攻擊可能落空 · 回艙睡覺');
  }
  if(immobile(p)) i={next:i.next,door:i.door && inCabin(s),eat:i.eat,moveItem:!!p.carry && i.moveItem};
  const wasStarted=f.started;
  if(wasStarted && !group?.guest) {
    advanceStay(f,dt);
    advanceWorld(f,dt);
    if(collapsed(f)) {group?.collapse();return evacuate(s,random,emit);}
  }
  if(!group?.guest)f.aperture=bound(f.aperture+(f.open?1:-1)*dt*3.5,0,1);
  if(!group?.guest)f.repair=Math.max(0,f.repair-dt);
  if(practiceTarget(f)) {
    if(collapsing(f)) f.enemies=f.enemies.filter(m=>!m.practice);
    else i=p.y<BASE-13?{down:i.down}:{attack:i.attack};
  }
  if(p.guild?.to && !immobile(p)) {
    climbGuild(p,dt,emit);
    return;
  }
  metroDiscovery(s,emit);
  const metro=metroZone(f);
  // 核心內由 metroTick 同步實體與殘魂，離場後仍依原擊殺時間重生。
  if(metro?.sector!==10 && s.elevator.metropolis?.until) metroClock(s.elevator.metropolis,Date.now());
  if(metro) {
    if(i.next) metroRecall(s);
    if(i.door) {
      const exit=metroTarget(s);
      if(exit && metroRoute(s,exit.dest)) {emit('gate','末日都市 · '+metroNames[exit.dest]);return;}
      emit('note','到街道兩端按 E 通行，回電梯用回程信標');
    }
    i={...i,next:false,door:false,moveItem:false};
  }
  const retiring=!metro && groundedByIllness(p) && !inCabin(s);
  if(retiring) {
    // 已在外面仍可沿原路撤回，不開新支線。
    const retreat=f.room<0?-1:Math.sign(area(f).sites.find(o=>o.type==='exit')?.x-p.x);
    if(!p.guild && p.vx*retreat<0) p.vx=0;
    i={axis:i.axis===retreat?i.axis:0,jump:i.jump,down:i.down,eat:i.eat,door:i.door && (canDoor(s) || portal(s)?.type==='exit' || !!p.guild)};
  }
  if(i.door && useGuild(s,emit)) return;
  if(i.door && p.guild) emit('note',atPort(p)?'靠近攤主、人機或星軌站再按 E':'走近樓梯、出口或大廳中央再互動');
  else if(i.door) {
    const site=portal(s);
    if(!interactionEnabled(s,site)) emit('note',fieldInteraction(s)?.reason || '附近沒有可互動的目標');
    else if(site) interact(s,site,emit,random);
    else toggleDoor(s,emit,random);
  }
  const a=area(f);
  if(i.moveItem) {
    if(p.swing) emit('note','停止攻擊後再搬運');
    else moveItem(s,emit);
  }
  if(i.eat) eat(s,emit,i.onlyKit);
  if(i.next) {
    depart(s,emit,random);
    if(s.travel) return;
  }
  if(f.started && !metro && !group?.guest) {
    if(!wasStarted) {advanceStay(f,dt);advanceWorld(f,dt);}
    if(collapsed(f)){group?.collapse();return evacuate(s,random,emit);}
    expeditionTick(s,dt,emit,random);
  }
  const art=fighterStep(s,i,dt,emit,random);
  if(metro) metroCredit(s,emit);
  if(!metro && f.n>=12 && !timeStop(p)) {stepEcho(s,dt,emit);radioStep(s,dt,emit);}
  if(art && !inCabin(s) && f.room===-1 && !s.duel) questSkill(p);
  if(timeStop(p)) return;
  // 塔內與商街分屬不同空間，移動技能不能越過大廳邊界或拾取街上的物品。
  if(p.guild) {
    const hall=guildHall(p.guild.level);
    p.x=bound(p.x,hall.left,hall.right);
    return;
  }
  const pull=art==='pull' || art==='cyclone';
  if(!group || group.lead())advanceDrops(a.loot,dt);
  if(!retiring)advancePets(s,dt,emit,random);
  const canReach=lootReach(s,art);
  const target=i.pickup && nearbyGear(s,canReach);
  a.loot=a.loot.filter(o=>{
    if(retiring || immobile(p)) return true;
    if(!canReach(o)) return true;
    if(isGearDrop(o.type)) {
      if(!pull && target!==o) return true;
      // 集齊全套或同款多次掉落。重複品只回收一次，不改動穿戴欄。
      let message=receiveGear(p,o.type);
      if(!message) {
        if(p.gear>=Number.MAX_SAFE_INTEGER) return true;
        p.gear++;message='重複裝備 · 回收零件 +1';
      }
      coopGain(p,'gear:'+o.type);
      emit('pickup',message,o.x,o.y-9);
      return false;
    }
    if(!bagFind(p,s.home,o.type)) return true;
    emit('pickup',(MATERIALS[o.type]??ingredients[o.type]??'電梯幣')+' +1',o.x,o.y-9);
    return false;
  });
  if(metro) {
    if(!wearingGod(p)) {advanceNeeds(s,dt,emit);advanceCondition(s,dt,emit);}
    metroTick(s,dt,enemyHit,emit);
    return;
  }
  metroDiscovery(s,emit);
  bank(s,emit);
  escortTick(s,dt);
  const scan=scanFrontier(s,i);
  if(scan)emit('note',scan);
  f.seen=Math.max(p.x,f.seen);
  if(!inside(p) && p.x>edge(f)) {
    die(s,emit,'被崩塌的樓層吞沒');
    return;
  }
  if(!wearingGod(p)) {
    advanceNeeds(s,dt,emit);
    advanceCondition(s,dt,emit);
    if(fieldTick(s,dt,emit) && !lotusSave(p,f.n,emit)) return die(s,emit,'未能避開環境危害');
  }
  const enemyDt=dimensionSlow(p)?dt*.25:dt;
  if(group && !group.lead())return;
  riftTick(s,enemyDt,enemyHit,emit);
  if(s.dead) return;
  const walls=obstacles(s);
  for(const m of a.enemies) {
    if(m.practice) {
      approachPlayer(m,p,dt);
      continue;
    }
    const target=group?.target(m)??s;
    if(!m.patrol && !m.alert && !inside(m) && !near(target.hero,m,430)) continue;
    hunt(target,m,enemyDt,walls,coopActors.get(target.hero)?.emit??emit,random);
    if(s.dead) break;
  }
}
