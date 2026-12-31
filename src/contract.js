import { lockedItem } from './partner-data.js';
import { heroAttackPower } from './attack-power.js';
import { availableSP, skillRequirement } from './skill-points.js';
import { raidTempo, raidCooldown } from './raid-gear.js';
import { SUMMONER, summonLevel } from './summon-data.js';
import { spiritList, contractTree, learned, soulCapacity, soulBurstPerSoul, spiritAttackScale, spiritBaseAttack } from './contract-data.js';
import { attributeValue } from './attributes.js';
import { gearItems } from './equipment.js';
import { rankLife } from './talents.js';

export const activeUnits=p=>p.pack.units.filter(u=>u.out && u.hp>0);
export const hasUnit=(p,id)=>!!p.pack?.units[id]?.out;
export const spiritHealth=tier=>tier===0?16:32+4*tier;
export const maxMana=p=>p.raidForm?.mana??100+attributeValue(p,'int')*4+p.pack.tier**2*28+learned(p,'spring')*60;
export const maxSpirit=(p,u)=>baseSpiritStats(p,u).max;
export const bonusOf=(p,id)=>hasUnit(p,id)?learned(p,'symbiosis'):0;
const attackField=id=>[2,4,6,7,9,10].includes(id)?'magic':'physical';
export const spiritAttack=(id,stat)=>stat[attackField(id)];
export function spiritStats(p,u) {
  const stat=baseSpiritStats(p,u);
  if(p.pack.possession && u.out && u.hp>0) stat[attackField(u.id)]=heroAttackPower(p);
  return stat;
}
// 計入所有正在作戰的個體。化身有自己的攻擊，附生期間採用同步後的主攻。
export function fieldSpirits(p) {
  const members=activeUnits(p),{avatar}=p.pack;
  if(avatar?.out && avatar.hp>0) members.push(avatar);
  return members;
}
export function soulBurstStats(p) {
  const members=fieldSpirits(p),{souls}=p.pack;
  const attack=members.reduce((sum,u)=>sum+spiritAttack(u.id,spiritStats(p,u)),0);
  return {members,attack,souls,power:attack*(souls*soulBurstPerSoul)};
}
// 附生取值和存檔驗證只查原生屬性，避免同步後的攻擊回灌到主人身上。
export function baseSpiritStats(p,u) {
  const d=spiritList[u.id],a=p.pack,t=d.tier;
  const inherit=(1+learned(p,'master')*.1+learned(p,'master2')*.25+learned(p,'eternal')*.1);
  const value=(k,ch)=>Math.sqrt(attributeValue(p,k))*inherit*(d.inherit==='全'||d.inherit[0]===ch?1:d.inherit[1]===ch?.75:.4);
  const str=value('str','力'),agi=value('agi','敏'),vit=value('vit','體'),int=value('int','智'),spr=value('spr','精');
  const growth=Math.sqrt(p.rank)-1,base=1+.05*learned(p,'master')+.015*learned(p,'lord')*(a.tier+1);
  const food=u.id===8?a.food:{};
  const atk=spiritBaseAttack(t)+growth*.13+(food.power||0)*.3;
  const crit=learned(p,'master2')?Math.sqrt(attributeValue(p,'luk'))*.005:0;
  return {
    max:Math.floor((spiritHealth(t)+growth+vit*.6+learned(p,'well')*8+(food.life||0)*3)*base),
    // 屬性、成長和餵食都先算入原生攻擊，附生同步後不再乘倍率。
    physical:(atk+str*.16)*base*spiritAttackScale,
    magic:(atk+int*.16+(food.magic||0)*.4)*base*spiritAttackScale,
    armor:vit*.02+(food.guard||0)*.03,resist:spr*.025,
    speed:230+agi*2,rate:(1+agi*.012)*raidTempo(p),critical:Math.min(.5,crit+agi*.003),
    multiplier:1.5+str*.006,recovery:(1+spr*.009)/raidCooldown(p)
  };
}
export function spLeft(p) {
  return availableSP(p.rank,p.pack.sp,contractTree);
}
export function learnReason(p,k) {
  return p.pack?skillRequirement(p.rank,p.pack.tier,p.pack.sp,contractTree,k):'尚未開放';
}
export function learnContract(p,k) {
  const why=learnReason(p,k);
  if(why) return why;
  p.pack.sp[k]=learned(p,k)+1;
  if(k==='well') rankLife(p);
  if(k==='symbiosis') refreshPack(p);
  return '已學習「'+contractTree[k].name+'」';
}
export function newSpirit(p,id) {
  const u={id,out:false,hp:0,attack:0,skill:0,second:0,third:0,flash:0,dx:0,aim:0,
    shield:0,guard:0,awake:0,fed:0,revived:0,form:0,passive:0,egg:0,lives:0,stack:0,cast:0};
  u.hp=maxSpirit(p,u);
  return u;
}
export function syncPack(p) {
  if(p.career.job!==SUMMONER) return;
  const tier=p.raidForm?9:summonLevel(p.rank).tier;
  const a=p.pack??={tier,active:false,units:[],sp:{},mp:0,souls:0,food:{life:0,power:0,guard:0,magic:0,regen:0,bonus:0},
    order:[],focus:0,rally:0,element:-1,cycle:0,phase:0,riding:false,double:false,
    buff:{},infuse:false,barrier:false,avatar:null,shield:0,feast:0,devour:0,clock:0};
  if(!a.units.length) a.mp=maxMana(p);
  if(a.tier!==tier) {const prev=maxMana(p);a.tier=tier;a.mp+=maxMana(p)-prev;}
  while(a.units.length<tier+2) {
    const id=a.units.length;
    a.units.push(newSpirit(p,id));
    a.order.unshift(id);
  }
}
export function regroupPack(p) {
  if(!p.pack) return;
  for(const u of [...p.pack.units,p.pack.avatar]) if(u) u.dx=u.aim=u.flash=0;
  p.pack.focus=0;
}
export function refreshPack(p) {
  const a=p.pack;
  a.active=a.units.some(u=>u.out);
  if(!a.units[a.saddle??4]?.out) a.riding=false;
  if(!a.active) a.focus=0;
  // 切換土螻只調整上限，避免重複收放回滿生命。
  if(learned(p,'symbiosis')) rankLife(p,false);
}
// 扣血致死與主動獻祭共用陣亡結算。臨時化身消散，不複製本體的涅槃或回魂。
export function fallSpirits(p,members) {
  const a=p.pack;
  for(const u of members) {
    u.out=false;u.hp=u.shield=u.flash=0;
    if(u===a.avatar) {
      a.avatar=null;delete a.buff.avatar;
      continue;
    }
    if(u.id===9 && u.lives<5) u.egg=7;
    a.souls=Math.min(soulCapacity,a.souls+learned(p,'recycle'));
  }
  refreshPack(p);
}
export function dismissSpirit(p,u) {
  u.out=false;u.dx=u.aim=u.flash=0;
  refreshPack(p);
}
export function withdrawPack(p) {
  if(!p.pack) return;
  for(const u of p.pack.units) u.out=false;
  p.pack.avatar=null;
  regroupPack(p);refreshPack(p);
}
export const manaGain=p=>(2+p.pack.tier+Math.sqrt(attributeValue(p,'spr'))*.65+learned(p,'spring')*2+bonusOf(p,6))*
  (p.pack.buff.poison?.55:1)*(p.pack.buff.overload?3:1)+(p.pack.buff.sanctum?15:0);
export function unitDrain(p,u) {
  return p.pack.possession || p.pack.buff.free?0:spiritList[u.id].drain*Math.max(.2,1-.07*learned(p,'saveMP')-.09*learned(p,'eternal')-
    Math.min(.28,Math.sqrt(attributeValue(p,'spr'))*.006));
}
export const manaDrain=p=>activeUnits(p).reduce((v,u)=>v+unitDrain(p,u),0)+(p.pack.infuse?3:0)+(p.pack.barrier?5:0);
export function entryCost(p,u) {
  const discount=1-.07*learned(p,'saveMP');
  if(!u.hp) return Math.ceil(spiritList[u.id].mp*5*discount*(1-.12*learned(p,'eternal')));
  return p.pack.buff.free?0:Math.ceil(spiritList[u.id].mp*discount);
}
export function deploy(p,u) {
  if(!u.hp) {
    u.hp=maxSpirit(p,u);
    u.revived=learned(p,'rebirth')*4;
  }
  u.out=true;p.pack.active=true;
  if(u.id===8) refreshPack(p);
}
export function summonAction(p,op,id) {
  const a=p.pack;
  if(!a || p.career.stage!=='play') return '尚未就職';
  const u=a.units[id];
  if(op==='saddle'){
    if(!Number.isInteger(id) || !u || p.carry || !u.out || !u.hp)return '請先放下家具並召喚夥伴';
    const leaving=a.riding && id===(a.saddle??4);
    a.saddle=id;a.riding=!leaving;
    if(a.riding)u.dx=0;
    return (leaving?'離開':'騎乘')+spiritList[id].name;
  }
  if(op==='allOff') {withdrawPack(p);return '已全體收回';}
  if(op==='priority' && u) {
    a.order=[id,...a.order.filter(i=>i!==id)];return '魔力耗盡時優先收回'+spiritList[id].name;
  }
  if(op==='off' && u?.out) {dismissSpirit(p,u);return '已收回'+spiritList[id].name;}
  if(p.carry) return '請先放下家具';
  const all=op==='allOn';
  if(!all && (!u || u.out || u.egg || a.buff['legacy'+id] || op!==(u.hp?'on':'revive'))) return '目前無法執行';
  const list=all?a.units.filter(v=>!v.out && v.hp>0):[u];
  if(!list.length) return '沒有待命成員';
  const cost=list.reduce((sum,v)=>sum+entryCost(p,v),0);
  if(a.mp<cost) return '魔力不足，需要 '+cost+' MP';
  a.mp-=cost;
  for(const v of list) deploy(p,v);
  return (op==='revive'?'復甦並召喚':'召喚')+(all?list.length+' 隻':spiritList[id].name)+'　−'+cost+' MP';
}
export function sustain(p,dt,emit) {
  const a=p.pack;
  a.mp=Math.min(maxMana(p),a.mp+(manaGain(p)-manaDrain(p))*dt);
  if(a.mp>0) return;
  a.mp=0;
  if(manaGain(p)>=manaDrain(p)) return;
  a.infuse=a.barrier=false;
  const names=[];
  for(const id of a.order) {
    if(manaGain(p)>=manaDrain(p)) break;
    if(a.units[id].out) {dismissSpirit(p,a.units[id]);names.push(spiritList[id].name);}
  }
  emit('note','魔力耗盡'+(names.length?'，收回'+names.join('、'):'，關閉持續技能'));
}
export const offerings={food:['罐頭','regen'],wood:['木材','life'],gear:['零件','guard'],gem:['晶石','magic']};
export function feedSpirit(p,k) {
  if(!hasUnit(p,8)) return '請先召喚土螻';
  const item=Object.hasOwn(gearItems,k)&&gearItems[k];
  let stat;
  if(item) {
    if(lockedItem(p,k))return '裝備已鎖定';
    if(!p.owned[k] || p.wear[k]) return '只能餵食未穿戴的裝備';
    stat=item.slot==='weapon'?'power':['ring','charm'].includes(item.slot)?'bonus':'guard';
    p.owned[k]=false;
  } else {
    if(!Object.hasOwn(offerings,k) || p[k]<1) return '隨身材料不足';
    p[k]--;if(p.keep[k]) p.keep[k]--;
    stat=offerings[k][1];
  }
  p.pack.food[stat]+=item?4:1;
  return '土螻已吞噬，永久成長已保存';
}
