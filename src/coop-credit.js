import { GOODS } from './data.js';
import { gearItems } from './equipment.js';
import { receiveGear } from './gear-loot.js';
import { raidItems } from './raid-gear.js';
import { receiveRaidItem } from './equipment.js';
import { MATERIALS, applyExperience } from './workshop.js';
import { ingredients } from './pantry.js';
import { isSupplyCase } from './supplies.js';
import { validNeeds } from './survival.js';
import { validMailSave } from './save.js';
import { coopDeath } from './game.js';

// 只發放遊戲已定義的品項。客端不接受房主傳來的完整存檔或角色覆蓋。
export function creditCoop(s,key,n){
  const p=s.hero,h=s.home;
  if(!Number.isSafeInteger(n) || n<=0)return false;
  if(key==='xp'){p.xp+=n;applyExperience(p);}
  else if(key==='kills')p.kills+=n;
  else if(key==='coins')h.elevatorCoins=(h.elevatorCoins??0)+n;
  else if(Object.hasOwn(MATERIALS,key))p[key]+=n;
  else if(Object.hasOwn(ingredients,key)){const bag=p.finds??={};bag[key]=(bag[key]??0)+n;}
  else if(key.startsWith('prop:') && n<=256){
    const type=key.slice(5);
    if(!Object.hasOwn(GOODS,type) || isSupplyCase({type}))return false;
    for(let i=0;i<n;i++)h.packed.push({type,id:'team-'+p.id+'-'+(++h.serial),x:310,packed:true});
  }else if(key.startsWith('gear:') && n<=512){
    const id=key.slice(5);
    if(Object.hasOwn(raidItems,id))for(let i=0;i<n;i++)receiveRaidItem(p,raidItems[id]);
    else if(Object.hasOwn(gearItems,id))p.gear+=n-Number(!!receiveGear(p,id));
    else return false;
  }else return false;
  return true;
}
export function receiveCoop(s,ticket,r,write){
  if(!r || s.dead || r.ticket!==ticket || r.avatar!==s.hero.id || !Number.isSafeInteger(r.seq))return false;
  const last=s.coopMark?.ticket===ticket?s.coopMark:null;
  if(last && last.seq>=r.seq)return true;
  const next=structuredClone(s),p=next.hero;
  try{
    for(const [key,count] of Object.entries(r.goods)){
      const n=count-(last?.goods[key]??0);
      if(!Number.isSafeInteger(count) || count<0 || n>1000000000 || n && !creditCoop(next,key,n))return false;
    }
    for(const k of ['food','kits']){
      const paid=(r.spent?.[k]??0)-(last?.spent?.[k]??0);
      if(!Number.isSafeInteger(paid) || paid<0 || paid>p[k])return false;
      p[k]-=paid;
      if(p.keep[k])p.keep[k]=Math.min(p.keep[k],p[k]);
    }
    if(Number.isFinite(r.hp))p.hp=Math.max(1,Math.min(p.max,r.hp));
    if(r.needs && validNeeds({needs:r.needs},next.home))p.needs={...r.needs};
    next.coopMark={ticket,seq:r.seq,goods:{...r.goods},spent:{...r.spent}};
    if(r.death)coopDeath(next,r.death==='collapse'?'未能在世界崩塌前回到好友電梯':'共闖倒地後未獲救援');
    if(!validMailSave({version:25,state:next}) || !write(next))return false;
    Object.assign(s,next);return true;
  }catch{return false;}
}
