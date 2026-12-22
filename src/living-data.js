import { furnishings } from './furnishings.js';
import { atHaven } from './haven-data.js';
// 探索物資、設施與每層產量暫供試玩，箱類在固定物資外另判定珍稀獎勵。
export const housewares={
  stove:{name:'壁爐',w:48,h:36,page:'kitchen'},
  bed:{name:'床鋪',w:60,h:30},
  barrel:{name:'集雨儲水桶',w:36,h:44}
};
export const restGain=30, rainYield=2;
export const searchableChests=new Set(['box','safe','suitcase','trunk']);
export const searchKinds={
  ...furnishings,
  bin:{name:'垃圾桶',loot:{wood:1,raw:1}},
  till:{name:'收銀機',loot:{coins:2}},
  locker:{name:'置物櫃',loot:{egg:1,water:1}},
  box:{name:'木箱',loot:{carrot:1,wood:1,burger:1}},
  shelf:{name:'貨架',loot:{flour:1,food:1,noodles:1}},
  fridge:{name:'冰箱',loot:{meat:1,milk:1,cola:1,sandwich:1}}
};
export const regionalFinds={
  outbreak:'chicken',fallout:'raw',frost:'meat',flood:'fish',dunes:'water'
};
export const fixtureTypes=['bin','till','locker'];
// 固定布點不取用樓層亂數，舊樓層也能看見新增的互動物件。
export function searchSpots(f) {
  if(atHaven(f) || f.tutorial || f.arena) return [];
  if(f.room<0) return [{type:'bin',x:284},{type:'till',x:647},{type:'locker',x:820}];
  const x=f.rooms[f.room].center;
  return [{type:'locker',x:x+146},{type:'bin',x:x-264},{type:'till',x:x+351}];
}
