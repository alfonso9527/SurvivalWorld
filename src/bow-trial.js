import { ARCHER, bowTree, learnBow, bowArts } from './bow-data.js';
import { equipArt } from './careers.js';
import { start } from './game.js';
import { newArrival } from './routes.js';
import { floorState, monster } from './data.js';
import { summonTierEnd } from './summon-data.js';
import { dojoTarget } from './sword-action.js';

// 射場用正式角色與配點，靶子復原時不發掉落或經驗。
export function bowTrial(raw,full=true,selection=false) {
  const tier=/^[0-9]$/.test(String(raw))?Number(raw):9;
  const rng=()=>.31,s=start(rng),p=s.hero;
  s.floor=floorState(2,rng);
  p.career.stage='job';
  if(selection) return s;
  p.rank=summonTierEnd(tier);
  for(const cmd of ['job-'+ARCHER,'route-0','start']) newArrival(s,cmd,rng);
  if(full && tier) {
    for(const d of Object.values(bowTree)) if(d.tier<=tier) learnBow(p,d.key);
    const options=Object.values(bowArts).filter(d=>d.tier===tier);
    for(const [i,d] of options.entries()) equipArt(p,tier===9?i:[0,1,3][i],d.key);
  }
  p.keep.food=p.food=5;p.x=410;p.dir=1;
  Object.assign(s.floor,{open:true,started:true,aperture:1,ledges:[],blocks:[],objects:[],loot:[],limit:null,
    enemies:[68,158,240].map(dx=>dojoTarget({...monster(p.x+dx),hp:1e7,max:1e7}))});
  s.floor.world.collapse={kind:'none',inner:0,outer:0};
  return s;
}
export function setupBowTrial(tier,full) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='hunterBar swordBar archerBar';
  const hint=tier===9 && full?'U 召影 · I 箭域 · 長按 J · K 或 O 引爆':'長按 J 走射 · 點敵人指定目標 · V 換招';
  bar.innerHTML='<strong>射場<small>不存檔</small></strong><select aria-label="弓箭手階級">'+
    Array.from({length:10},(_,i)=>'<option value="'+i+'">'+i+' 階</option>').join('')+
    '</select><button data-build>'+(full?'配點':'試招')+'</button><button data-trial>轉階</button><button data-raid>試打</button><button data-retry>重試</button><span>'+hint+'</span>';
  const select=bar.querySelector('select'),trial=bar.querySelector('[data-trial]');
  select.value=tier;
  const url='?training=archer&tier=';
  select.onchange=()=>location.search=url+select.value+(full?'':'&build=manual');
  bar.querySelector('[data-build]').onclick=()=>location.search=url+tier+(full?'&build=manual':'');
  trial.disabled=tier===9;
  trial.onclick=()=>location.search='?training=promotion&job=archer&tier='+tier;
  bar.querySelector('[data-raid]').onclick=()=>location.search='?training=compare&job=archer';
  const retry=()=>location.reload();
  bar.querySelector('[data-retry]').onclick=retry;
  document.getElementById('game').before(bar);
  return {retry};
}
