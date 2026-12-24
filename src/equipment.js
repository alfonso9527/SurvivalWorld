import { questHas, questMark } from './quest-record.js';

// 工坊的材料、欄位與能力共用此表。原有三件保留原配方與效果，新增項目為試玩值。
export const gearSlots={weapon:'武器',body:'防具',feet:'鞋靴',hands:'手套',charm:'護符',ring:'戒指'};
export const gearItems={
  blade:{name:'鋼鋒短劍',slot:'weapon',bonus:{hit:1},cost:{gear:3,wood:1}},
  hammer:{name:'破障重錘',slot:'weapon',bonus:{smash:2},cost:{gear:2,wood:2}},
  coat:{name:'護甲',slot:'body',bonus:{guard:5},cost:{gear:3,wood:1}},
  vest:{name:'遠行背心',slot:'body',bonus:{guard:2,haul:18},cost:{wood:2,herb:2}},
  boots:{name:'風行靴',slot:'feet',bonus:{speed:32},cost:{gear:2,herb:1}},
  greaves:{name:'短筒工靴',slot:'feet',bonus:{guard:1,haul:28},cost:{gear:2,wood:2}},
  grip:{name:'防滑手套',slot:'hands',bonus:{haul:12},cost:{wood:1,herb:1}},
  magnet:{name:'磁吸手套',slot:'hands',bonus:{reach:14},cost:{gear:1,gem:1}},
  focus:{name:'共鳴石',slot:'charm',bonus:{pulse:2},cost:{gear:1,gem:1}},
  lens:{name:'貓眼吊墜',slot:'charm',bonus:{reach:18},cost:{wood:1,gem:2}},
  sunring:{name:'暖陽戒',slot:'ring',bonus:{food:6},cost:{gear:1,herb:2}},
  ruby:{name:'赤晶戒',slot:'ring',bonus:{drain:1},cost:{gear:1,gem:2}},
};
export const gearLabels={hit:'普攻',smash:'拆障傷害',guard:'怪物減傷',speed:'移速',haul:'搬運移速',
  reach:'拾取範圍',pulse:'共鳴傷害',food:'罐頭回復',drain:'擊倒回復'};
const gearKeys=Object.keys(gearItems);
export const gearFlags=()=>Object.fromEntries(gearKeys.map(id=>[id,false]));
export const slotItems=slot=>gearKeys.filter(id=>gearItems[id].slot===slot);
export const equippedItem=(p,slot)=>slotItems(slot).find(id=>p.wear[id]);
export const gearText=id=>Object.entries(gearItems[id].bonus).map(([k,n])=>gearLabels[k]+' +'+n).join('、');
const gearSources=Object.fromEntries(Object.keys(gearLabels).map(k=>[k,gearKeys.filter(id=>gearItems[id].bonus[k])]));
export function gearBonus(p,key) {
  let total=0;
  for(const id of gearSources[key]) if(p.wear[id] && p.owned[id]) total+=gearItems[id].bonus[key];
  return total;
}
export function toggleGear(p,id) {
  if(!Object.hasOwn(gearItems,id) || !p.owned[id]) return false;
  const on=!p.wear[id];
  for(const other of slotItems(gearItems[id].slot)) p.wear[other]=on && other===id;
  if(on && id==='blade' && p.commission===9 && questHas(p,'kill')) questMark(p,'wear');
  return true;
}
export function validGear(p) {
  if(!p.owned || !p.wear || Object.keys(p.owned).length!==gearKeys.length || Object.keys(p.wear).length!==gearKeys.length) return false;
  return gearKeys.every(k=>typeof p.owned[k]==='boolean' && typeof p.wear[k]==='boolean' && (!p.wear[k] || p.owned[k]))
    && Object.keys(gearSlots).every(slot=>slotItems(slot).filter(k=>p.wear[k]).length<=1);
}
