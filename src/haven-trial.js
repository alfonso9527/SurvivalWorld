import { guildEntrance } from './guild-data.js';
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
