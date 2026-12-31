import { MATERIALS, RECIPES } from './workshop.js';
import { supplies, antidotePrice } from './shop-data.js';
import { provisions } from './provision-data.js';
import { ingredients, perishable, shelfLife } from './pantry.js';
import { gearItems, gearText } from './equipment.js';
import { forgePrices } from './gear-loot.js';
import { GOODS } from './data.js';
import { cargoKey, batchSize } from './warehouse.js';

// 白名單只收一般物品。新增的試玩單價獨立於製作成本、任務與掉落規則。
export const shopGroups={aid:'補給',meals:'飲食',kitchen:'食材',room:'家具',appliances:'設備',equipment:'裝備'};
const shelfPrices={
  room:{sofa:16,chair:8,bookcase:14,wardrobe:16,desk:12,plant:6,aquarium:18,guitar:14,cart:10,
    toolbox:12,suitcase:8,safe:18,rack:14,trunk:12,bed:18,shelf:12,box:6},
  appliances:{tv:22,radio:12,fan:12,computer:26,microwave:16,cooker:16,cooler:20,vending:28,washer:24,
    medicine:22,climate:26,battery:20,shower:24,stove:18,barrel:14,bench:18,generator:30,beacon:30,fridge:24}
};
function createStock() {
  const stock={};
  function add(id,group,name,price,tip,color,kind,extra={}) {
    stock[id]={page:'shop',group,name,price,tip,color,kind,...extra};
  }
  for(const [k,v] of Object.entries(supplies))
    add(k,'aid',k==='kits'?RECIPES.kits[0]:MATERIALS[k],v.price,v.tip,v.color,'resource',v);
  add('antidotes','aid','解毒劑',antidotePrice,'在急救頁解除感染或中毒。','#94ebd4','medicine');
  for(const [k,v] of Object.entries(provisions)){
    if(stock[k])continue;
    const tip=[['飽足',v.full],['水分',v.drink],['心情',v.mood]].filter(([,n])=>n).map(([label,n])=>label+' +'+n).join('　');
    add(k,'meals',v.name,v.cost?6:3,tip,'#ffce89','resource');
  }
  for(const [k,name] of Object.entries(ingredients))
    add(k,'kitchen',name,k==='raw'?1:3,k==='raw'?'可在壁爐煮沸。':'回艙存入倉庫後可料理。','#94dfbd','ingredient');
  for(const [group,prices] of Object.entries(shelfPrices))for(const [type,price] of Object.entries(prices))
    add(cargoKey(type),group,GOODS[type].name,price,'回艙先存入倉庫，再取出搬到空位放下。','#a6d9ff','furniture',{type});
  for(const [k,price] of Object.entries(forgePrices))add(k,'equipment',gearItems[k].name,price,gearText(k),'#e1b6ff','equipment');
  return stock;
}
export const marketCatalog=createStock();

export function shopHeld(p,id,item) {
  switch(item.kind) {
    case 'furniture':return (p.parcels?.[item.type]??0)+Number(p.carry?.type===item.type);
    case 'ingredient':return batchSize(p.cargo?.[id])+(p.finds?.[id]??0);
    case 'equipment':return Number(p.owned[id]);
    case 'medicine':return p.health.antidotes;
    default:return p[id];
  }
}

// 家具先按種類計數，存入倉庫時才產生每件家具的編號。未拆封不佔手也不觸發搬運任務。
export function deliverPurchase(p,id,item,n) {
  switch(item.kind) {
    case 'furniture':return {...p,parcels:{...p.parcels,[item.type]:(p.parcels?.[item.type]??0)+n}};
    case 'ingredient':{
      const batch=p.cargo?.[id]?.slice()??Array(perishable(id)?shelfLife:1).fill(0);
      batch[batch.length-1]+=n;
      return {...p,cargo:{...p.cargo,[id]:batch}};
    }
    case 'equipment':return {...p,owned:{...p.owned,[id]:true}};
    case 'medicine':return {...p,health:{...p.health,antidotes:p.health.antidotes+n}};
  }
}
