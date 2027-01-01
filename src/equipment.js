import { sigilBonus } from './sigil.js';
import { raidStats, raidItems, slotTitles, validRaidGear } from './raid-gear.js';
import { rankLife } from './talents.js';
import { questHas, questMark } from './quest-record.js';

// 工坊的材料、欄位與能力共用此表。原有三件保留原配方與效果，新增項目為試玩值。
export const gearSlots=slotTitles;
export const gearItems={
  blade:{name:'鋼鋒短劍',tier:0,slot:'weapon',bonus:{hit:1},cost:{gear:3,wood:1}},
  hammer:{name:'破障重錘',tier:0,slot:'weapon',bonus:{smash:2},cost:{gear:2,wood:2}},
  coat:{name:'護甲',tier:0,slot:'body',bonus:{guard:5},cost:{gear:3,wood:1}},
  vest:{name:'遠行背心',tier:0,slot:'body',bonus:{guard:2,haul:18},cost:{wood:2,herb:2}},
  boots:{name:'風行靴',tier:0,slot:'feet',bonus:{speed:32},cost:{gear:2,herb:1}},
  greaves:{name:'短筒工靴',tier:0,slot:'feet',bonus:{guard:1,haul:28},cost:{gear:2,wood:2}},
  grip:{name:'防滑手套',tier:0,slot:'hands',bonus:{haul:12},cost:{wood:1,herb:1}},
  magnet:{name:'磁吸手套',tier:0,slot:'hands',bonus:{reach:14},cost:{gear:1,gem:1}},
  focus:{name:'共鳴石',tier:0,slot:'charm',bonus:{pulse:2},cost:{gear:1,gem:1}},
  lens:{name:'貓眼吊墜',tier:0,slot:'charm',bonus:{reach:18},cost:{wood:1,gem:2}},
  sunring:{name:'暖陽戒',tier:0,slot:'ring',bonus:{food:6},cost:{gear:1,herb:2}},
  ruby:{name:'赤晶戒',tier:0,slot:'ring',bonus:{drain:1},cost:{gear:1,gem:2}},
};
export const gearLabels={hit:'普攻',smash:'拆障傷害',guard:'怪物減傷',speed:'移速',haul:'搬運移速',
  reach:'拾取範圍',pulse:'共鳴傷害',food:'罐頭回復',drain:'擊倒回復'};
const gearKeys=Object.keys(gearItems);
export const gearFlags=()=>Object.fromEntries(gearKeys.map(id=>[id,false]));
export const slotItems=slot=>gearKeys.filter(id=>gearItems[id].slot===slot);
export const equippedItem=(p,slot)=>p.raidGear?.wear[slot]??slotItems(slot).find(id=>p.wear[id]);
export const gearName=id=>(gearItems[id]??raidItems[id]).name;
export const gearText=id=>Object.entries(gearItems[id].bonus).map(([k,n])=>gearLabels[k]+' +'+n).join('、');
const gearSources=Object.fromEntries(Object.keys(gearLabels).map(k=>[k,gearKeys.filter(id=>gearItems[id].bonus[k])]));
export function gearBonus(p,key) {
  let total=key==='hit' && p.raidGear?.wear.weapon?1:0;
  for(const id of gearSources[key]) if(p.wear[id] && p.owned[id]) total+=gearItems[id].bonus[key];
  return total+sigilBonus(p,key);
}
export function toggleGear(p,id) {
  const raid=Object.hasOwn(raidItems,id);
  if(raid ? !p.raidGear?.owned.includes(id) : !Object.hasOwn(gearItems,id) || !p.owned[id]) return false;
  const {slot}=raid?raidItems[id]:gearItems[id];
  const on=equippedItem(p,slot)!==id;
  for(const other of slotItems(slot)) p.wear[other]=on && other===id;
  if(raid || p.raidGear?.wear[slot]) {
    const wear={...p.raidGear.wear};
    if(raid && on) wear[slot]=id;
    else delete wear[slot];
    p.raidGear.wear=wear;
    rankLife(p,false);
  }
  if(on && id==='blade' && p.commission===9 && questHas(p,'kill')) questMark(p,'wear');
  return true;
}
export function receiveRaidItem(p,item) {
  const g=p.raidGear??={owned:[],wear:{}};
  if(g.owned.includes(item.id)) {
    p.gear++;
    return '重複裝備，回收為 1 零件';
  }
  g.owned.push(item.id);
  if(equippedItem(p,item.slot)) return '已收進裝備頁，保留現有穿搭';
  toggleGear(p,item.id);
  return '已穿上空欄';
}
export function validGear(p) {
  if(!p.owned || !p.wear || Object.keys(p.owned).length!==gearKeys.length || Object.keys(p.wear).length!==gearKeys.length) return false;
  return validRaidGear(p) && gearKeys.every(k=>typeof p.owned[k]==='boolean' && typeof p.wear[k]==='boolean' && (!p.wear[k] || p.owned[k]))
    && Object.keys(gearSlots).every(slot=>slotItems(slot).filter(k=>p.wear[k]).length+Number(!!p.raidGear?.wear[slot])<=1);
}

// 先在獨立穿戴欄推算，副本套裝失去的加成也一併計入。
export function gearContrast(p,id){
  const gear=gearItems[id]??raidItems[id];
  if(!gear)return '';
  const old=equippedItem(p,gear.slot);
  if(old===id)return '目前穿戴';
  const test={...p,commission:0,blood:p.blood&&{...p.blood},owned:{...p.owned},wear:{...p.wear},raidGear:{owned:[...(p.raidGear?.owned??[])],wear:{...p.raidGear?.wear}}};
  if(gearItems[id])test.owned[id]=true;
  else if(!test.raidGear.owned.includes(id))test.raidGear.owned.push(id);
  if(!toggleGear(test,id))return '';
  const diff=[];
  const show=(label,n,unit='')=>{if(n)diff.push(label+' '+(n>0?'+':'')+n+unit);};
  for(const [key,label] of Object.entries(gearLabels))show(label,gearBonus(test,key)-gearBonus(p,key));
  for(const [key,label] of Object.entries({power:'傷害',life:'生命',cool:'冷卻縮減',speed:'攻速'}))
    show(label,raidStats(test)[key]-raidStats(p)[key],key==='life'?'':'%');
  return '對比 '+(old?gearName(old):'空欄')+'　'+(diff.join(' · ')||'屬性相同');
}
