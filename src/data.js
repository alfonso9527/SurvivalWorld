import { career } from './careers.js';
import { adventure, trialFloor } from './regions.js';
// 以下數值只供原型測試。世界座標以角色腳底、物件底邊中心為準。
export const VERSION = '0.3.0';
export const BASE = 264;
export const GATE = 211;
export const LENGTH = 1610;
export const ARMOR = { cost:3, max:3, reduction:5 };
export const STEP = 1 / 60;
export const GOODS = {
  bench: { name:'工作台', w:46, h:36 },
  generator: { name:'發電機', w:44, h:44 },
  beacon: { name:'回程信標', w:32, h:58 },
  fridge: { name: '冰箱', w: 36, h: 65 },
  shelf: { name: '貨架', w: 56, h: 46 },
  box: { name: '木箱', w: 36, h: 34 },
};
export const TALENTS = [
  ['D', '健步', '移動更快'],
  ['C', '巧手', '破壞路障時傷害加倍'],
  ['B', '健體', '生命上限增加 25'],
  ['A', '搬運達人', '負重時仍可全速移動與跳躍'],
  ['S', '重擊', '每次攻擊多造成 1 點傷害'],
  ['SS', '再生', '擊倒敵人回復 10 點生命'],
  ['SSS', '共鳴', '額外獲得兩個不同天賦'],
  ['D', '拾荒', '拆解家具時多得 1 木材'],
  ['C', '食療', '每份罐頭多回復 10 點生命'],
  ['B', '悟性', '每次獲得經驗時額外 +1'],
  ['A', '鐵壁', '每次受到怪物傷害減少 3 點'],
  ['S', '回流', '共鳴基礎冷卻縮短 2 秒'],
  ['SS', '星火', '共鳴傷害額外 +3'],
  ['SSS', '萬象', '額外獲得三個不同天賦'],
];

function rollBirth(random) {
  // 試玩時各入口等權，以便覆蓋每一個效果。額外抽取不遞迴。
  const roll = Math.floor(random() * 7)+(random()<.5?7:0);
  const traits = [roll];
  if (roll === 6 || roll === 13) {
    const pool = TALENTS.map((_,i)=>i).filter(i=>TALENTS[i][0]!=='SSS');
    while (traits.length < (roll===6?3:4)) traits.push(...pool.splice(Math.floor(random()*pool.length), 1));
  }
  return traits;
}
export function drawBirth(p,random=Math.random) {
  if(p.career.stage!=='talent' || p.traits.length) return false;
  p.traits=rollBirth(random);
  p.max=p.hp=p.traits.includes(2)?125:100;
  p.career.stage='job';
  return true;
}
export function newHero(id, random=Math.random, interactive=false) {
  const traits=interactive?[]:rollBirth(random);
  const max=traits.includes(2)?125:100;
  return { ...adventure(), career:career(interactive?'talent':'job'), id, traits, max, hp:max, x:140, y:BASE, dir:1, vy:0, vx:0, grounded:true,
    grace:0, jumpBuffer:0, swing:0, combo:0, hurt:0, food:0, gear:0, carry:null, kills:0 };
}

// 每條路線首次完成可領一次額外天賦，保留已抽結果並排除連鎖抽取。
export function bonusTalent(p,random=Math.random) {
  const pool=TALENTS.map((_,i)=>i).filter(i=>TALENTS[i][0]!=='SSS' && !p.traits.includes(i));
  if(!pool.length) return;
  const t=pool[Math.floor(random()*pool.length)];
  p.traits.push(t);p.career.bonus.push(t);
  if(t===2) {p.hp+=25;p.max+=25;}
  return t;
}

export const LEVELS = [
  { name:'廢棄超市', rule:'追獵', tip:'開門後開始倒數，怪物會跟進電梯。' },
  { name:'冷鏈倉庫', rule:'破門', tip:'紅晶巨獸能撞壞關閉的門。擊退牠，再修門。' },
  { name:'暮光賣場', rule:'低重力', tip:'跳躍高度提升，巨獸仍可破門。' },
];
export function level(n) { return LEVELS[(n-1)%LEVELS.length]; }
export function monster(x, big = false) {
  const hp = big ? 8 : 3;
  return { x, y:BASE, vy:0, vx:0, dir:-1, hp, max:hp, big, hurt:0, wind:0,
    rest:0, knock:0, alert:false, grounded:true, target:'' };
}
export function drop(x,y,type) { return { x, y, type }; }
export function floorState(n, random=Math.random) {
  const theme = (n-1)%LEVELS.length;
  const offset = n === 1 ? 0 : Math.floor(random()*53);
  const objects = [
    ['box',352], [theme === 1 ? 'shelf' : 'fridge',550+offset],
    [theme === 1 ? 'fridge' : 'shelf',940+offset], ['box',1150], ['shelf',1490],
  ].map(([type,x],i) => ({type,x,id:n+'-'+i}));
  const enemies = [monster(462,theme===1),monster(796+offset),monster(1050,theme===2),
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
  for(const [i,j,dx] of [[1,0,0],[2,1,-25],[3,2,12],[5,3,-36],[6,3,34]]) {
    loot[i].x=ledges[j].x+dx;
    loot[i].y=BASE-ledges[j].h;
  }
  return trialFloor({ n, theme, objects, enemies, blocks, ledges, loot, elapsed:0,
    started:false, banked:0, seen:0, open:false, aperture:0, repair:0 },random,monster,BASE,LENGTH);
}
