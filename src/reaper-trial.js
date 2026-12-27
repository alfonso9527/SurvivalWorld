import { fullTrialLegion } from './legion-formation.js';
import { REAPER, reaperArts, reaperTree, reaperKeys, learnReaper, legionLimit, reaperMana } from './reaper-data.js';
import { keepSoul, leaveSoul, soulLoad } from './legion.js';
import { soulSpec } from './soul-index.js';
import { equipArt } from './careers.js';
import { start } from './game.js';
import { newArrival } from './routes.js';
import { floorState, monster } from './data.js';
import { summonTierEnd } from './summon-data.js';
import { dojoTarget } from './sword-action.js';
import { rankLife } from './talents.js';

// 試演從試打場的擊殺快照起步。正式角色一律從空軍團開始。
export function reaperTrial(raw,full=true,army=false,showAura=false) {
  const tier=/^[0-9]$/.test(String(raw))?Number(raw):9;
  const rng=()=>.31,s=start(rng),p=s.hero;
  s.floor=floorState(2,rng);
  p.career.stage='job';p.rank=summonTierEnd(tier);
  for(const cmd of ['job-'+REAPER,'route-0','start']) newArrival(s,cmd,rng);
  if(full && tier) {
    for(const d of Object.values(reaperTree)) if(d.tier<=tier) learnReaper(p,d.key);
    const keys=tier===9?reaperKeys:Object.keys(reaperArts).filter(k=>reaperArts[k].tier===tier);
    keys.forEach((key,i)=>equipArt(p,i,key));
  }
  rankLife(p);p.legion.mp=reaperMana(p);
  p.keep.food=p.food=5;p.x=410;p.dir=1;
  // 零階呼喊試演讓首個目標在近戰範圍之外，出征後可直接觀察追擊。
  const enemies=[!tier && !army?128:64,228,380].map(dx=>dojoTarget({...monster(p.x+dx),hp:1e10,max:1e10}));
  Object.assign(s.floor,{open:true,started:true,aperture:1,ledges:[],blocks:[],objects:[],loot:[],limit:null,enemies});
  s.floor.world.collapse={kind:'none',inner:0,outer:0};
  for(const [i,kind] of ['boar','bat','ape'].entries()) {
    const o={...monster(500+i*55,i===2),hp:0,kind};
    leaveSoul(p,o,s.floor);
  }
  if(army && tier===9 && fullTrialLegion(p)) return s;
  if(tier>0) {
    keepSoul(p,soulSpec({kind:'king',big:true,duel:true},0),1,true);
    keepSoul(p,soulSpec({},tier-1,true),1,true);
    keepSoul(p,soulSpec({kind:'ape',big:true},tier),3,true);
  }
  if(army || tier>0) keepSoul(p,soulSpec({kind:'lynx'},tier),army?legionLimit(p)-soulLoad(p.legion):6,true);
  // 預覽僅調整試演的開場配置，不啟用額外特效或改動正式角色。
  if(showAura && tier===9 && !army) {
    s.floor.enemies=[];p.legion.souls=[];
    for(const r of p.legion.rows) r.out=false;
  }
  return s;
}
export function setupReaperTrial(tier,army,showAura=false) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='hunterBar swordBar assassinBar reaperBar';
  bar.innerHTML='<strong>死靈君王<small>不存檔</small></strong><select aria-label="君王階級">'+
    Array.from({length:10},(_,i)=>'<option value="'+i+'">'+i+' 階</option>').join('')+
    '</select><button data-army>'+(army?'小隊':'滿編')+'</button><button data-promote>轉階</button><button data-boss>副本</button><button data-reset>重試</button><span>H 亡靈殿堂 · 1 呼喊 · 2 出征 · 3 收回 · 4 換武器 · V 配招</span>';
  if(tier===0 && !army) bar.querySelector('span').textContent='1 呼喊 · 2 出征自動追擊 · 3 撤回 · H 亡靈殿堂';
  const url=(n,b)=>'?training=reaper&tier='+n+(b?'&army=full':'');
  const select=bar.querySelector('select');
  select.value=tier;
  select.onchange=()=>location.search=url(select.value,army);
  bar.querySelector('[data-army]').onclick=()=>location.search=url(tier,!army);
  bar.querySelector('[data-promote]').onclick=()=>location.search='?training=promotion&job=reaper&tier='+Math.min(8,tier);
  if(tier===9) {
    const preview=document.createElement('button');
    preview.dataset.aura='';preview.textContent=showAura?'試招':'外觀';
    preview.onclick=()=>location.search=url(9,false)+(showAura?'':'&start=aura');
    bar.querySelector('[data-army]').before(preview);
    bar.querySelector('[data-boss]').textContent='試打';
  }
  bar.querySelector('[data-boss]').onclick=()=>location.search=tier===9?'?training=compare&job=reaper':'?training=raid&job=reaper&tier='+tier;
  const retry=()=>location.reload();
  bar.querySelector('[data-reset]').onclick=retry;
  document.getElementById('game').before(bar);
  return {retry};
}
