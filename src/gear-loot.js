import { petOf } from './partner-data.js';
import { gearItems, equippedItem, toggleGear } from './equipment.js';

// 裝備採單獨的試玩掉率，不修改原有幸運晶石、零件、罐頭及電梯幣的結算。
export const gearRates={normal:.08,big:.18,king:.5};
export const forgePrices={blade:12,hammer:10,coat:14,vest:12,boots:14,greaves:12,grip:6,magnet:15,focus:15,lens:18,sunring:10,ruby:18};
export const isGearDrop=id=>Object.hasOwn(gearItems,id);
export function rollGear(p,m,random) {
  if(m.practice) return null;
  const rate=(m.kind==='king'?gearRates.king:m.big?gearRates.big:gearRates.normal)*(1+(petOf(p,1)?.rate??0));
  const roll=random();
  if(roll>=rate) return null;
  const all=Object.keys(gearItems),missing=all.filter(id=>!p.owned[id]);
  const pool=missing.length?missing:all;
  return pool[Math.floor(roll/rate*pool.length)]??null;
}
export function receiveGear(p,id) {
  if(!isGearDrop(id) || p.owned[id]) return '';
  const item=gearItems[id];
  p.owned[id]=true;
  if(equippedItem(p,item.slot)) return item.name+'已取得 · 可在裝備頁替換';
  toggleGear(p,id);
  return item.name+'已穿戴';
}
