import { newArrival } from './routes.js';
import { start } from './game.js';
import { SUMMONER } from './summon-data.js';
import { SWORDSMAN } from './sword-data.js';
import { ARCHER } from './bow-data.js';
import { ASSASSIN } from './assassin-data.js';
import { raidCardPrice } from './raid-data.js';
import { guildDesk, guildEntrance } from './guild-data.js';
import { kitchenTrial } from './kitchen-trial.js';
import { floorState } from './data.js';
import { havenShops } from './haven-data.js';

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
const marketRoles=[['summoner','召喚師',SUMMONER],['blade','刀客',SWORDSMAN],['archer','弓箭手',ARCHER],['assassin','刺客',ASSASSIN]];
export function bazaarTrial(job) {
  const role=marketRoles.find(row=>row[0]===job)??marketRoles[1];
  const rng=()=>.31,s=start(rng);
  s.floor=floorState(2,rng);
  s.hero.career.stage='job';
  for(const cmd of ['job-'+role[2],'route-0','start']) newArrival(s,cmd,rng);
  s.floor=floorState(11,rng);
  Object.assign(s.floor,{open:true,started:true,aperture:1});
  s.home.elevatorCoins=2*raidCardPrice;
  s.hero.x=havenShops.find(shop=>shop.id==='bazaar').x;
  return s;
}
export function setupBazaarBar(s,open,available) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='farmTrial';
  bar.innerHTML='<strong>購卡試演<small>不存檔</small></strong><select aria-label="重開職業">'+
    marketRoles.map(([key,name,id])=>'<option value="'+key+'"'+(id===s.hero.career.job?' selected':'')+'>'+name+'</option>').join('')+
    '</select><button>直達星門</button><button>重播</button>';
  const [gate,replay]=bar.querySelectorAll('button');
  bar.querySelector('select').onchange=e=>location.search='?training=haven&start=bazaar&job='+e.target.value;
  gate.onclick=()=>{
    if(!available()) return;
    Object.assign(s.hero,{guild:{level:3},x:guildDesk,vx:0,vy:0});
    open();
  };
  const retry=()=>location.reload();
  replay.onclick=retry;
  document.body.prepend(bar);
  return {retry,sync:()=>{gate.disabled=!available();}};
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
