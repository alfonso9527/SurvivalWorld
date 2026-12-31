import { inCabin } from './survival.js';
import { exploring } from './progression.js';
import { roomFor, rackSize } from './warehouse.js';
import { moveStack } from './locker.js';
import { RESOURCES, transferAmount, craft, pack } from './workshop.js';

export function canOpenChest(s) {
  return !s.dead && !s.travel && !s.hero.duel && !s.hero.guild && exploring(s.hero) && inCabin(s);
}

export function chestSpace(s,k) {
  return roomFor(s.home,k);
}

// 點選、拖曳和整批收納都沿用既有的先到期先移動與同類堆疊規則。
export function chestAction(s,cmd) {
  if(!canOpenChest(s)) return '';
  const p=s.hero,h=s.home;
  if(cmd==='pack')return pack(s)?'家具已入倉':'';
  if(cmd==='bag-expand')return craft(s,'store')?'倉庫 +'+rackSize+' 格':'';
  if(cmd==='bag-auto') {
    h.manualStorage=!h.manualStorage;
    if(h.manualStorage) return '已切換為手動存放，散裝物資留在背包';
    // 開啟時保留身上的口糧，下一次離艙返回才自動存入。
    for(const k of RESOURCES) if(p[k]) p.keep[k]=p[k];
    return '下次回艙自動存入，這次仍留在背包';
  }
  if(cmd==='bag-store') {
    let moved=0;
    for(const k of RESOURCES) if(transferAmount(s,k,false,Number.MAX_SAFE_INTEGER)) moved++;
    return moved?'已存入 '+moved+' 種物資'+(RESOURCES.some(k=>p[k])?'，空間不足的部分留在背包':''):'';
  }
  const match=/^(in|out)-([a-zA-Z][a-zA-Z0-9]*)(?::([1-9]\d*))?(?:-(all|half))?$/.exec(cmd);
  if(!match)return '';
  const [,dir,k,index,size]=match;
  return moveStack(s,k,dir==='out',size,Number(index??0));
}

// 存檔成功後才更新畫面使用中的物件。保鮮批次由 moveBatch 複製後更新。
export function commitChest(s,cmd,write) {
  if(!canOpenChest(s))return '';
  const next=structuredClone(s);
  const message=chestAction(next,cmd);
  if(!message || !write(next)) return '';
  Object.assign(s.hero,next.hero);
  Object.assign(s.floor,next.floor);
  s.home=next.home;
  return message;
}
