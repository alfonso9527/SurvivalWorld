import { BLOOD, bloodArts, bloodTree, bloodKeys, bloodCap, learnBlood } from './blood-data.js';
import { addBlood } from './blood-state.js';
import { equipArt } from './careers.js';
import { start } from './game.js';
import { newArrival } from './routes.js';
import { floorState, monster } from './data.js';
import { summonTierEnd } from './summon-data.js';
import { dojoTarget } from './sword-action.js';

export function bloodTrial(raw,full=true,selection=false) {
  const tier=/^[0-9]$/.test(String(raw))?Number(raw):9;
  const rng=()=>.31,s=start(rng),p=s.hero;
  s.floor=floorState(2,rng);p.career.stage='job';
  if(selection) return s;
  p.rank=summonTierEnd(tier);
  for(const cmd of ['job-'+BLOOD,'route-0','start']) newArrival(s,cmd,rng);
  if(full && tier) {
    for(const d of Object.values(bloodTree)) if(d.tier<=tier) learnBlood(p,d.key);
    const keys=tier===9?bloodKeys:Object.keys(bloodArts).filter(k=>bloodArts[k].tier===tier);
    keys.forEach((key,i)=>equipArt(p,i,key));
    p.blood.pool=bloodCap(p);
  }
  p.keep.food=p.food=5;p.x=410;p.dir=1;
  const enemies=[60,157,248].map(dx=>dojoTarget({...monster(p.x+dx),hp:1e10,max:1e10}));
  if(tier===7) enemies.push({...monster(p.x+42),hp:1,max:1});
  Object.assign(s.floor,{open:true,started:true,aperture:1,ledges:[],blocks:[],objects:[],loot:[],limit:null,enemies});
  s.floor.world.collapse={kind:'none',inner:0,outer:0};
  return s;
}
export function setupBloodTrial(state,tier,full) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='hunterBar swordBar assassinBar bloodBar';
  const hint=tier===9 && full?'K 始祖 → I 解放 → L 國度 → U 神兵 → O 血月':'按住 1 獻血 → 長按 J → 2 回流 · V 配招';
  bar.innerHTML='<strong>噬血者<small>不存檔</small></strong><select aria-label="噬血者階級">'+
    Array.from({length:10},(_,i)=>'<option value="'+i+'">'+i+' 階</option>').join('')+
    '</select><button data-fill>滿池</button><button data-build>'+(full?'配點':'滿技')+
    '</button><button data-trial>轉階</button><button data-lab>試打</button><button data-retry>重試</button><span>'+hint+'</span>';
  const select=bar.querySelector('select'),trial=bar.querySelector('[data-trial]');
  const url=(t,f)=>'?training=blood&tier='+t+(f?'':'&build=manual');
  select.value=tier;
  select.onchange=()=>location.search=url(select.value,full);
  bar.querySelector('[data-build]').onclick=()=>location.search=url(tier,!full);
  bar.querySelector('[data-fill]').onclick=()=>addBlood(state.hero,bloodCap(state.hero));
  trial.disabled=tier===9;
  trial.onclick=()=>location.search='?training=promotion&job=blood&tier='+tier;
  bar.querySelector('[data-lab]').onclick=()=>location.search='?training=compare&job=blood';
  const retry=()=>location.reload();
  bar.querySelector('[data-retry]').onclick=retry;
  document.getElementById('game').before(bar);
  return {retry};
}
