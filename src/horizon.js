import { unfitResident } from './resident-care.js';
import { frontierRealms, frontierJobs, frontierStories } from './horizon-data.js';
import { canVisitPost, residentName } from './outpost.js';
import { roomFor } from './warehouse.js';
import { routeAction } from './routes.js';
import { coinBalance } from './coins.js';

const horizonWhole=n=>Number.isSafeInteger(n) && n>=0;
const horizonKind=n=>horizonWhole(n) && n<3;
export const horizonBase=()=>({goods:[0,0,0],tech:[0,0,0],staff:[],logs:[],turn:0,orders:0});
export const horizonOf=h=>h.frontier??horizonBase();
export function validFrontier(h){
  const v=h.frontier;
  if(v===undefined)return true;
  const array=(a,fn)=>Array.isArray(a) && a.length===3 && a.every(fn);
  const unique=(a,key)=>new Set(a.map(r=>r[key])).size===a.length;
  if(!v || !array(v.goods,horizonWhole) || !array(v.tech,n=>horizonWhole(n) && n<=5) ||
     !horizonWhole(v.turn) || !horizonWhole(v.orders) || v.orders>3 ||
     !Array.isArray(v.logs) || !Array.isArray(v.staff))return false;
  const ids=new Set();
  return v.logs.every(l=>l && horizonWhole(l.n) && l.n>=11 && horizonWhole(l.id) && l.id<frontierStories.length &&
    horizonWhole(l.at) && l.at<=v.turn && typeof l.done==='boolean' && horizonWhole(l.person) &&
    (!l.person || l.person<=h.residents && !ids.has(l.person) && ids.add(l.person))) && unique(v.logs,'n') &&
    v.staff.every(r=>r && horizonWhole(r.deck) && horizonKind(r.kind) && horizonWhole(r.person) && r.person>0 &&
      r.person<=h.residents && !h.outpost?.crew?.some?.(a=>a?.id===r.person)) && unique(v.staff,'person') && unique(v.staff,'deck');
}
export function frontierUnlocked(s){
  return !!(s.home && !s.dead && !s.travel && !s.duel && !s.hero.guild && !s.floor.arena &&
    s.hero.career?.stage==='play' && (s.itinerary?.top??s.floor.n)>=11);
}
// 舊樓層由既存地圖資料推回事件，新站使用目的地種子，不消耗戰鬥亂數或覆蓋安全層。
export function frontierSite(s){
  const f=s.floor,n=f.n;
  if(!frontierUnlocked(s) || n<11)return null;
  const seed=f.frontierSeed??(f.world.visit*37+f.world.region*19+n*73);
  const special=n%5===0;
  const log=s.home.frontier?.logs.find(l=>l.n===n);
  const id=log?.id??seed%frontierStories.length,k=Math.floor(id/10);
  const marks=special?[405,805,1275]:[f.world.id==='haven'?466:416+seed%5*148];
  const stage=marks.filter(x=>(f.frontierProgress??0)>=x-28).length;
  const pulse=special && stage===1?frontierRealms[k].pulse:'';
  return {id,k,marks,special,stage,log,pulse,x:marks[stage],ready:f.started && stage===marks.length};
}
// 特殊層第二柱需要在附近親自操作，越過後仍可折返。
export function scanFrontier(s,input){
  const f=s.floor,p=s.hero;
  if(f.n<11 || !f.started || f.room!==-1 || p.guild || p.x<300)return '';
  const a=frontierSite(s);
  if(!a || a.log || a.ready)return '';
  if(a.pulse){
    if(Math.abs(p.x-a.x)>82 || ![input.down,input.attack,input.jump][a.k])return '';
  }else if(p.x<a.x-28)return '';
  f.frontierProgress=a.x;
  if(a.stage+1===a.marks.length)return '訊號已連線 · 點航站或按 0 回應';
  return a.stage===0?'第二柱 · '+frontierRealms[a.k].pulse:'光柱已啟動 · 繼續往右';
}
export function frontierPerson(h,id){
  const v=horizonOf(h),l=v.logs.find(o=>o.person===id),index=l?l.id%10:(id-1)%10;
  const [name,job,kind]=frontierJobs[index];
  return {name:l?name+'·'+l.n:residentName(id)??'旅人 '+id,kind,job,index};
}
export const frontierStationed=(h,id)=>!!h.frontier?.staff.some(r=>r.person===id);
export function frontierYield(h,r){
  const t=h.frontier.tech[r.kind],person=frontierPerson(h,r.person);
  const bonus=person.kind===-1 || person.kind===r.kind;
  return (1+Number(bonus)+Number(t>=1))*(t>=5?2:1);
}
export function frontierArrival(s,fresh){
  const h=s.home,v=h.frontier;
  if(!fresh || !v || s.hero.career.stage!=='play' || s.floor.n<11)return '';
  v.turn=Math.min(Number.MAX_SAFE_INTEGER,v.turn+1);v.orders=0;
  let sum=0;
  for(const r of v.staff){
    if(r.deck>s.elevator.decks.length)continue;
    const n=Math.min(frontierYield(h,r),Number.MAX_SAFE_INTEGER-v.goods[r.kind]);
    v.goods[r.kind]+=n;sum+=n;
    const k=frontierRealms[r.kind].material;
    const p=frontierPerson(h,r.person);
    const add=(i,n)=>{
      const amount=Math.min(n,Number.MAX_SAFE_INTEGER-v.goods[i]);
      v.goods[i]+=amount;sum+=amount;
    };
    if(p.kind===-1)h.elevatorCoins=Math.min(Number.MAX_SAFE_INTEGER,coinBalance(h)+2);
    else if(p.kind===r.kind){
      if(p.index<3 && v.turn%3===0)add(r.kind,2);
      if(p.index>=3 && p.index<6 && v.turn%2===0 && roomFor(h,k)>0)h[k]++;
      if(p.index>=6 && v.turn%2===0)add((r.kind+1)%3,1);
    }
    if(v.tech[r.kind]>=3 && roomFor(h,k)>0)h[k]++;
    if(v.tech[r.kind]>=5)h.research=Math.min(Number.MAX_SAFE_INTEGER,(h.research??0)+1);
  }
  const due=v.logs.filter(l=>!l.done && v.turn-l.at===2).length;
  return (sum?' · 艙產 +'+sum:'')+(due?' · '+due+' 封回訊':'');
}
export function frontierPrice(level){
  return {research:[1,2,3,5,8][level],own:[2,4,6,9,12][level],other:[0,1,2,3,5][level]};
}
export function frontierDeal(s,k){
  const v=horizonOf(s.home);
  const premium=((s.itinerary?.top??s.floor.n)+v.turn)%3===k;
  return {buy:15,sell:(premium?10:6)*(v.tech[k]>=4?1.5:1),premium};
}
export function frontierReward(site,v,aid){
  return (aid?1:4)+(site.special?4:0)+(v.tech[site.k]>=2?2:0);
}
function frontierChange(s,cmd){
  const h=s.home,v=h.frontier??=horizonBase(),site=frontierSite(s),home=canVisitPost(s);
  const [op,a,b,c]=cmd.split('-'),k=Number(a);
  const coins=coinBalance(h);
  if(op==='aid' || op==='sample'){
    if(!site?.ready || site.log || site.id!==k || Number(b)!==s.floor.n || s.floor.room!==-1 || s.hero.carry)return '';
    const aid=op==='aid',n=frontierReward(site,v,aid),person=aid?(h.residents??0)+1:0;
    if(aid)h.residents=person;
    v.logs.unshift({n:s.floor.n,id:k,at:v.turn,person,done:false});
    v.goods[site.k]+=n;
    h.research=(h.research??0)+(aid?1:2);
    return (aid?frontierPerson(h,person).name+' 已上車':'採樣站已運作')+' · '+frontierRealms[site.k].cargo+' +'+n;
  }
  if(!home)return '';
  if(op==='reply'){
    const l=v.logs.find(o=>o.n===k);
    if(!l || l.done || v.turn-l.at<2)return '';
    const local=s.floor.n===l.n;
    if(!local && coins<10)return '';
    if(!local)h.elevatorCoins=coins-10;
    const n=local?8:4;
    v.goods[(Math.floor(l.id/10)+1)%3]+=n;
    h.research=(h.research??0)+(l.person?3:1);
    if(!l.person)v.goods[Math.floor(l.id/10)]+=3;
    l.done=true;
    return (local?'重返故地':'派隊完成')+' · '+frontierStories[l.id][l.person?2:3];
  }
  if(op==='upper')return routeAction(s,'upper');
  if(op==='rest'){
    if(!v.staff.some(r=>r.deck===k))return '';
    v.staff=v.staff.filter(r=>r.deck!==k);return '已解除值班';
  }
  if(op==='work'){
    const person=Number(b),kind=Number(c);
    if(!horizonWhole(k) || k>s.elevator.decks.length || !horizonKind(kind) || !horizonWhole(person) ||
       !person || unfitResident(h,person) || !(person<=h.residents) || h.outpost?.crew.some(r=>r.id===person))return '';
    v.staff=v.staff.filter(r=>r.person!==person && r.deck!==k);
    v.staff.push({deck:k,person,kind});
    return frontierPerson(h,person).name+' 已到 '+(k+1)+'F '+frontierRealms[kind].room+' 值班';
  }
  if(!horizonKind(k))return '';
  if(op==='study'){
    const level=v.tech[k],other=(k+1)%3,cost=frontierPrice(level);
    if(level>=5 || level!==Number(b) || (h.research??0)<cost.research || v.goods[k]<cost.own || v.goods[other]<cost.other)return '';
    h.research-=cost.research;v.goods[k]-=cost.own;v.goods[other]-=cost.other;v.tech[k]++;
    return '研究完成 · '+frontierRealms[k].room+' Lv.'+v.tech[k];
  }
  if(op==='buy' || op==='sell' || op==='order'){
    const {buy,sell}=frontierDeal(s,k);
    if(op==='buy' && coins>=buy){h.elevatorCoins=coins-buy;v.goods[k]++;return '已購入 1 份';}
    if(op==='sell' && v.goods[k]>0){h.elevatorCoins=coins+sell;v.goods[k]--;return '已售出 · 電梯幣 +'+sell;}
    if(op==='order' && v.orders<3 && v.goods[k]>=3 && v.orders===Number(b)){
      v.orders++;v.goods[k]-=3;h.elevatorCoins=coins+sell*3;h.research=(h.research??0)+1;
      return '交貨完成 · 研究 +1，電梯幣 +'+sell*3;
    }
  }
  return '';
}
// 只複製操作涉及的資料，保留運行中的地圖與角色參照。
export function frontierAction(s,cmd,write){
  if(!frontierUnlocked(s) || !/^[a-z]+(-\d+){0,3}$/.test(cmd))return '';
  const next={...s,home:structuredClone(s.home),hero:structuredClone(s.hero),elevator:structuredClone(s.elevator)};
  const message=frontierChange(next,cmd),h=next.home;
  if(!message || !validFrontier(h) || !horizonWhole(coinBalance(h)) || !horizonWhole(h.research??0) || !write(next))return '';
  s.home=h;
  if(cmd==='upper'){Object.assign(s.elevator,next.elevator);Object.assign(s.hero,next.hero);}
  return message;
}
