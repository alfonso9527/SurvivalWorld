import { RESOURCES } from './workshop.js';
import { BASE } from './data.js';
import { secureSamples } from './disaster.js';
import { endPossession } from './possession.js';
import { regroupPack } from './contract.js';
import { revivalSeconds } from './revival-data.js';

const revivalPending='復活卡已啟動';
export function validRevival(s) {
  const n=s.hero.reviveCards;
  if(n!==undefined && (!Number.isSafeInteger(n) || n<0))return false;
  if(s.reviveAt===undefined)return s.dead!==revivalPending;
  return s.dead===revivalPending && !s.travel && s.hero.hp===0 && n!==undefined &&
    Number.isSafeInteger(s.reviveAt) && s.reviveAt>0 && s.reviveAt<=8640000000000000;
}

// 與真正的永久死亡互斥。扣卡及截止時間會一起寫進同一份存檔。
export function startRevival(s,now) {
  const p=s.hero;
  if(s.dead || s.duel || p.duel || !Number.isSafeInteger(p.reviveCards) || p.reviveCards<1)return false;
  p.reviveCards--;
  delete p.guild;
  delete s.deathFloor;
  delete s.deathWorld;
  s.floor.room=-1;
  endPossession(p);
  Object.assign(p,{x:140,y:BASE,vx:0,vy:0,grounded:true,hp:0,swing:0,jumpBuffer:0});
  // 舊版自動入庫的角色也應保留這次獲救的隨身物資。
  if(!s.home.manualStorage)for(const k of RESOURCES)if(p[k])p.keep[k]=p[k];
  secureSamples(s);
  regroupPack(p);
  delete p.health.zombie;
  s.dead=revivalPending;
  s.reviveAt=now+revivalSeconds*1000;
  return true;
}

export function finishRevival(s,now=Date.now()) {
  if(s.dead!==revivalPending || !s.reviveAt || now<s.reviveAt)return false;
  const p=s.hero;
  // 只解除本次已發作的致命病症。其他未到期的病症仍須治療。
  for(const k of ['infection','poison'])if(p.health[k]!==null && p.health[k]<=s.reviveAt)p.health[k]=null;
  p.hp=p.max;
  p.hurt=2;
  s.dead=false;
  delete s.reviveAt;
  return true;
}
