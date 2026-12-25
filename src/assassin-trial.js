import { ASSASSIN, assassinTree, assassinArts, learnAssassin } from './assassin-data.js';
import { equipArt } from './careers.js';
import { start } from './game.js';
import { newArrival } from './routes.js';
import { floorState, monster } from './data.js';
import { summonTierEnd } from './summon-data.js';
import { dojoTarget } from './sword-action.js';

// 試招、連殺場及職業試打共用正式選職與技能樹。連殺場用可擊倒的怪物，所有獎勵僅留在試演分頁。
export const listKeys=['mergeShades','calamity','unseen','deathPact','deathList'];
export const swarmKeys=['shade12','shadowSwarm','nightRealm','deathPact','deathList'];
const assassinPractice=[
  [],['throat','lunge','chainKill','mistStep','ambush'],
  ['shade','switchShade','pincer','knifeDance','chainKill'],
  ['nightFall','huntSoul','shade','knifeDance','detonate'],
  ['bloodZone','bloodShade','bloodCut','knifeDance','detonate'],
  ['sentence','blinkChain','reap','shade','knifeDance'],
  ['legion','sixSides','voidVeil','blinkChain','knifeDance'],
  ['reaperForm','deathClock','lastBreath','legion','knifeDance'],
  ['shade12','shadowSwarm','nightRealm','blinkChain','knifeDance'],listKeys
];
export function assassinTrial(raw,full=true,selection=false,chain=false) {
  const tier=/^[0-9]$/.test(String(raw))?Number(raw):9;
  const rng=()=>.31,s=start(rng),p=s.hero;
  s.floor=floorState(2,rng);p.career.stage='job';
  if(selection) return s;
  p.rank=summonTierEnd(tier);
  for(const cmd of ['job-'+ASSASSIN,'route-0','start']) newArrival(s,cmd,rng);
  if(full && tier) {
    for(const d of Object.values(assassinTree)) if(d.tier<=tier) learnAssassin(p,d.key);
    const keys=chain?['veil','ambush','knifeDance','chainKill',tier>=3?'detonate':'lunge']:assassinPractice[tier];
    keys.forEach((key,i)=>equipArt(p,i,key));
  }
  p.keep.food=p.food=5;p.x=410;p.dir=1;
  const enemies=chain?Array.from({length:12},(_,j)=>({...monster(465+j*65),hp:3,max:3})):
    [60,158,240].map(dx=>dojoTarget({...monster(p.x+dx),hp:1e10,max:1e10}));
  Object.assign(s.floor,{open:true,started:true,aperture:1,ledges:[],blocks:[],objects:[],loot:[],limit:null,enemies});
  s.floor.world.collapse={kind:'none',inner:0,outer:0};
  return s;
}
export function setupAssassinTrial(tier,full,chain) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='hunterBar swordBar assassinBar';
  const hint=chain?'先 K 隱身，連按 L 背刺刷新'+(tier && full?' · I 連環暗殺':''):
    tier===9 && full?'I 契約 → L 天災 → 長按 J → K 融合 → O 名單':
    full && tier?assassinPractice[tier].slice(0,3).map((k,i)=>'KLU'[i]+' '+assassinArts[k].name).join(' · '):'K 隱匿 · L 瞬身刺 · U 亂舞 · V 學招';
  bar.innerHTML='<strong>刺客<small>不存檔</small></strong><select aria-label="刺客階級">'+
    Array.from({length:10},(_,i)=>'<option value="'+i+'">'+i+' 階</option>').join('')+
    '</select><button data-mode>'+(chain?'試招':'連殺')+'</button><button data-build>'+(full?'配點':'滿技')+
    '</button><button data-trial>轉階</button><button data-lab>試打</button><button data-retry>重試</button><span>'+hint+'</span>';
  const select=bar.querySelector('select'),trial=bar.querySelector('[data-trial]');
  const url=(t,f,c)=>'?training=assassin&tier='+t+(f?'':'&build=manual')+(c?'&mode=chain':'');
  select.value=tier;
  select.onchange=()=>location.search=url(select.value,full,chain);
  bar.querySelector('[data-build]').onclick=()=>location.search=url(tier,!full,chain);
  bar.querySelector('[data-mode]').onclick=()=>location.search=url(tier,full,!chain);
  trial.disabled=tier===9;
  trial.onclick=()=>location.search='?training=promotion&job=assassin&tier='+tier;
  bar.querySelector('[data-lab]').onclick=()=>location.search='?training=compare&job=assassin';
  const retry=()=>location.reload();
  bar.querySelector('[data-retry]').onclick=retry;
  document.getElementById('game').before(bar);
  return {retry};
}
