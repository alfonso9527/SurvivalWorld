import { BLOOD, bloodArts, bloodTree, bloodKeys, bloodCap, learnBlood } from './blood-data.js';
import { artInputs } from './skill-bar.js';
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
// 只把試招順序送進正常輸入流程，不替角色加血、清冷卻或改配招。
export function bloodSequence() {
  const keys=[[0,'skill'],[.92,'fourth'],[1.77,'second'],[2.81,'attack'],[3.32,'third'],[4.46,'fifth']];
  let elapsed=0,index=0;
  return (p,input,dt)=>{
    if(index>=keys.length || input.attack || input.heldArts || input.giveBlood || input.takeBlood || artInputs.some(k=>input[k]) ||
       p.career.primary || !bloodKeys.every((k,i)=>p.career.slots[i]===k)) return false;
    const [time,button]=keys[index];
    if(elapsed>=time) {input[button]=true;index++;}
    elapsed+=dt;
    return index<keys.length;
  };
}
export function setupBloodTrial(state,tier,full,unlock) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='hunterBar swordBar assassinBar bloodBar';
  const hint=tier===9 && full?'K 始祖 → I 解放 → L 國度 → J → U 神兵 → O 血月':'按住 1 獻血 → 長按 J → 2 回流 · V 配招';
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
  let sequence;
  const perform=tier===9 && full;
  if(perform) {
    trial.textContent='演出';
    trial.onclick=()=>{
      unlock();
      sequence=sequence?null:bloodSequence();
      trial.textContent=sequence?'停止':'演出';
    };
  } else {
    trial.disabled=tier===9;
    trial.onclick=()=>location.search='?training=promotion&job=blood&tier='+tier;
  }
  bar.querySelector('[data-lab]').onclick=()=>location.search='?training=compare&job=blood';
  const retry=()=>location.reload();
  bar.querySelector('[data-retry]').onclick=retry;
  document.getElementById('game').before(bar);
  return {retry,perform:perform?(input,dt)=>{
    const p=state.hero,a=p.career;
    if(sequence && !sequence(p,input,dt)) {sequence=null;trial.textContent='演出';}
    const blocked=!!a.primary || bloodKeys.some((k,i)=>a.slots[i]!==k || a.timers[k]>0);
    const disabled=!sequence && blocked;
    if(trial.disabled!==disabled) trial.disabled=disabled;
    const title=disabled?'請等技能冷卻或按重試恢復預設配置':'依序施放 K、I、L、J、U、O';
    if(trial.title!==title) trial.title=title;
  }:null};
}
