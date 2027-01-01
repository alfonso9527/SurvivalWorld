import { marketCatalog } from './catalog.js';
import { shopAtHero } from './haven.js';
import { inCabin } from './survival.js';
import { GOODS } from './data.js';
import { isSupplyCase } from './supplies.js';
import { unitInfo } from './grid.js';
import { hasDevice, RESOURCES, salvageYield, workshopMade } from './workshop.js';
import { carriedCounts, lockerItem } from './locker.js';
import { warehouseCounts, roomFor, batchSize, cargoKey, deliverStock } from './warehouse.js';
import { moveBatch } from './expiry.js';
import { coinBalance } from './coins.js';
import { gearItems, receiveRaidItem } from './equipment.js';
import { raidItems } from './raid-gear.js';
import { receiveGear } from './gear-loot.js';
import { petOf, gearGold, gearParts, gearGems, gearUnlock, lockedItem } from './partner-data.js';

export function brokerSite(s){
  if(s.travel || s.dead || s.duel || s.hero.guild)return '';
  if(inCabin(s) && hasDevice(s.elevator,'bench'))return 'bench';
  const id=shopAtHero(s)?.id;
  return ['forge','bazaar'].includes(id)?id:'';
}
// 回收單價是試玩值。只列出可明確扣帳的物資，永久解鎖、任務品與各種卡片不入帳。
export function saleList(s){
  const p=s.hero,rows=[];
  for(const [source,list] of [['bag',carriedCounts(p)],['box',warehouseCounts(s.home)]]){
    for(const [id,count] of list){
      const gear=raidItems[id]||gearItems[id],tier=gear?.tier??0,item=marketCatalog[id];
      if(!gear && !['resource','ingredient','medicine'].includes(item?.kind))continue;
      rows.push({source,id,key:source+'-'+id,count,name:lockerItem(id)[0],gear:!!gear,tier,locked:!!gear && lockedItem(p,id),
        price:gear?gearGold[tier]:id==='gear'?1:Math.max(1,Math.floor(item.price/2))});
    }
  }
  return rows;
}
// 同款家電依品級、耐久和製作來源分列，避免選取老舊品時拆到高階品。
function furnitureKey(item){
  const {grade,life}=unitInfo(item);
  return ['packed',item.type,grade,life,Number(workshopMade(item))].join('-');
}
export function furnitureList(s){
  if(brokerSite(s)!=='bench')return [];
  const groups=new Map();
  for(const item of s.home.packed){
    if(!Object.hasOwn(GOODS,item.type) || isSupplyCase(item))continue;
    const key=furnitureKey(item);
    if(!groups.has(key))groups.set(key,{
      key,id:cargoKey(item.type),name:GOODS[item.type].name,count:0,made:workshopMade(item),
      ...unitInfo(item),materials:salvageYield(s.hero,item)
    });
    groups.get(key).count++;
  }
  return [...groups.values()];
}
// 每種只保留一件。先留可運作的，再比較品級與剩餘耐久。
export function spareFurniture(rows){
  const best=new Map();
  const rank=r=>(r.life===0?0:1000)+(r.grade??0)*100+(r.life??0);
  for(const row of rows){
    if(!best.has(row.id) || rank(row)>rank(best.get(row.id)))best.set(row.id,row);
  }
  return rows.map(r=>({key:r.key,n:r.count-Number(best.get(r.id)===r)})).filter(v=>v.n>0);
}
export function saleQuote(s,order,op){
  const site=brokerSite(s),parts=op==='parts',furniture=op==='furniture';
  if(!site || !Array.isArray(order) || !order.length)return null;
  if(op!=='sell' && (site!=='bench' || !(parts || furniture)))return null;
  const stock=new Map((furniture?furnitureList(s):saleList(s)).map(row=>[row.key,row]));
  const q={count:0,gold:0,wood:0,gear:0,gem:0,rows:[]};
  for(const line of order){
    const row=stock.get(line?.key),n=line?.n;
    if(!row || row.locked || !Number.isSafeInteger(n) || n<1 || n>row.count || (parts && !row.gear))return null;
    stock.delete(row.key);
    q.count+=n;
    if(furniture){q.wood+=row.materials.wood*n;q.gear+=row.materials.gear*n;}
    else if(parts){q.gear+=gearParts[row.tier]*n;q.gem+=gearGems[row.tier]*n;}
    else q.gold+=row.price*n;
    q.rows.push({...row,n});
  }
  const totals=[q.count,coinBalance(s.home)+q.gold,s.hero.wood+q.wood,s.hero.gear+q.gear,s.hero.gem+q.gem,(s.home.marketStamp??0)+1];
  return totals.every(Number.isSafeInteger)?q:null;
}
function removeSale(p,h,{id,source,n}){
  const box=source==='box',bag=box?h:p;
  if(box && h.locker?.[id]){
    h.locker[id]-=n;if(!h.locker[id])delete h.locker[id];
  }else if(gearItems[id])p.owned[id]=false;
  else if(raidItems[id])p.raidGear.owned.splice(p.raidGear.owned.indexOf(id),1);
  else if(id==='antidotes')p.health.antidotes-=n;
  else if(RESOURCES.includes(id) || id==='kits'){
    moveBatch(bag,null,id,n);
    bag[id]-=n;
    if(!box && p.keep[id])p.keep[id]=Math.min(p.keep[id],p[id]);
  }else{
    const stock=box?h.pantry:p.cargo,a=stock?.[id];
    for(let i=0;a && i<a.length && n;i++){
      const take=Math.min(n,a[i]);n-=take;a[i]-=take;
    }
    if(a && !batchSize(a))delete stock[id];
    if(n && !(p.finds[id]-=n))delete p.finds[id];
  }
}
// 重新查價、核對每一列後才在副本扣貨。整單僅存一次。
export function settleSale(s,order,op,write,preview){
  const q=saleQuote(s,order,op);
  if(!q || preview && JSON.stringify(q)!==JSON.stringify(preview))return false;
  const p=structuredClone(s.hero),h=structuredClone(s.home);
  if(op==='furniture'){
    const left=new Map(q.rows.map(row=>[row.key,row.n]));
    h.packed=h.packed.filter(item=>{
      const key=furnitureKey(item),n=left.get(key);
      if(!n)return true;
      left.set(key,n-1);return false;
    });
    for(const k of ['wood','gear']){
      if(h.manualStorage)p[k]+=q[k];
      else deliverStock({hero:p,home:h},k,q[k]);
    }
  }else{
    for(const row of q.rows)removeSale(p,h,row);
    h.elevatorCoins=coinBalance(h)+q.gold;p.gear+=q.gear;p.gem+=q.gem;
  }
  h.marketStamp=(h.marketStamp??0)+1;
  if(!write({...s,hero:p,home:h}))return false;
  Object.assign(s.hero,p);s.home=h;
  return true;
}
export function petGearMode(p,id){
  const pet=petOf(p,1),b=p.partners,o=raidItems[id]||gearItems[id];
  if(!pet || !o || b.off.includes('equipment'))return -1;
  const tier=o.tier??0,dupe=p.owned[id] || p.raidGear?.owned.includes(id);
  if(pet.i && b.mode[1]){
    const keys=b.filters[1],white=b.mode[1]===1;
    const pass=k=>keys.includes(k)===white;
    if((!white || keys.some(k=>k.startsWith('tier'))) && !pass('tier'+tier) ||
      (!white || keys.some(k=>!k.startsWith('tier'))) && !pass(o.set??'plain') || !keys.length && white)return -1;
  }
  if(!dupe)return 0;
  const action=b.actions[tier];
  return !b.off.includes('fresh') || !action || lockedItem(p,id) || gearUnlock[action]>pet.i?-1:action;
}
export function collectEquipment(p,h,id,mode){
  const o=raidItems[id],tier=o?.tier??0;
  if(mode>0 && lockedItem(p,id) && mode!==2)return '';
  if(mode===0)return o?receiveRaidItem(p,o):receiveGear(p,id);
  if(mode===1 && Number.isSafeInteger(coinBalance(h)+gearGold[tier])){
    h.elevatorCoins=coinBalance(h)+gearGold[tier];return '出售 +'+gearGold[tier]+' 幣';
  }
  if(mode===2 && roomFor(h,id)){
    const box=h.locker??={};box[id]=(box[id]??0)+1;return '已送倉';
  }
  if(mode===3 && Number.isSafeInteger(p.gear+gearParts[tier]) && Number.isSafeInteger(p.gem+gearGems[tier])){
    p.gear+=gearParts[tier];p.gem+=gearGems[tier];return '拆解 +'+gearParts[tier]+' 零件、'+gearGems[tier]+' 晶石';
  }
  return '';
}
