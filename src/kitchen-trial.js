import { BASE, GATE, floorState, drop } from './data.js';
import { inCabin } from './survival.js';
import { needRules } from './provision-data.js';
import { fieldTrial } from './disaster-trial.js';

// 獨立試演只使用記憶體，方便直接驗證解鎖、添柴、烹煮及補給。
export function kitchenTrial() {
  const s=fieldTrial('outbreak');
  Object.assign(s.home,{gear:2,wood:5,food:2,water:1,elevatorCoins:10});
  Object.assign(s.hero.needs,{full:22,drink:18});
  return s;
}

export function setupKitchenBar(open) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='farmTrial';
  bar.setAttribute('aria-label','飲食補給試演');
  bar.innerHTML='<strong>料理試演<small>不存檔</small></strong><button>飲食補給</button><button>壁爐料理</button><button>重播</button>';
  const [bag,fire,reset]=bar.querySelectorAll('button');
  const retry=()=>location.reload();
  bag.onclick=()=>open('provisions');
  fire.onclick=()=>open('kitchen');
  reset.onclick=retry;
  document.body.prepend(bar);
  return {retry};
}

// 生存演練只調整起始情境，使用正式的開門、消耗、拾取和入庫流程。
export function survivalTrial() {
  const s=kitchenTrial();
  s.floor=floorState(2,()=>.42,{destination:{id:'market',visit:2,region:1}});
  Object.assign(s.floor,{enemies:[],events:[],objects:[],loot:[drop(342,BASE,'water'),drop(448,BASE,'sandwich')]});
  Object.assign(s.hero.needs,{full:5,drink:2});
  return s;
}

export function survivalObjective(s) {
  const f=s.floor,n=s.hero.needs;
  if(s.dead) return '重播再試一次';
  if(s.travel || f.n!==2) return '重播可再練習';
  if(!f.open && !f.started) return '開門，向右出艙';
  if(f.seen<=GATE) return f.open?'往右走出電梯':'先開門';
  if(Math.min(n.full,n.drink)<=needRules.low) return '補到兩項都超過 '+needRules.low;
  return inCabin(s)?'成功！安全返艙':'往左回電梯';
}

export function setupSurvivalBar(s,open) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='farmTrial survivalTrial';
  bar.innerHTML='<strong>生存試演<small>不存檔</small></strong><span></span><button>補給</button><button>重播</button>';
  const [bag,reset]=bar.querySelectorAll('button'),goal=bar.querySelector('span');
  const retry=()=>location.reload();
  bag.onclick=()=>open('provisions');
  reset.onclick=retry;
  document.body.prepend(bar);
  return {retry,sync(){
    const text=survivalObjective(s);
    if(goal.textContent!==text) goal.textContent=text;
  }};
}
