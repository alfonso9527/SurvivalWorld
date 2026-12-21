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
