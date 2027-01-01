import { ART } from './careers.js';
import { routeAction } from './routes.js';
import { canOpenChest, commitChest } from './inventory.js';
import { equippedItem, gearItems, toggleGear } from './equipment.js';
import { raidItems } from './raid-gear.js';
import { carriedCounts } from './locker.js';
import { warehouseCounts } from './warehouse.js';
import { provisions } from './provision-data.js';
import { provisionAction, provisionReason } from './kitchen.js';
import { inProfession } from './progression.js';
import { releaseBuffer } from './handling.js';

export const fieldGear=id=>Object.hasOwn(gearItems,id)?gearItems[id]:Object.hasOwn(raidItems,id)?raidItems[id]:null;
export function kitPosition(width,height,w,h,xy){
  const clamp=q=>Math.min(1,Math.max(0,q));
  return [Math.round(clamp(xy[0])*Math.max(0,width-w)),Math.round(clamp(xy[1])*Math.max(0,height-h))];
}
// 先在副本驗證並寫入，成功才對運行中的角色套用同一個確定性操作。
// 保留戰鬥中的英雄、鎖敵與各職業 WeakMap 的身分。
export function fieldChange(s,command,write){
  if(!s||s.dead||s.travel||s.duel||!inProfession(s.hero))return '';
  const p=s.hero,{op,id,slot,out=false,index=0,all=false}=command;
  if(op==='transfer'){
    if(!canOpenChest(s)||!Number.isSafeInteger(index)||index<0)return '';
    const counts=out?warehouseCounts(s.home):carriedCounts(p);
    if(!counts.has(id))return '';
    return commitChest(s,(out?'out-':'in-')+id+(index?':'+index:'')+(all?'-all':''),write);
  }
  if(op==='meal'){
    if(!Object.hasOwn(provisions,id)||!p[id])return '';
    const cmd='use-'+id;
    return provisionReason(s,cmd)?'':provisionAction(s,cmd,write);
  }
  let apply;
  if(op==='wear'||op==='off'){
    const item=fieldGear(id);
    if(!item||((equippedItem(p,item.slot)===id)!==(op==='off')))return '';
    apply=t=>toggleGear(t.hero,id)?(op==='off'?'已卸下':'已穿戴')+item.name:'';
  }else if((op==='assign'||op==='clear') && Number.isInteger(slot) && slot>=0 && slot<6){
    if(op==='assign'&&!Object.hasOwn(ART,id))return '';
    const cmd=op==='assign'?'equip-'+slot+'-'+id:'clearArt-'+slot;
    apply=t=>routeAction(t,cmd);
  }else return '';
  const preview={...s,hero:structuredClone(p)};
  const result=apply(preview);
  if(!result||!write(preview))return '';
  releaseBuffer(p);
  return apply(s);
}
