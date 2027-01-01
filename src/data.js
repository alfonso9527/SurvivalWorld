import { voyageSpec } from './voyage.js';
import { furnishExpedition } from './world-rooms.js';
import { gradeFloor } from './grid.js';
import { furnishings, scatterFurnishings } from './furnishings.js';
import { supplyCases, scatterSupplies } from './supplies.js';
import { havenProfile } from './haven-data.js';
import { housewares } from './living-data.js';
import { populatePacks } from './monster-packs.js';
import { generateCity } from './outbreak.js';
import { seedDisaster } from './disaster-data.js';
import { populateHunters } from './enemy-types.js';
import { selectWorld, configureWorld } from './world.js';
import { rollAttributes } from './attributes.js';
import { drawBirth, talentState } from './talents.js';
import { career } from './careers.js';
import { adventure, trialFloor, emptyStreet } from './regions.js';
// 以下數值只供原型測試。世界座標以角色腳底、物件底邊中心為準。
export const VERSION = '0.108.0';
export const BASE = 264;
export const GATE = 211;
export const LENGTH = 1610;
export const ARMOR = { cost:3, max:3, reduction:5 };
export const STEP = 1 / 60;
export const GOODS = {
  ...furnishings, ...housewares, ...supplyCases,
  bench: { name:'工作台', w:46, h:36 },
  generator: { name:'發電機', w:44, h:44 },
  beacon: { name:'回程信標', w:32, h:58 },
  fridge: { name: '冰箱', w: 36, h: 65 },
  shelf: { name: '貨架', w: 56, h: 46 },
  box: { name: '木箱', w: 36, h: 34 },
};
export function newHero(id,random=Math.random,interactive=false) {
  const p={...adventure(),attributes:rollAttributes(random),career:career('talent'),talent:talentState(),id,traits:[],max:100,hp:100,
    x:140,y:BASE,dir:1,vy:0,vx:0,grounded:true,grace:0,jumpBuffer:0,swing:0,combo:0,hurt:0,
    food:0,gear:0,carry:null,kills:0};
  if(!interactive) {
    drawBirth(p,random);
    p.career.stage='haul';
  }
  return p;
}

export function monster(x, big = false) {
  const hp = big ? 8 : 3;
  return { x, y:BASE, vy:0, vx:0, dir:-1, hp, max:hp, big, hurt:0, wind:0,
    rest:0, knock:0, alert:false, grounded:true, target:'' };
}
export function drop(x,y,type) { return { x, y, type }; }
export function floorState(n, random=Math.random, context={}, policy) {
  const profile=selectWorld(n,{...context,random},policy);
  const theme=profile.theme;
  if(profile.id===havenProfile.id) {
    const street=emptyStreet({n,theme,rich:false,objects:[],enemies:[],blocks:[],ledges:[],loot:[],
      elapsed:0,started:false,banked:0,seen:0,open:false,aperture:0,repair:0},LENGTH);
    if(context.tutorial) {
      street.tutorial=true;
      street.objects.push({type:'box',x:279,id:n+'-公會搬運箱'});
    }
    return configureWorld(street,profile);
  }
  // 連續區域使用不同的貨架及平台位置，首層木箱與教學路線不變。
  const region=profile.region??1;
  const offset=n===1?0:(region-1)*17+Math.floor(random()*(region===3?19:17));
  const objects = [
    ['box',352], [theme === 1 ? 'shelf' : 'fridge',550+offset],
    [theme === 1 ? 'fridge' : 'shelf',940+offset], ['box',1150], ['shelf',1490],
  ].map(([type,x],i) => ({type,x,id:n+'-'+i}));
  const enemies = context.tutorial?[]:[monster(462,theme===1),monster(796+offset),monster(1050,theme===2),
    monster(1330,true),monster(1520)];
  const blocks = [
    {x:704, w:32, h:150, hp:4, max:4},
    {x:1258, w:32, h:150, hp:4, max:4},
  ];
  const ledges = [{x:456,h:81,w:105},{x:877,h:67,w:128},{x:1068,h:106,w:86},{x:1456,h:92,w:163}];
  const loot = [
    drop(276,BASE,'food'), drop(456,BASE-81,'gear'), drop(852,BASE-67,'food'),
    drop(1080,BASE-106,'gear'), drop(1175,BASE,'gear'), drop(1420,BASE-92,'food'),drop(1490,BASE-92,'gear'),
  ];
  // 入口維持可預期，後段依樓層改變路障與平台位置。拾取物跟隨平台。
  if(theme===1) {
    ledges[0].x+=40; ledges[0].h=59;
    ledges[1].h=88; ledges[2].h=57;
    blocks[1].x-=42;
  }
  if(theme===2) {
    ledges[0].h=112; ledges[1].h=111; ledges[2].h=147;
    ledges[3].h=133; blocks[0].x+=22;
  }
  if(region>1) {
    const shift=region===2?32:-32;
    ledges[1].x+=shift;
    ledges[2].x-=shift;
    ledges[3].x+=shift;
  }
  for(const [i,j,dx] of [[1,0,0],[2,1,-25],[3,2,12],[5,3,-36],[6,3,34]]) {
    loot[i].x=ledges[j].x+dx;
    loot[i].y=BASE-ledges[j].h;
  }
  const ticket=context.destination?.ticket;
  const exploration=ticket && !context.tutorial && !context.legacyCity && !context.legacyPacks?voyageSpec(ticket,profile):null;
  const f=trialFloor({ n, theme, ...(exploration?{exploration}:{}), ...(context.tutorial?{tutorial:true}:{}), rich:null, objects, enemies, blocks, ledges, loot, elapsed:0,
    started:false, banked:0, seen:0, open:false, aperture:0, repair:0 },random,monster,BASE,LENGTH);
  populateHunters(f,region);
  seedDisaster(configureWorld(f,exploration?{...profile,stay:exploration.stay,limit:exploration.limit}:profile),random,drop,BASE);
  if(f.disaster && f.world.id==='outbreak' && !context.legacyCity) generateCity(f,random,drop,monster,BASE);
  if(!f.tutorial && !context.legacyPacks) populatePacks(f,monster,GATE);
  // 固定水源不消耗亂數，不干擾原有樓層生成及首趟教學。
  if(!f.tutorial) f.loot.push(drop(380,BASE,'water'),drop(1010,BASE,'water'));
  if(!f.tutorial) scatterSupplies(f,BASE);
  if(n>=2 && !f.tutorial) {scatterFurnishings(f);gradeFloor(f);}
  if(exploration) furnishExpedition(f,monster,BASE);
  return f;
}
