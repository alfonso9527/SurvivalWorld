import { fieldTrial } from './disaster-trial.js';
import { farmCommand, advanceFarm } from './farm.js';

// 只有獨立試演提供兩間預設擴建艙和模擬抵達，不寫入正式存檔。
export function farmTrial() {
  const s=fieldTrial('outbreak');
  s.elevator.tier=2;
  s.home.food=4;
  for(const bay of [1,2]) for(const group of ['plot','pen']) farmCommand(s,'farm-build-'+group+'-0:'+bay);
  for(const id of ['carrot','hen','mint','fish']) farmCommand(s,'farm-start-'+id);
  s.hero.x=-163;
  return s;
}
export function setupFarmBar(state,restart,preview) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='farmTrial';
  bar.setAttribute('aria-label','農牧試演');
  bar.innerHTML='<strong>農牧試演<small>不存檔</small></strong><button>模擬一趟</button><button>放大查看</button><button>重播</button><span>主動換樓抵達才會成長</span>';
  const [advance,inspect,retry]=bar.querySelectorAll('button');
  advance.onclick=()=>{if(!state.travel && !state.dead) advanceFarm(state.home);};
  inspect.onclick=()=>preview();
  retry.onclick=()=>restart();
  document.body.prepend(bar);
  return {retry:restart,sync(){
    advance.disabled=!!state.travel || !!state.dead || !Object.values(state.home.farm??{}).some(batch=>batch.slice(1).some(Boolean));
    inspect.disabled=!!state.travel || !!state.dead;
  }};
}
