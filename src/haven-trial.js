import { portGate } from './plaza-data.js';
import { MEDIUM } from './divine-data.js';
import { BLOOD } from './blood-data.js';
import { newArrival } from './routes.js';
import { start } from './game.js';
import { SUMMONER } from './summon-data.js';
import { SWORDSMAN } from './sword-data.js';
import { ARCHER } from './bow-data.js';
import { ASSASSIN } from './assassin-data.js';
import { raidCardPrice } from './raid-data.js';
import { guildDesk, guildEntrance } from './guild-data.js';
import { kitchenTrial } from './kitchen-trial.js';
import { BASE, floorState } from './data.js';
import { havenShops, havenNumber } from './haven-data.js';

// 商街試演走正式安全層生成邏輯，只使用記憶體存檔。
export function havenTrial(startAtGuild=false,startAtForge=false) {
  const s=kitchenTrial();
  s.floor=floorState(11);
  Object.assign(s.floor,{open:true,started:true,aperture:1});
  Object.assign(s.home,{elevatorCoins:25,gem:2});
  s.hero.x=startAtForge?havenShops.find(shop=>shop.id==='forge').x:startAtGuild?guildEntrance.x-40:havenShops[0].x-48;
  s.hero.hp=60;
  s.elevator.door=60;
  return s;
}
// 試演只提供購卡金與移動捷徑。購買、驗卡、開戰和結算都走正式流程。
const marketRoles=[['summoner','召喚師',SUMMONER],['blade','刀客',SWORDSMAN],['archer','弓箭手',ARCHER],['assassin','刺客',ASSASSIN],['blood','噬血者',BLOOD]];
export function bazaarTrial(job,revive=false,floor=11) {
  const role=marketRoles.find(row=>row[0]===job)??marketRoles[1];
  const rng=()=>.31,s=start(rng);
  s.floor=floorState(2,rng);
  s.hero.career.stage='job';
  for(const cmd of ['job-'+role[2],'route-0','start']) newArrival(s,cmd,rng);
  s.floor=floorState(havenNumber(floor)?floor:11,rng);
  Object.assign(s.floor,{open:true,started:true,aperture:1});
  s.home.elevatorCoins=revive?3000:2*raidCardPrice;
  s.hero.x=havenShops.find(shop=>shop.id==='bazaar').x;
  return s;
}
export function setupBazaarBar(s,open,available,lethal=null) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='farmTrial';
  bar.innerHTML='<strong>購卡試演<small>不存檔</small></strong><select aria-label="重開職業">'+
    marketRoles.map(([key,name,id])=>'<option value="'+key+'"'+(id===s.hero.career.job?' selected':'')+'>'+name+'</option>').join('')+
    '</select><button>直達星門</button><button>重播</button>';
  const [gate,replay]=bar.querySelectorAll('button');
  bar.querySelector('select').onchange=e=>location.search='?training=haven&start=bazaar&job='+e.target.value;
  if(lethal){
    gate.textContent='模擬死亡';gate.onclick=lethal;
    bar.querySelector('select').remove();
  }else gate.onclick=()=>{
    if(!available()) return;
    Object.assign(s.hero,{guild:{level:3},x:guildDesk,vx:0,vy:0});
    open();
  };
  const retry=()=>location.reload();
  replay.onclick=retry;
  document.body.prepend(bar);
  return {retry,sync:()=>{gate.disabled=lethal?!!s.dead:!available();}};
}
export function setupHavenBar(open) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='farmTrial';
  bar.setAttribute('aria-label','安全層試演');
  bar.innerHTML='<strong>安全層試演<small>不存檔</small></strong><button>商街地圖</button><button>重播</button>';
  const [map,reset]=bar.querySelectorAll('button');
  const retry=()=>location.reload();
  map.onclick=()=>open('map');
  reset.onclick=retry;
  document.body.prepend(bar);
  return {retry};
}

// 試演只建立一份獨立行程，購買和出發仍由正式流程處理。
export function returnTrial() {
  const s=bazaarTrial('blade');
  const make=(n,id)=>{
    const f=floorState(n,()=>.31,{destination:{id,visit:n,region:1}});
    f.started=true;f.rich=false;f.elapsed=f.stay.elapsed=f.stay.required;
    return f;
  };
  s.floor=make(21,'haven');
  s.itinerary={top:21,legacy:0,stops:[make(11,'haven'),make(19,'twilight'),make(20,'market')]};
  s.hero.x=140;
  s.home.elevatorCoins=1000;
  return s;
}
export function setupReturnBar(s,open,available) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='farmTrial';
  bar.innerHTML='<strong>回訪試演<small>不存檔</small></strong><button>回電梯</button><button>交易市場</button><button>重播</button>';
  const [cabin,shop,replay]=bar.querySelectorAll('button');
  const ready=()=>available() && s.floor.world.id==='haven' && !s.hero.carry;
  const go=market=>{
    if(!ready()) return;
    Object.assign(s.hero,{x:market?havenShops.find(o=>o.id==='bazaar').x:140,y:BASE,vx:0,vy:0,grounded:true});
    Object.assign(s.floor,{started:true,open:market,aperture:market?1:0});
    open(market?'inspect':'stops');
  };
  cabin.onclick=()=>go(false);
  shop.onclick=()=>go(true);
  const retry=()=>location.reload();
  replay.onclick=retry;
  document.body.prepend(bar);
  return {retry,sync:()=>{cabin.disabled=shop.disabled=!ready();}};
}

// 只有獨立試演提供基本物資與九階備品，交易、存檔驗證和裝備操作走一般流程。
export function plazaTrial(stairs=false) {
  const rng=()=>.31,s=start(rng);
  s.floor=floorState(2,rng);
  s.hero.career.stage='job';
  for(const cmd of ['job-'+MEDIUM,'route-0','start']) newArrival(s,cmd,rng);
  s.floor=floorState(11,rng);
  Object.assign(s.floor,{open:true,started:true,aperture:1});
  Object.assign(s.home,{elevatorCoins:120,wood:4,gear:5,gem:2,herb:1,store:2});
  Object.assign(s.hero,{guild:{level:stairs?3:4},x:stairs?880:portGate+100,dir:1,
    raidGear:{owned:['r9fangweapon','r9heartbody'],wear:{}}});
  return s;
}
