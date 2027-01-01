import { coopSupport } from './coop-hooks.js';
import { MEDIUM, godOf, divineArts, mortalKeys, godWeapon, hasMask } from './divine-data.js';
import { firstMask } from './divine-state.js';
import { REAPER, reaperArts, initLegion } from './reaper-data.js';
import { BLOOD, bloodArts, freshBlood, bloodHint, bloodUpgrade } from './blood-data.js';
import { readBlood, bloodCost } from './blood-state.js';
import { ASSASSIN, freshAssassin, assassinArts, assassinHint, assassinUpgrade } from './assassin-data.js';
import { rankLife } from './talents.js';
import { martialMana } from './combat-attributes.js';
import { ARCHER, bowArts, freshBow } from './bow-data.js';
import { readBow } from './bow-state.js';
import { endPossession } from './possession.js';
import { finalBlade } from './blade-routes.js';
import { nextDraw, focusRate, readMotion, focusCost } from './sword-focus.js';
import { advancedSwordArts, swordEvolution } from './sword-tree.js';
import { SWORDSMAN, swordArts, focusManaHint } from './sword-data.js';
import { freshSword, tickSword, prepareSword } from './sword.js';
import { raidCooldown } from './raid-gear.js';
import { SUMMONER, summonCommands, summonRoster } from './summon-data.js';
import { syncPack, fieldSpirits } from './contract.js';
import { contractArts, learned, evolved } from './contract-data.js';
import { castContract, selectionCasts } from './contract-cast.js';
import { jobCombat, newJobArts, jobOwns, fillJobArts } from './job-combat.js';
import { validSlot, bindingKeys, baseArt, setBaseArt, firstTalentArt, hasTalentArt } from './skill-bar.js';
import { suitArts, activeSuit } from './fashion-power.js';
import { inProfession, firstTrip } from './progression.js';
import { talentStat } from './talent-data.js';
// 就職與選單共用開放名單。JOBS 的索引是存檔編號，舊職業只供已就職角色讀取及使用。
export const selectableJobs=Object.freeze([SUMMONER,SWORDSMAN,ARCHER,ASSASSIN,BLOOD,REAPER,MEDIUM]);
export const JOBS=[
  {name:'破陣者',skill:'wave',passive:'生命在一半以下時，普攻傷害 +1',mark:'武'},
  {name:'靈藥師',skill:'heal',passive:'罐頭額外回復 10 點生命',mark:'靈'},
  {name:'霜術師',skill:'frost',passive:'共鳴傷害 +1',mark:'霜'},
  {name:'守界者',skill:'ward',passive:'受到怪物的傷害減少 2 點',mark:'盾'},
  {name:'機巧師',skill:'pull',passive:'拆解非工坊家具多得 1 個零件',mark:'機'},
  {name:'召喚師',style:'召喚夥伴協戰，分攤傷害',skill:'summon',passive:'靈魂契約 · 出戰夥伴共同分攤怪物傷害，消耗魔力復甦',mark:'契'},
  {name:'刀客',style:'近身連斬，蓄劍心打出爆發',skill:'moonCut',passive:'劍心 · 普攻免費，施放技能消耗劍心。每段命中、格擋與精準閃避可恢復劍心，受擊降低。'+focusManaHint,mark:'刀'},
  {name:'弓箭手',style:'遠距鎖敵，邊走邊射',skill:'trio',passive:'心眼鎖敵 · 每射一箭得 1 箭意，命中留下可召回的箭。',mark:'弓'},
  {name:'刺客',style:'隱身背刺，擊殺刷新攻擊技',skill:'veil',passive:'背刺必暴擊 · '+assassinHint,mark:'影'},
  {name:'噬血者',style:'獻血蓄力，命中吸血，無 MP',skill:'bnGive',passive:'免感冒和骨折 · '+bloodHint,mark:'血'},
  {name:'死靈君王',style:'締結亡靈契約，統御冥界大軍',skill:'nrCut',passive:'亡者支配 · 擊倒敵人後可呼喊殘魂',mark:'冥'},
  {name:'請神使',style:'隨機首張面具，請神切換三境',skill:'gdCloud',passive:'凡人之軀 · 固定 0 階 1 級，收集面具借用神兵與招式',mark:'神'},
];
export const ART={
  ...divineArts,
  ...reaperArts,
  ...bloodArts,
  ...assassinArts,
  ...bowArts,
  ...summonCommands,
  ...contractArts,
  ...suitArts,
  ...newJobArts,
  echo:{name:'共鳴',desc:'對周圍敵人造成傷害並擊退',seconds:7,color:'#68edff'},
  sprint:{name:'疾行',desc:'4 秒內提高移速，可在搬運時使用',seconds:10,color:'#ffdc75'},
  wave:{name:'破空',desc:'對前方敵人造成三倍普攻傷害',seconds:5,color:'#ff9263'},
  heal:{name:'回春',desc:'回復 30 點生命',seconds:15,color:'#86ffad'},
  frost:{name:'霜環',desc:'凍結周圍敵人 2 秒並造成範圍傷害',seconds:9,color:'#94c5ff'},
  ward:{name:'守界',desc:'4 秒內抵擋怪物傷害，無法抵擋崩塌',seconds:12,color:'#cc9bff'},
  pull:{name:'磁引',desc:'收取周圍未被牆壁阻隔的物資',seconds:6,color:'#ffce67'},
};
export const BRANCHES=[
  {name:'狩獵',goal:'擊倒 3 隻怪物',hint:'靠近怪物，按住攻擊或使用傷害技能。',perk:'對巨獸與守衛的每次攻擊 +2',quota:3},
  {name:'探勘',goal:'進入 2 個不同的室內區域',hint:'到發光的入口點互動，回主街後再找另一個入口。',perk:'擴大撿拾範圍，移動速度 +20',quota:2},
  {name:'營造',goal:'拆除 2 道路障',hint:'走到路障旁，面向路障按住攻擊，直到路障碎裂。',perk:'拆路障傷害 +1，搬運不再減速',quota:2},
];
export function career(stage='job') {
  return {stage,job:null,branch:null,slots:[],learned:[],timers:{},ward:0,sprint:0,
    fx:'',flash:0,earned:[],bonus:[]};
}
export function mission() { return {counts:[0,0,0],claimed:false}; }
// 職業編號沿用舊存檔。只有符合就職條件且明確指定現有職業才能套用。
export function chooseJob(p,index,random=Math.random) {
  const a=p.career;
  if(a.stage!=='job' || a.job!==null || !p.traits.length) return false;
  if(!selectableJobs.includes(index)) return false;
  a.job=index;
  if(index===MEDIUM) {
    firstMask(p,random);
    p.rank=1;rankLife(p);
  }
  if(index===REAPER) {initLegion(p);rankLife(p);}
  if(index===BLOOD) {
    p.blood=freshBlood();
    if(p.condition) p.condition.ill=false;
    if(p.health) p.health.fracture=null;
    rankLife(p);
  }
  if(index===ASSASSIN) p.assassin=freshAssassin();
  if(index===ARCHER) p.bow=freshBow();
  if(index===SWORDSMAN) p.swordplay=freshSword();
  if(p.assassin || p.bow || p.swordplay) {
    (p.assassin||p.bow||p.swordplay).mp=martialMana(p);
    rankLife(p);
  }
  syncPack(p);
  if(p.divine) {
    const kit=mortalKeys(godOf(p));
    if(!a.slots.length) a.slots=kit;
    else for(const k of kit.filter(Boolean)) {
      const slot=a.slots.indexOf(null);
      if(slot>=0) a.slots[slot]=k;
    }
  } else if(!a.slots.length) a.slots=[...jobCombat[index].arts];
  else {
    // 舊版待就職角色可保留原有共鳴、疾行及其位置。
    const empty=a.slots.indexOf(null);
    if(empty>=0) a.slots[empty]=JOBS[index].skill;
    fillJobArts(p);
  }
  a.stage='route';
  return true;
}
export function follow(p,index) {
  const a=p.career;
  if(a.job===null || !Number.isInteger(index) || !BRANCHES[index] || a.branch===index) return false;
  a.branch=index;
  return true;
}
export function known(p,k) {
  if(!k) return false;
  if(firstTrip(p)) return hasTalentArt(p,k);
  if(!p.career.slots.length) return false;
  if(Object.hasOwn(suitArts,k)) return activeSuit(p)?.skill===k;
  if(k==='echo'||k==='sprint') return !!p.career.legacyBasics || hasTalentArt(p,k);
  if(Object.hasOwn(contractArts,k)) return p.career.job===SUMMONER && learned(p,k)>0;
  if(Object.hasOwn(advancedSwordArts,k)) return p.career.job===SWORDSMAN && !!p.swordplay?.sp?.[k];
  if(Object.hasOwn(divineArts,k)) {
    const d=divineArts[k];
    return hasMask(p,d.god) && (d.slot<4 || !!p.divine.form && p.divine.god===d.god);
  }
  if(Object.hasOwn(reaperArts,k)) return !!p.legion && (jobOwns(p,k) || !!p.legion.sp[k]);
  if(Object.hasOwn(bloodArts,k)) return !!p.blood && (jobOwns(p,k) || !!p.blood.sp[k]);
  if(Object.hasOwn(assassinArts,k)) return !!p.assassin && (jobOwns(p,k) || !!p.assassin.sp[k]);
  if(Object.hasOwn(bowArts,k)) return !!p.bow && (jobOwns(p,k) || !!p.bow.sp?.[k]);
  if(jobOwns(p,k)) return true;
  if(Object.hasOwn(summonCommands,k)) return false;
  const i=JOBS.findIndex(j=>j.skill===k);
  return i>=0 && (i===p.career.job || p.career.learned.includes(k));
}
// 時裝技能覆蓋在原欄位上，移開或拆套後可立即顯示底下的技能。
export function equippedArt(p,slot) {
  if(firstTrip(p)) return slot===0?firstTalentArt(p):null;
  if(p.divine?.form) return godOf(p).arts[slot]??null;
  const a=p.career,style=a.styleSlots?.[slot];
  return style && known(p,style)?style:baseArt(a,slot);
}
// 和 J 的本職普攻一樣，凡人 O 的預設動作不寫入舊存檔，也不覆蓋自訂借招與時裝技能。
export function prayerSlot(p,slot) {
  return slot===4 && !!p.divine && !p.divine.form && !equippedArt(p,slot);
}
function stopUnequipped(p) {
  const keys=bindingKeys.map((_,i)=>equippedArt(p,i));
  if(p.swordplay?.stance && !keys.includes(p.swordplay.stance)) delete p.swordplay.stance;
  if(!p.pack) return;
  for(const k of ['infuse','barrier']) if(!keys.includes(k)) p.pack[k]=false;
  if(!keys.includes('ride') && p.pack.saddle===undefined) p.pack.riding=false;
}
export function equipArt(p,slot,k) {
  if(p.divine?.form || !inProfession(p) || !validSlot(slot) || !known(p,k) || equippedArt(p,slot)===k) return false;
  const a=p.career;
  if(Object.hasOwn(suitArts,k)) {
    const layer=a.styleSlots??={};
    const old=bindingKeys.findIndex((_,i)=>layer[i]===k);
    if(old>=0) {
      if(layer[slot]) layer[old]=layer[slot];
      else delete layer[old];
    }
    layer[slot]=k;
    stopUnequipped(p);
    return true;
  }
  const old=bindingKeys.findIndex((_,i)=>baseArt(a,i)===k);
  if(old>=0) setBaseArt(a,old,baseArt(a,slot));
  setBaseArt(a,slot,k);
  if(a.styleSlots) delete a.styleSlots[slot];
  stopUnequipped(p);
  return true;
}
// 主動套用本職預設可以找回五招；已學技能、冷卻和時裝仍可重新配置。
export function defaultJobArts(p) {
  if(p.divine?.form || !inProfession(p)) return false;
  p.career.slots=p.divine?mortalKeys(godWeapon(p)):[...jobCombat[p.career.job].arts];
  delete p.career.primary;
  delete p.career.styleSlots;
  stopUnequipped(p);
  return true;
}
export function removeArt(p,slot) {
  if(p.divine?.form || !inProfession(p) || !validSlot(slot) || !equippedArt(p,slot)) return false;
  if(p.career.styleSlots?.[slot]) delete p.career.styleSlots[slot];
  else setBaseArt(p.career,slot,null);
  stopUnequipped(p);
  return true;
}
export function artTitle(p,k) {
  if(p.blood) return bloodUpgrade(p,k)?.name??ART[k]?.name;
  if(p.assassin) return assassinUpgrade(p,k)?.name??ART[k]?.name;
  return p.bow && k==='trio' && p.bow.sp.nineShot?'九連矢':p.bow && k==='drawBow' && p.bow.sp.cloudShot?'穿雲箭':p.pack?evolved(p,k,ART[k]?.name):swordEvolution(p,k)?.name??ART[k]?.name;}
export const remaining=(p,k)=>k==='echo'?p.skill:p.career.timers[k]||0;
export function recharge(p,k) {
  if(reaperArts[k]?.tier===9) return ART[k].seconds;
  if(k==='summon') return 0;
  if(k==='bnStep' && readBlood(p.blood)?.blink) return .15;
  if(bloodArts[k] && (!bloodArts[k].tier && bloodArts[k].seconds<1 || bloodArts[k].tier===9)) return ART[k].seconds;
  if(k==='deathList' || k==='sunShot' || k===finalBlade || k==='possession') return ART[k].seconds;
  if(k==='vaultShot' && p.bow?.sp.swallowShot && (readBow(p.bow)?.vaults||0)<3) return .32;
  const blade=!!p.swordplay && Object.hasOwn(swordArts,k);
  const level=blade?p.swordplay.sp?.[k]||1:p.pack && contractArts[k]?learned(p,k):1;
  const minimum=blade && (swordArts[k].hit || k==='firstScroll')?1:2;
  const seconds=Math.max(minimum,ART[k].seconds-(level-1)-(k==='echo'?talentStat(p,'haste'):0));
  // 星律的減秒仍以 2 秒為限，較快的劍技保留原速。最後再計入副本冷卻套。
  const styled=seconds<=2?seconds:Math.max(2,seconds-(activeSuit(p)?.haste||0));
  return raidCooldown(p)*styled*(blade && swordArts[k].kind!=='開關'?focusRate(p.swordplay):1);
}
export function advanceArts(p,dt) {
  const a=p.career;
  if(p.swordplay) tickSword(p,dt);
  for(const k of Object.keys(a.timers)) {
    const left=a.timers[k]-dt;
    // 連續扣除 1/60 秒後的浮點尾差不能讓準時接招多等一幀。
    a.timers[k]=left<1e-9 && (p.divine || k==='possession' || p.legion || p.blood || p.assassin || p.bow || p.swordplay && Object.hasOwn(swordArts,k))?0:Math.max(0,left);
  }
  if(p.pack?.possession && !a.timers.possession) endPossession(p);
  for(const k of ['ward','sprint','flash']) a[k]=Math.max(0,a[k]-dt);
}
export function beginArt(p,slot,emit,ctx={}) {
  if(!inProfession(p) && !(firstTrip(p) && slot===0 && firstTalentArt(p))) return;
  const a=p.career,key=equippedArt(p,slot),spec=ART[key];
  if(!key) {emit('note','空欄位，請到技能頁配置');return;}
  if(!known(p,key)) return;
  const motion=readMotion(p.swordplay);
  if(motion?.stop || motion?.auto) return;
  if(p.carry && key!=='sprint' && !spec.carry) {emit('note','先放下家具');return;}
  const focus=p.swordplay?focusCost(key):0;
  if(focus && p.swordplay.focus<focus) {emit('note','需要 '+focus+' 劍心 · 長按 J 普攻蓄心');return;}
  if(remaining(p,key)>0 && !nextDraw(p.swordplay,key)) {emit('note',spec.name+'充能中');return;}
  if(key===finalBlade) {
    if(!p.swordplay.focus || p.swordplay.mp<1) {emit('note','終焉需要劍心與 MP，先命中敵人蓄力');return;}
    if(!ctx?.marks?.length) {emit('note','沒有可追擊的目標');return;}
  }
  if(key==='heal' && p.hp>=p.max && !coopSupport.get(p)?.some(q=>q.hp<q.max)) {emit('note','生命已滿');return;}
  if(key==='summon' || (selectionCasts.includes(key)&&ctx.id===undefined)) {emit('contract',key);return;}
  if(Object.hasOwn(swordArts,key) && !prepareSword(p,key,emit)) return;
  if(Object.hasOwn(divineArts,key)) {
    if(!ctx?.castDivine) return;
    const error=ctx.castDivine(key);
    if(error) {emit('note',error);return;}
  }
  if(Object.hasOwn(reaperArts,key)) {
    if(!ctx.castReaper) return;
    const error=ctx.castReaper(key);
    if(error) {emit('note',error);return;}
  }
  if(p.blood) {
    if(bloodArts[key] && !ctx?.castBlood) return;
    const error=bloodArts[key]?ctx.castBlood(key):bloodCost(p,key);
    if(error) {emit('note',error);return;}
  }
  if(Object.hasOwn(assassinArts,key)) {
    if(!ctx.castShadow) return;
    const error=ctx.castShadow(key);
    if(error) {emit('note',error);return;}
  }
  if(Object.hasOwn(bowArts,key)) {
    if(!ctx.castBow) return;
    const error=ctx.castBow(key);
    if(error) {emit('note',error);return;}
  }
  let cast;
  if(Object.hasOwn(summonCommands,key) || Object.hasOwn(contractArts,key)) {
    // 保留瞬移起點與收隊前的位置。只在施法成功時向畫面傳送當下的座標。
    const from=p.x,targets=[],units=p.pack.units;
    const before=units.map(u=>({x:p.x+u.dx,hp:u.hp}));
    const origins=key==='soulBurst'?fieldSpirits(p).map(u=>p.x+u.dx):null;
    const reason=castContract(p,key,spec,ctx,targets);
    if(reason) {emit('note',reason);return;}
    const members=units.filter(u=>u.out && u.hp &&
      (!['revive','remake'].includes(key)||!before[u.id].hp));
    cast={key,from,x:p.x,y:p.y,targets,id:ctx.id,liberated:key==='rallyPack' && !!p.pack.sp.liberate,
      on:key==='ride'?p.pack.riding:p.pack[key]!==false,
      xs:origins??members.map(u=>key==='pullBack'?before[u.id].x:p.x+u.dx),
      chosen:key==='avatar'?p.x:p.x+(units[ctx.id]?.dx||0)};
  }
  if(key==='echo') p.skill=recharge(p,key);
  else a.timers[key]=recharge(p,key);
  // 所有施放條件都通過後才扣款，冷卻與拔刀判定使用出手時的劍心。
  if(focus) p.swordplay.focus=key===finalBlade?0:p.swordplay.focus-focus;
  if(key==='heal') p.hp=Math.min(p.max,p.hp+30);
  if(spec.restore) p.hp=Math.min(p.max,p.hp+spec.restore);
  if(spec.guard) a.ward=Math.max(a.ward,spec.guard);
  if(spec.speed) a.sprint=Math.max(a.sprint,spec.speed);
  if(key==='ward' || key==='sprint') a[key]=Math.max(a[key],4);
  for(const q of coopSupport.get(p)??[]){
    const heal=key==='heal'?30:spec.restore||0;
    if(heal)q.hp=Math.min(q.max,q.hp+heal);
    if(key==='ward' || spec.guard)q.career.ward=Math.max(q.career.ward,spec.guard||4);
    if(key==='sprint' || spec.speed)q.career.sprint=Math.max(q.career.sprint,spec.speed||4);
  }
  a.fx=key;a.flash=.42;
  const enabled=p.bow?readBow(p.bow)?.[key==='bowRush'?'rush':'limit']:p.swordplay?p.swordplay.stance===key:p.pack?.[key];
  const title=artTitle(p,key)+(key==='soulBurst'?' · '+cast.xs.length+' 隻獻祭':'');
  emit('place',title+(spec.kind==='開關'?(enabled?' 開啟':' 關閉'):''),undefined,undefined,cast);
  return key;
}
export function progressMission(s,index,emit) {
  const m=s.floor.mission,b=BRANCHES[index];
  if(s.hero.career.branch!==index || m.claimed || m.counts[index]>=b.quota) return;
  if(++m.counts[index]===b.quota) emit('bank',b.name+'目標完成，回電梯領取');
}
export function missionReady(s) {
  const m=s.floor.mission,i=s.hero.career.branch;
  return i!==null && !m.claimed && m.counts[i]>=BRANCHES[i].quota;
}
