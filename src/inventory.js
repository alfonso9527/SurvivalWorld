import { inCabin } from './survival.js';
import { exploring } from './progression.js';
import { MATERIALS, RESOURCES, capacity, stored, transferAmount, usesMaterialSpace } from './workshop.js';

export function canOpenChest(s) {
  return !s.dead && !s.travel && !s.hero.duel && exploring(s.hero) && inCabin(s);
}

export function chestSpace(s,k) {
  const free=usesMaterialSpace(k)?Math.max(0,capacity(s.home)-stored(s.home)):Infinity;
  return Math.min(free,Number.MAX_SAFE_INTEGER-s.home[k]);
}

// 點選、拖曳和整批收納都沿用既有的先到期先移動與材料容量規則。
export function chestAction(s,cmd) {
  if(!canOpenChest(s)) return '';
  const p=s.hero,h=s.home;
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
  const match=/^(in|out)-([a-z]+)(?:-(all|half))?$/.exec(cmd);
  if(!match || !RESOURCES.includes(match[2])) return '';
  const [,dir,k,size]=match,out=dir==='out',qty=(out?h:p)[k];
  const amount=size==='all'?qty:size==='half'?Math.ceil(qty/2):1;
  const n=transferAmount(s,k,out,amount);
  return n?(out?'已取出':'已存入')+MATERIALS[k]+' × '+n+(amount>n?'，其餘留在原處':''):'';
}

// 存檔成功後才更新畫面使用中的物件。保鮮批次由 moveBatch 複製後更新。
export function commitChest(s,cmd,write) {
  const next={...s,home:{...s.home},hero:{...s.hero,keep:{...s.hero.keep}}};
  const message=chestAction(next,cmd);
  if(!message || !write(next)) return '';
  Object.assign(s.hero,next.hero);
  s.home=next.home;
  return message;
}
