import { clockBounds } from './raid-data.js';

// 副本裝備僅分階級。套裝是穿搭方向，跨階同套也可成組。以下加成均為暫定試玩值。
export const raidSets={
  clock:{name:'冷卻套',stat:'cool',label:'技能冷卻',steps:[8,17,28],color:'#80e4ff'},
  fang:{name:'攻擊套',stat:'power',label:'傷害',steps:[20,45,80],color:'#ffc375'},
  gale:{name:'攻速套',stat:'speed',label:'普攻速度',steps:[12,26,45],color:'#7defbd'},
  heart:{name:'血牛套',stat:'life',label:'生命上限',steps:[70,160,320],color:'#ff93ac'}
};
export const slotTitles={weapon:'武器',body:'防具',feet:'鞋靴',hands:'手套',charm:'護符',ring:'戒指'};
const raidParts={weapon:'長刃',body:'重甲',feet:'戰靴',hands:'手甲',charm:'墜飾',ring:'指環'};
export const raidPools=Array.from({length:10},(_,tier)=>Object.entries(raidSets).flatMap(([set,style])=>
  Object.entries(raidParts).map(([slot,title])=>({
    id:'r'+tier+set+slot,tier,set,slot,name:tier+'階 '+style.name+' · '+title,
    power:(slot==='weapon'?20:8)+2*tier,life:(slot==='body'?40:18)+6*tier
  }))));
export const raidItems=Object.fromEntries(raidPools.flat().map(o=>[o.id,o]));
const raidItemCount=Object.keys(raidItems).length;
export const raidItemText=o=>(o.slot==='weapon'?'普攻 +1、':'')+'傷害 +'+o.power+'%、生命 +'+o.life;
export const setValue=(style,v)=>style.stat==='life'?'+'+v:(style.stat==='cool'?'−':'+')+v+'%';
export function validRaidGear(p) {
  const r=p.raidDrop;
  if(r!==undefined && (!r || typeof r.id!=='string' || !Object.hasOwn(raidItems,r.id) ||
    r.extra!==undefined && (typeof r.extra!=='string' || raidItems[r.extra]?.tier!==raidItems[r.id].tier) ||
    !Number.isFinite(r.x) || r.x<clockBounds[0]+22 || r.x>clockBounds[1]-10 ||
    ![r.xp,r.ticks,r.hits,r.dodges].every(n=>Number.isSafeInteger(n) && n>=0) ||
    !r.ticks || !r.xp || r.hits+r.dodges>r.ticks)) return false;
  const g=p.raidGear;
  if(g===undefined) return true;
  return !!g && Array.isArray(g.owned) && g.owned.length<=raidItemCount &&
    new Set(g.owned).size===g.owned.length && g.owned.every(id=>typeof id==='string' && Object.hasOwn(raidItems,id)) &&
    !!g.wear && typeof g.wear==='object' && !Array.isArray(g.wear) &&
    Object.entries(g.wear).every(([slot,id])=>g.owned.includes(id) && raidItems[id].slot===slot);
}
// 穿脫時替換整份穿戴欄。只快取推導值，不將效果寫進角色屬性或存檔。
const wornStats=new WeakMap();
const emptyStats={power:0,life:0,cool:0,speed:0,counts:{}};
export function raidStats(p) {
  const wear=p.raidGear?.wear;
  if(!wear) return emptyStats;
  if(wornStats.has(wear)) return wornStats.get(wear);
  const stats={...emptyStats,counts:{}};
  for(const id of Object.values(wear)) {
    const item=raidItems[id];
    if(!item) continue;
    stats.power+=item.power;
    stats.life+=item.life;
    stats.counts[item.set]=(stats.counts[item.set]||0)+1;
  }
  for(const [key,count] of Object.entries(stats.counts)) {
    const style=raidSets[key];
    stats[style.stat]+=style.steps[Math.floor(count/2)-1]||0;
  }
  wornStats.set(wear,stats);
  return stats;
}
export const raidPower=p=>1+raidStats(p).power/100;
export const raidTempo=p=>1+raidStats(p).speed/100;
export const raidCooldown=p=>1-raidStats(p).cool/100;
export function rollRaidItem(p,tier,random) {
  const pool=raidPools[tier];
  const missing=pool.filter(o=>!p.raidGear?.owned.includes(o.id));
  const choices=missing.length?missing:pool;
  return choices[Math.floor(random()*choices.length)];
}
