import { coopGain } from './coop-hooks.js';
import { rackCapacity, rackSize, occupiedSlots, roomFor, cargoKey } from './warehouse.js';
import { heroAttackPower } from './attack-power.js';
import { commissionPack, questMark } from './quest-record.js';
import { moveBatch } from './expiry.js';
import { works } from './grid.js';
import { expansionGoal } from './happiness.js';
import { isSupplyCase, unloadCase, caseSize, supplyCases } from './supplies.js';
import { summonTierEnd, summonLevel } from './summon-data.js';
import { depositFinds } from './pantry.js';
import { provisions } from './provision-data.js';
import { secureSamples } from './disaster.js';
import { syncPack } from './contract.js';
import { cabinUpgrade } from './elevator.js';
import { gearItems, gearBonus, gearText, toggleGear } from './equipment.js';
import { fashionStat } from './fashion-power.js';
import { BAY, finishDelivery } from './building.js';
import { inProfession } from './progression.js';
import { talentStat } from './talent-data.js';
import { ARMOR, GOODS, GATE } from './data.js';
import { inside, leftEnd } from './physics.js';

export const MATERIALS={...Object.fromEntries(Object.entries(provisions).map(([k,v])=>[k,v.name])),gear:'零件',wood:'木材',herb:'藥草',gem:'晶石'};
// 製作後只補存原有三種採集物，零件等到回艙時再依自動存入設定處理。
const refillAfterCraft=k=>k==='wood' || k==='herb' || k==='gem';
export const RESOURCES=Object.keys(MATERIALS);
export const EQUIP=Object.fromEntries(Object.entries(gearItems).map(([id,item])=>[id,item.name]));
export const DYES=['琥珀','薄荷','星紫','櫻紅'];
export const hasDevice=(h,type)=>h.items.some(o=>o.type===type && works(o));
export const capacity=rackCapacity;
export const stored=occupiedSlots;
export const needed=p=>3+p.rank;
export const attackPower=heroAttackPower;
export const pulseRange=()=>114;
export const pulsePower=p=>3+Number(p.career.job===2)+gearBonus(p,'pulse')+talentStat(p,'pulse');
export const speedOf=p=>182+talentStat(p,'speed')+fashionStat(p,'speed')+(p.carry?gearBonus(p,'haul')+talentStat(p,'haul')+fashionStat(p,'haul'):0)+gearBonus(p,'speed')+(p.career.branch===1?20:0)+(p.career.sprint?115:0);
export const ordinaryBossXP=12;
export const xpGain=(p,amount)=>amount+talentStat(p,'xp');
export function award(p,amount) {
  coopGain(p,'xp',xpGain(p,amount));
  p.xp+=xpGain(p,amount);
  return applyExperience(p);
}
export function applyExperience(p) {
  if(p.divine) return false;
  const old=p.rank;
  // 保留已取得的階級。超過當階上限的經驗原樣留在 xp，結算時不重複套用天賦。
  const cap=p.pack?summonTierEnd(p.pack.tier):p.legion||p.blood||p.assassin||p.swordplay||p.bow?summonTierEnd(summonLevel(p.rank).tier):Infinity;
  while(p.rank<cap && p.xp>=needed(p)) {
    p.xp-=needed(p);
    p.rank++;
  }
  if(old!==p.rank) syncPack(p);
  return old!==p.rank;
}
export function deposit(s,onlyMaterials=false) {
  const h=s.home,p=s.hero;
  let total=0;
  if(s.floor.room>=0 || !inside(p)) {
    if(p.x>GATE+12 && Object.keys(p.keep).length) p.keep={};
    return 0;
  }
  if(!onlyMaterials && isSupplyCase(p.carry) && roomFor(h,supplyCases[p.carry.type].foodId)>=caseSize && unloadCase(p,h)) total+=caseSize;
  if(!onlyMaterials && p.escort && (h.residents??0)<Number.MAX_SAFE_INTEGER) {
    h.residents=(h.residents??0)+1;
    delete p.escort;total++;
  }
  if(!onlyMaterials) total+=secureSamples(s)+depositFinds(p,h);
  if(!h.manualStorage) for(const k of RESOURCES) {
    if(onlyMaterials && !refillAfterCraft(k)) continue;
    const available=p[k]-(p.keep[k] || 0);
    if(available<=0) continue;
    const n=Math.min(available,roomFor(h,k));
    moveBatch(p,h,k,n);
    h[k]+=n;
    p[k]-=n;
    total+=n;
  }
  s.floor.banked+=total;
  return total;
}
// 手動提領的物品保留到走出門口，避免下一幀立即存回。
export function transferAmount(s,k,out,amount=1) {
  const p=s.hero,h=s.home;
  if(!RESOURCES.includes(k) || s.floor.room!==-1 || s.duel || p.duel || p.guild || !inside(p) || s.dead || s.travel || !Number.isSafeInteger(amount) || amount<1) return 0;
  const source=out?h:p,target=out?p:h;
  const free=out?Number.MAX_SAFE_INTEGER:roomFor(h,k);
  const n=Math.min(amount,source[k],free,Number.MAX_SAFE_INTEGER-target[k]);
  if(n<=0) return 0;
  moveBatch(source,target,k,n);
  source[k]-=n;target[k]+=n;
  if(out) p.keep[k]=(p.keep[k]||0)+n;
  else if(p.keep[k]) p.keep[k]=Math.max(0,p.keep[k]-n);
  return n;
}
export function transfer(s,k,out) {return transferAmount(s,k,out)===1;}
export const RECIPES={
  tier:['擴建電梯','向左增加一間可走入的艙房',{gear:2,wood:2}],
  store:['擴建電梯箱','新增 12 格，每格同種物品最多 99 件',{gear:2,wood:2}],
  armor:['強化門板','每階降低 '+ARMOR.reduction+' 點撞擊傷害',{gear:ARMOR.cost}],
  bench:['工作台','解鎖裝備、發電機與回程信標',{wood:2,gear:2}],
  generator:['發電機','木材發電、供電給信標，每次換樓修復 20 點耐久',{gear:3,gem:1},'bench'],
  battery:['蓄電池','儲存 8 點家電備用電力',{gear:3,gem:1},'bench'],
  climate:['冷氣','耗電調節本層艙溫',{gear:3,wood:1},'bench'],
  shower:['淋浴間','消耗一份水清潔身體',{wood:3,gear:2}],
  beacon:['回程信標','供電後每層可帶著戰利品返回一次',{gear:2,gem:2},'bench'],
  bed:['床鋪','關門後靠近休息，每層一次',{wood:3,gear:1}],
  barrel:['集雨儲水桶','接取生水，回壁爐煮沸',{wood:2,gear:1}],
  stove:['壁爐','已解鎖後可製作額外爐台，共用火力',{wood:2,gear:2}],
  fridge:['冰箱','生鮮保鮮期加倍，罐頭回復提高到 50',{gear:3,wood:1}],
  shelf:['貨架','可搬移的大型踏板',{wood:2,gear:1}],
  box:['木箱','可搬移的小型踏板',{wood:2}],
  kits:['隨身藥包','在外可用，回復 45 點生命',{herb:2}],
  ...Object.fromEntries(Object.entries(gearItems).map(([id,item])=>
    [id,[item.name,gearText(id),item.cost,'bench']])),
};
export function quote(s,key) {
  const h=s.home,p=s.hero,c=s.elevator;
  const [name,desc,base,device]=RECIPES[key];
  const cost={...base};
  const tier=key==='tier', store=key==='store';
  const target=cabinUpgrade(key)?c:h;
  if(tier || store) cost.gear+=target[key];
  const cap=key==='armor'?ARMOR.max:0;
  const supply=key==='tier'?'expand':key==='bench'?'bench':null;
  const sponsor=supply && commissionPack(s,supply)?supply:null;
  const gap=tier?expansionGoal(c).missing:0;
  let reason='';
  if(s.dead || s.travel) reason='暫時無法操作';
  else if(!inProfession(p)) reason='完成首趟搬運並換樓後開放';
  else if(!inside(p)) reason='回電梯製作';
  else if(key==='stove' && h.hearth===undefined) reason='先解鎖壁爐';
  else if(store && !Number.isSafeInteger(capacity(h)+rackSize)) reason='超出安全數量範圍';
  else if(tier && !Number.isSafeInteger((c.tier+2)*BAY)) reason='超出安全座標範圍';
  else if(gap) reason='幸福度還差 '+gap;
  else if(cap && target[key]>=cap) reason='已升滿';
  else if(EQUIP[key] && p.owned[key]) reason='已擁有';
  else if(GOODS[key] && p.carry) reason='請先放下手中家具';
  else if(device && !hasDevice(c,device)) reason='需先安置'+GOODS[device].name;
  else if(['bench','generator','beacon'].includes(key) && hasDevice(c,key)) reason='已安置';
  else if(!sponsor) reason=Object.entries(cost).filter(([k,n])=>h[k]+(store?p[k]:0)<n)
    .map(([k,n])=>'缺'+MATERIALS[k]+(n-h[k]-(store?p[k]:0))).join('、');
  return {name,desc,cost,cap,reason,sponsor};
}
// 配方和介面共用檢查條件。只有實際完成時才扣除庫存。
export function craft(s,key) {
  if(!Object.hasOwn(RECIPES,key)) return false;
  const {reason,cost,sponsor}=quote(s,key);
  if(reason) return false;
  const h=s.home,p=s.hero;
  if(sponsor) questMark(p,sponsor);
  else for(const [k,n] of Object.entries(cost)) {
    // 滿倉時也能用隨身材料擴倉，優先扣箱內存量。
    const bag=key==='store'?Math.max(0,n-h[k]):0;
    h[k]-=n-bag;
    if(bag){p[k]-=bag;if(p.keep[k])p.keep[k]=Math.max(0,p.keep[k]-bag);}
  }
  if(GOODS[key]) p.carry={type:key,id:'工坊-'+(++h.serial),x:GATE+1,crafted:true};
  else if(EQUIP[key]) {p.owned[key]=true;toggleGear(p,key);}
  else if(key==='kits') p.kits++;
  else (cabinUpgrade(key)?s.elevator:h)[key]++;
  deposit(s,true);
  return true;
}
// 安置後不再標記為手持製作品，但編輯、搬放及舊存檔都保留工坊編號。
export const workshopMade=item=>!!item?.crafted || item?.id==='工坊-壁爐' || /^工坊-\d+$/.test(item?.id);
// 手持與工作台共用每件回收量。工坊成品不重複取得探索加成。
export function salvageYield(p,item) {
  const k=item.type;
  let wood=k==='box'||k==='shelf'||GOODS[k].wood?1:0;
  let gear=(wood?0:1)+(k==='shelf'||k==='bench'?1:0);
  if(!workshopMade(item)) {
    wood+=talentStat(p,'wood');
    gear+=talentStat(p,'gear')+(p.career.job===4?1:0);
  }
  return {wood,gear};
}
export function salvage(s) {
  const p=s.hero;
  if(!p.carry || isSupplyCase(p.carry) || s.dead || s.travel) return false;
  const {wood,gear}=salvageYield(p,p.carry);
  p.carry=null;p.wood+=wood;p.gear+=gear;
  coopGain(p,'wood',wood);coopGain(p,'gear',gear);
  deposit(s);
  return true;
}
export function homeSize(h) { return Math.round((GATE-leftEnd(h)-20)/10); }
export function pack(s) {
  const p=s.hero;
  if(s.duel || p.guild || s.floor.room!==-1 || !inside(p) || s.dead || s.travel || !p.carry || isSupplyCase(p.carry)) return false;
  if(!roomFor(s.home,cargoKey(p.carry.type))) return false;
  s.home.packed.push(p.carry);
  finishDelivery(s,p.carry);
  p.carry=null;
  return true;
}
export function unpack(s,index) {
  const p=s.hero;
  if(s.duel || p.guild || s.floor.room!==-1 || !inside(p) || s.dead || s.travel || p.carry || !Number.isInteger(index) || !s.home.packed[index]) return false;
  p.carry={...s.home.packed.splice(index,1)[0],packed:true};
  return true;
}

// 製作或穿脫只在副本上結算，儲存成功才套用材料與裝備變更。
export function saveGear(s,id,make,write) {
  if((make && !Object.hasOwn(gearItems,id)) || !inProfession(s.hero) || s.travel || s.dead) return false;
  const next=structuredClone(s);
  if(!(make?craft(next,id):toggleGear(next.hero,id))) return false;
  if(!write(next)) return false;
  Object.assign(s,next);
  return true;
}
