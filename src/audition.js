// 選職試打只接收職業編號。用同一套遊戲步進、招式、命中和繪製，絕不接觸正式角色、儲存器或連線。
import { start, step } from './game.js';
import { newArrival } from './routes.js';
import { monster, floorState, STEP } from './data.js';
import { selectableJobs, JOBS, ART, equippedArt, artTitle } from './careers.js';
import { basicAttack } from './job-combat.js';
import { summonAction, activeUnits, withdrawPack } from './contract.js';
import { keepSoul } from './legion.js';
import { soulSpec } from './soul-index.js';
import { godSwitch } from './divine-state.js';
import { dojoTarget } from './sword-action.js';

export function auditionState(id){
  if(!selectableJobs.includes(id))throw Error('請選擇可用職業');
  const rng=()=>.31,s=start(rng),p=s.hero;
  s.floor=floorState(2,rng);
  p.career.stage='job';
  for(const cmd of ['job-'+id,'route-0','start'])newArrival(s,cmd,rng);
  p.x=490;p.dir=1;
  if(p.swordplay)p.swordplay.focus=100;
  if(p.legion)keepSoul(p,soulSpec({kind:'lynx'},0),2,true);
  if(p.divine)godSwitch(p,p.divine.god,1,true);
  const targets=[49,105,156].map(dx=>dojoTarget({...monster(p.x+dx),hp:1e10,max:1e10}));
  Object.assign(s.floor,{open:true,started:true,aperture:1,ledges:[],blocks:[],objects:[],loot:[],limit:null,enemies:targets});
  s.floor.world.collapse={kind:'none',inner:0,outer:0};
  return s;
}
export function auditionStep(s,key,emit=()=>{}){
  const p=s.hero,input={axis:0};
  if(key==='J')input.attack=input.attackStart=true;
  if(key==='K' && p.pack){
    if(activeUnits(p).length)withdrawPack(p);
    else summonAction(p,'allOn');
  }else if(key==='K')input.skill=true;
  if(key==='L')input.second=true;
  step(s,input,STEP,emit,()=>.31);
}
const auditionKeys=['J','K','L'];
export function setupAudition(root,makeView){
  const canvas=root.querySelector('#jobStage');
  if(!canvas)return;
  const ctx=canvas.getContext('2d'),frame=document.createElement('canvas');
  frame.width=400;frame.height=360;
  const view=makeView(frame,true);
  const keys=[...root.querySelectorAll('[data-try]')],play=root.querySelector('#playJob');
  const title=root.querySelector('#jobSample'),feedback=root.querySelector('#jobHit');
  const info=root.querySelector('#jobInfo'),details=root.querySelector('#jobDetail');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let live=false,s,id,elapsed,queue='',acc=0,last=0,damage=0;
  function reset(){
    s=auditionState(id);elapsed=0;queue='';acc=0;damage=0;
    view.sync(s);
    feedback.textContent='';
    const p=s.hero;
    const names=[basicAttack(p).name,...[0,1].map(slot=>{
      const art=equippedArt(p,slot);
      return art && ART[art]?artTitle(p,art):'';
    })];
    if(p.pack)names[1]='召喚／收回';
    const sample=p.pack?'試打用 K 一鍵召喚或收回。':p.legion?'試打附兩隻亡靈。':p.divine?'試打已扮演神明，就職時隨機獲得面具。':p.swordplay?'試打從滿劍心開始。':'';
    root.querySelector('#jobAdvice').textContent=live?sample+'試打每 45 秒重置。':sample+'確認就職後無法改選。';
    keys.forEach((b,i)=>{b.hidden=!names[i];b.lastElementChild.textContent=names[i];});
    play.textContent=live?'返回演示':'試用職業';
    root.querySelector('#jobHands').hidden=!live;
    title.textContent=JOBS[id].name+' · '+(live?'試打中，不存檔':reduce?'試打預覽':'戰鬥演示');
    paint(0);
  }
  function paint(dt){
    view.draw(s,elapsed,dt);
    ctx.drawImage(frame,0,139,400,205,0,0,400,205);
  }
  function choose(label){
    id=Number(label.querySelector('input').value);
    info.innerHTML=label.querySelector('template').innerHTML;
    details.open=false;
    live=false;reset();
  }
  function trigger(key){if(live && auditionKeys.includes(key))queue=key;}
  keys.forEach(b=>b.onclick=()=>trigger(b.dataset.try));
  play.onclick=()=>{live=!live;reset();};
  function keyboard(e){
    if(!live || !auditionKeys.includes(e.key.toUpperCase()) || e.metaKey || e.ctrlKey || e.altKey)return;
    e.preventDefault();e.stopPropagation();
    if(!e.repeat)trigger(e.key.toUpperCase());
  }
  const emit=(kind,msg,x,y,cue,number)=>{
    if(kind==='note' && live)feedback.textContent=msg;
    else view.effect(kind,x,y,cue,number);
  };
  function update(now){
    if(!canvas.isConnected)return;
    const dt=Math.min(.08,Math.max(0,(now-last)/1000));last=now;
    if((reduce && !live) || document.hidden)return;
    acc+=dt;
    if(!live && elapsed>=5 || live && elapsed>=45)reset();
    while(acc>=STEP){
      const before=elapsed;
      elapsed+=STEP;acc-=STEP;
      const crosses=t=>before<=t && elapsed>t;
      const key=live?queue:crosses(.14)?'K':crosses(.93)?'L':crosses(1.65)||crosses(2.23)||crosses(2.85)||crosses(3.56)||crosses(4.2)?'J':'';
      auditionStep(s,key,emit);
      queue='';view.advance(s);
    }
    if(live){
      const total=Math.round(s.floor.enemies.reduce((n,m)=>n+m.max-m.hp,0));
      if(total!==damage){feedback.textContent='傷害 +'+(total-damage);damage=total;}
    }
    paint(dt);
  }
  choose(root.querySelector('.jobOption'));
  document.addEventListener('keydown',keyboard,true);
  return {choose,update,close(){document.removeEventListener('keydown',keyboard,true);}};
}
