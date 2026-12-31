import { BASE, GATE } from './data.js';
import { mountOf } from './partner-data.js';
import { partnerAvailable } from './partners.js';
import { obstacles, edges, inside, sealed } from './physics.js';
import { inCabin } from './survival.js';
import { groundedByIllness } from './health.js';
import { frontier } from './expedition.js';
import { collapsed } from './world.js';
import { timeStop } from './blade-end.js';
import { regroupPack } from './contract.js';
import { deposit } from './workshop.js';
import { metroZone, metroLeave, metroRoute } from './metro.js';

export function warpSpan(s){
  const [a,b]=edges(s),f=s.floor;
  if(s.hero.guild || f.room>=0)return [Math.ceil(a+22),Math.floor(b-12)];
  return [Math.ceil(Math.max(GATE+24,a+22)),Math.floor(Math.min(b-12,frontier(f)-14))];
}
export function warpBlock(s,kind,value,now=Date.now()){
  const p=s.hero,b=p.partners,m=mountOf(p),f=s.floor;
  if(!m?.ports?.includes(kind) || kind==='friend')return '尚未開放';
  if(!partnerAvailable(s) || !f.started || f.arena || f.tutorial || collapsed(f) || timeStop(p) || p.guild?.to)return '目前無法傳送';
  if(p.carry || b.freight.length)return '搬運中無法傳送';
  if(now<b.warp)return '共用冷卻 '+Math.ceil((b.warp-now)/1000)+' 秒';
  if(kind==='home')return !p.guild && inCabin(s)?'已在電梯內':'';
  if(!p.guild && inCabin(s) && groundedByIllness(p))return '生病時無法外出';
  if(kind==='world'){
    if(!s.elevator.metropolis)return '需先搭電梯探索末日都市';
    if(!Number.isInteger(value) || value<0 || value>(p.metroChart??0) || value>10)return '尚未探索此區';
    return metroZone(f)?.sector===value?'已在該區':'';
  }
  const [lo,hi]=warpSpan(s);
  if(!Number.isInteger(value) || value<lo || value>hi)return '座標超出地圖';
  if(!p.guild && f.room<0 && sealed(s) && inside(p))return '請先開門';
  if(obstacles(s).some(o=>Math.abs(o.x-value)<o.w/2+12))return '請避開障礙物';
  return '';
}
// 定點傳送保留同一個街區物件，避免中斷亞當的多人戰鬥回報。
export function warpMount(s,kind,value,write,now=Date.now()){
  if(warpBlock(s,kind,value,now))return false;
  const m=mountOf(s.hero),next=kind==='point'?{...s,hero:structuredClone(s.hero)}:structuredClone(s);
  const p=next.hero;
  p.partners.warp=now+m.cool*1000;
  Object.assign(p,{grounded:true,vx:0,vy:0,y:BASE,jumpBuffer:0,swing:0});
  if(kind==='world'){
    if(!metroRoute(next,value,now,true))return false;
  }else if(kind==='home'){
    if(!metroLeave(next)){
      delete p.guild;next.floor.room=-1;p.x=140;regroupPack(p);deposit(next);
    }
  }else {p.x=value;regroupPack(p);}
  if(!write(next))return false;
  if(!p.guild)delete s.hero.guild;
  Object.assign(s.hero,p);
  if(kind!=='point'){s.home=next.home;s.floor=next.floor;s.elevator=next.elevator;}
  return true;
}
