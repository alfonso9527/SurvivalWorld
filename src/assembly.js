import { RECIPES, quote, craft } from './workshop.js';
import { canOpenChest } from './inventory.js';

// 木材、零件、晶石、藥草。配方只定義形狀，消耗與解鎖條件仍由原工坊報價。
export const assemblyParts={w:'wood',g:'gear',c:'gem',h:'herb'};
export const assemblyBook={
  設施:{bench:'ww/gg',generator:'gcg/.g.',battery:'gg/gc',
    beacon:'.c./g.g/.c.',climate:'ggg/w..',fridge:'gg/gw',shower:'wg/wg/w.',stove:'gg/ww'},
  家具補給:{box:'ww',shelf:'w/g/w',bed:'www/.g.',barrel:'wgw',kits:'hh'},
  裝備:{blade:'..g/.gg/w..',hammer:'gg/.w/.w',coat:'g.g/.g./.w.',vest:'wh/wh',
    boots:'h./gg',greaves:'g.g/w.w',grip:'wh',magnet:'gc',focus:'c/g',lens:'cwc',sunring:'hgh',ruby:'cgc'}
};
export const assemblyKeys=Object.values(assemblyBook).flatMap(group=>Object.keys(group));
const assemblyShapes=Object.assign({},...Object.values(assemblyBook));
const assemblyIndex=new Map(Object.entries(assemblyShapes).map(([key,shape])=>[shape,key]));

export function assemblyLayout(key){
  const grid=Array(9).fill('');
  if(!Object.hasOwn(assemblyShapes,key))return grid;
  const rows=assemblyShapes[key].split('/');
  const offset=(rows.length===1?3:0)+(rows[0].length===1?1:0);
  rows.forEach((line,y)=>[...line].forEach((id,x)=>{grid[offset+y*3+x]=assemblyParts[id]??'';}));
  return grid;
}

// 忽略外側空行與空列，保留內部空格。同樣的用料可以組出不同成品。
export function assemblyMatch(grid){
  if(!Array.isArray(grid) || grid.length!==9)return '';
  const lookup=Object.entries(assemblyParts);
  let left=3,right=-1,top=3,bottom=-1;
  const cells=[];
  for(let i=0;i<9;i++){
    if(grid[i]===''){cells.push('.');continue;}
    const mark=lookup.find(([,k])=>k===grid[i])?.[0];
    if(!mark)return '';
    cells.push(mark);
    const x=i%3,y=Math.floor(i/3);
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  const rows=[];
  for(let y=top;y<=bottom;y++)rows.push(cells.slice(y*3+left,y*3+right+1).join(''));
  const key=assemblyIndex.get(rows.join('/'));
  if(!key)return '';
  const cost=RECIPES[key][2];
  return Object.values(assemblyParts).every(k=>grid.filter(v=>v===k).length===(cost[k]??0))?key:'';
}

// 格子只保存本次排法。確認時重新辨識、核對來源及持有條件，寫入失敗不套用副本。
export function takeAssembly(s,grid,key,write){
  if(!key || assemblyMatch(grid)!==key || !canOpenChest(s) || quote(s,key).reason)return false;
  const next=structuredClone(s);
  if(!craft(next,key) || !write(next))return false;
  Object.assign(s,next);
  return true;
}
