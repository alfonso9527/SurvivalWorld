import { hourMs } from './health.js';
import { homeDevices } from './domestic-data.js';
import { fitsCabin, deckLeft } from './building.js';
import { furnishings } from './furnishings.js';
import { isSupplyCase, snacks } from './supplies.js';
import { BASE, GATE, GOODS, floorState } from './data.js';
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
export function studioTrial() {
  const s=kitchenTrial();
  s.home.elevatorCoins=300;
  s.elevator.tier=1;
  s.elevator.items=[{type:'box',x:58,id:'試演木箱'}];
  return s;
}

export function setupLivingBar(open,studio=false,domestic=false) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='farmTrial';
  bar.setAttribute('aria-label','電梯生活試演');
  bar.innerHTML='<strong>生活試演<small>不存檔</small></strong><button>農牧場</button><button>壁爐</button><button>重播</button>';
  const [farm,fire,reset]=bar.querySelectorAll('button');
  const retry=()=>location.reload();
  if(studio) {
    bar.querySelector('strong').innerHTML='布置試演<small>不存檔</small>';
    farm.textContent='電梯布置';
  }
  if(domestic) {
    bar.querySelector('strong').innerHTML='電梯生活<small>不存檔</small>';
    farm.textContent='生活設備';
  }
  farm.onclick=()=>open(domestic?'domestic':studio?'studio':'farm');
  fire.onclick=()=>open('kitchen');
  reset.onclick=retry;
  document.body.prepend(bar);
  return {retry};
}

// 試搬場沿用正式操作和物品，便捷移動只供這個獨立試演使用。
export function furnitureTrial() {
  const s=kitchenTrial();
  s.elevator.tier=8;
  s.elevator.logbook=['market','twilight'];
  const f=floorState(2,()=>.33,{destination:{id:'twilight',visit:2,region:1}});
  const objects=Object.keys(furnishings).map((type,i)=>({
    type,id:'試搬-'+type,x:343+86*i+(i>=4?70:0)+(i>=5?150:0)+(i>=18?175:0)+(i>=23?100:0)
  }));
  s.floor=Object.assign(f,{started:true,open:true,aperture:1,rich:false,objects,loot:[],blocks:[],ledges:[],enemies:[],events:[]});
  s.hero.x=objects[0].x;
  return s;
}
// 已安置三種家具，手中的沙發可跨過本次擴建的幸福度門檻。
export function happinessTrial() {
  const s=furnitureTrial();
  s.elevator.tier=3;s.home.gear=5;
  s.elevator.items=['box','fridge','bench'].map((type,i)=>({type,id:'幸福試演-'+type,x:-85+65*i}));
  s.hero.carry=s.floor.objects.shift();
  s.hero.x=130;
  return s;
}
export function setupFurnitureBar(s,note,joy=false) {
  const bar=document.createElement('section');
  bar.id='trialBar';bar.className='farmTrial';
  bar.setAttribute('aria-label','家具試搬');
  bar.innerHTML='<strong>家具試搬<small>不存檔</small></strong><select aria-label="前往家具"><option value="">前往家具</option></select><button>回艙</button><button>重播</button>';
  if(joy) {
    bar.setAttribute('aria-label','幸福度試演');
    bar.querySelector('strong').innerHTML='幸福度試演<small>不存檔</small>';
  }
  const list=bar.querySelector('select'),[home,reset]=bar.querySelectorAll('button');
  const scene=s.floor;
  for(const o of scene.objects) list.add(new Option(furnishings[o.type].name,o.id));
  function move(x) {
    if(s.floor!==scene || s.travel || s.dead || scene.room>=0 || s.duel) return note('請回到試搬主街或重播');
    Object.assign(s.hero,{x,y:BASE,vx:0,vy:0,grounded:true});
    note(x<200?'在空位按 F 安置，按 B 可收納':'按 X 搜索 · 按 F 搬走');
  }
  list.onchange=()=>{
    const o=scene.objects.find(o=>o.id===list.value);
    list.value='';
    list.blur();
    if(s.hero.carry) return note('先放下或收納手中物件');
    if(o) move(o.x);
    else note('這件家具已搬回或拆解');
  };
  home.onclick=()=>{
    const item=s.hero.carry;
    if(item) {
      const half=GOODS[item.type].w/2;
      for(let x=GATE-14-half;x>=deckLeft(s.elevator)+20+half;x-=2) {
        if(fitsCabin(s.elevator,{type:item.type,x})) return move(x);
      }
    }
    move(130);
  };
  const retry=()=>location.reload();
  reset.onclick=retry;
  document.body.prepend(bar);
  return {retry};
}

// 艙內設備全部為已安置的實物，使用正式扣帳與回復流程。只在獨立試演建立。
export function advanceEmergencyTrial(s,cmd) {
  if(s.dead || s.travel) return false;
  if(cmd==='haven') {
    s.floor=floorState(11);
    Object.assign(s.hero,{x:140,y:BASE,vx:0,vy:0,grounded:true});
    delete s.hero.guild;
    return true;
  }
  if(cmd!=='hour' && cmd!=='three') return false;
  const elapsed=(cmd==='three'?3:1)*hourMs;
  s.calendarStart-=elapsed;
  for(const key of ['infection','poison','fracture']) {
    if(s.hero.health[key]!==null) s.hero.health[key]=Math.max(0,s.hero.health[key]-elapsed);
  }
  return true;
}
export function emergencyTrial(now=Date.now()) {
  const s=domesticTrial();
  s.calendarStart=now;
  s.elevator.grid={reserve:0,dirtyWater:1,auto:false};
  s.hero.health={awake:1800,antidotes:2,infection:now+hourMs,poison:now+hourMs,fracture:now+3*hourMs};
  s.elevator.items.find(o=>o.type==='washer').life=0;
  return s;
}
export function domesticTrial() {
  const s=kitchenTrial();
  s.elevator.tier=4;
  s.elevator.items=Object.keys(homeDevices).map((type,i)=>({type,x:140-i*65,id:'生活試演-'+type}));
  s.home.wood=6;s.home.water=8;s.home.herb=3;s.home.sandwich=2;
  s.hero.hp=45;
  Object.assign(s.hero.condition,{fatigue:86,stress:71,body:23,clothes:29,ill:true});
  s.floor.outing=true;
  return s;
}

// 試演只使用獨立記憶體，收納與取出仍走正式交易。
// 只供合成試演。起步先做工作台，放下後可試裝備與家電。
export function assemblyTrial(recycle=false){
  const s=kitchenTrial();
  Object.assign(s.home,{gear:36,wood:20,herb:8,gem:8,store:3,hearth:0});
  if(recycle){
    s.hero.x=80;
    s.elevator.items.push({type:'bench',id:'試演工作台',x:80});
    const add=(type,n,extra={})=>{
      for(let i=0;i<n;i++)s.home.packed.push({type,id:'試演-'+s.home.packed.length,x:310,...extra});
    };
    add('chair',8);add('shelf',4);add('box',6,{crafted:true});
    add('generator',2,{grade:0,life:1});add('generator',1,{grade:3,life:22});add('sofa',1);
  }
  return s;
}

export function bagTrial(stacks=false) {
  const s=kitchenTrial();
  Object.assign(s.home,{manualStorage:true,water:6,food:4,gear:8,cola:2,herb:2,noodles:3});
  Object.assign(s.hero,{wood:5,gear:3,burger:2,sandwich:3,juice:1,gem:1});
  if(stacks){
    Object.assign(s.home,{wood:98,gear:24,packed:[{type:'chair',id:'試演椅',x:55}],pantry:{carrot:[0,2,0,0,0,1]}});
    Object.assign(s.hero,{wood:102,raidCards:2,sigils:{items:[{id:1,grade:1,family:0,main:0,sub:1,awake:true,level:2}],serial:1,on:0,dust:0}});
    s.hero.owned.blade=true;
  }
  return s;
}
