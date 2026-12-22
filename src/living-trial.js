import { isSupplyCase, snacks } from './supplies.js';
import { BASE } from './data.js';
import { kitchenTrial } from './kitchen-trial.js';
import { farmCommand, advanceFarm } from './farm.js';

// 獨立示範已有主艙設施、擴建艙和成熟批次，不會寫入正式存檔。
export function livingTrial(haul=false,tasting=false) {
  const s=kitchenTrial();
  s.elevator.tier=3;
  s.home.food=8;s.home.gear=6;s.home.wood=6;
  s.hero.hp=60;
  s.elevator.items=[
    {type:'barrel',id:'試演桶',x:144},
    {type:'bed',id:'試演床',x:93},
    {type:'fridge',id:'試演冰箱',x:41},
    {type:'bench',id:'試演工作台',x:-105}
  ];
  s.home.hearth=2;
  s.elevator.items.push({type:'stove',id:'試演爐',x:-40});
  for(const bay of [2,3]) for(const group of ['plot','pen']) farmCommand(s,'farm-build-'+group+'-0:'+bay);
  for(const kind of ['wheat','carrot','hen','cow']) farmCommand(s,'farm-start-'+kind);
  for(let i=0;i<3;i++) advanceFarm(s.home);
  if(tasting) Object.assign(s.home,{burger:2,cola:2,noodles:1,sandwich:1,steak:2});
  if(haul) {
    // 獨立搬運試演把箱子集中在門口，保留正式的拾取、移動和入庫流程。
    const f=s.floor;
    f.enemies=[];f.events=[];f.objects=f.objects.filter(isSupplyCase);
    f.objects.forEach((o,i)=>{o.x=315+i*86;});
    f.loot=Object.keys(snacks).map((type,i)=>({type,x:243+45*i,y:BASE}));
    Object.assign(f,{started:true,open:true,aperture:1,rich:false});
    s.hero.x=f.objects[0].x;
  }
  return s;
}
export function setupLivingBar(open) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='farmTrial';
  bar.setAttribute('aria-label','電梯生活試演');
  bar.innerHTML='<strong>生活試演<small>不存檔</small></strong><button>農牧場</button><button>壁爐</button><button>重播</button>';
  const [farm,fire,reset]=bar.querySelectorAll('button');
  const retry=()=>location.reload();
  farm.onclick=()=>open('farm');
  fire.onclick=()=>open('kitchen');
  reset.onclick=retry;
  document.body.prepend(bar);
  return {retry};
}
