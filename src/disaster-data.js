// 末日世界的時限、路線、危害及設施均為試玩值，分階後的時限及額外規則由 voyage.js 決定。
export const disasterProfiles=[
  {id:'outbreak',theme:0,name:'殭屍都市',rule:'屍潮',meter:'聲響',color:'#ff8069',rate:3,
    tip:'移動與攻擊會引來活屍，停下可降低聲響。',regions:['封鎖大道','隔離線','失守醫院'],limit:330,outer:105,inner:50,
    material:'血清',station:'防疫站',bonus:'herb',project:'醫護室',value:'換樓取得 1 個隨身藥包'},
  {id:'fallout',theme:1,name:'核污染世界',overload:30,rule:'輻射',meter:'劑量',color:'#b4ef57',rate:5,
    tip:'街上累積輻射，進室內可除污。',regions:['反應爐外環','廢料場','熔毀核心'],limit:270,outer:95,inner:45,
    material:'燃料棒',station:'除污站',bonus:'gem',project:'充電站',value:'主動換樓後回充 1 格導航電力'},
  {id:'frost',theme:1,name:'極寒世界',rule:'寒潮',meter:'失溫',color:'#adefff',rate:6,
    tip:'站著不動會迅速失溫，持續移動可減緩。',regions:['永凍港','冰封隧道','白夜哨站'],limit:390,outer:145,inner:55,
    material:'熱芯',station:'供暖站',bonus:'wood',project:'溫室',value:'換樓收成 1 份罐頭'},
  {id:'flood',theme:0,name:'洪水世界',rule:'漲潮',meter:'缺氧',color:'#50dbff',rate:9,
    tip:'涉水會缺氧，跳上平台或進入乾燥房間換氣。',regions:['淹沒碼頭','沉城','潰堤閘門'],limit:285,outer:125,inner:40,
    material:'濾膜',station:'排水站',bonus:'gear',project:'淨水場',value:'每層可免費抑制一次環境危害'},
  {id:'dunes',theme:0,name:'沙漠世界',rule:'熱浪',meter:'脫水',color:'#ffd175',rate:4,
    tip:'烈日下奔跑加快脫水，躲到平台下或室內可恢復。',regions:['沙埋驛站','乾涸河谷','赤砂綠洲'],limit:360,outer:110,inner:60,
    material:'耐旱種子',station:'集水站',bonus:'food',project:'牧場',value:'救回居民後，換樓取得 2 份罐頭'}
];
export const disasterOf=id=>disasterProfiles.find(w=>w.id===id);
export const signals=[
  {name:'毒霧',desc:'危害累積加快一半',factor:1.5},
  {name:'逆風',wind:.8,desc:'向右移動減速兩成',factor:1},
  {name:'避難廣播',desc:'危害累積減半',factor:.5}
];
export const infectedLooks=['ordinary','frenzied','heavy','guard'];
export const encounters=[
  {name:'倖存者',art:'survivor',line:'「我能修好舊機器，帶我一起走！」',action:'護送居民'},
  {name:'流浪商人',art:'merchant',line:'「一份隨身罐頭換兩份樣本，成交嗎？」',action:'交易 · 罐頭 −1'},
  {name:'研究員',art:'researcher',line:'「把這份紀錄送到安全的地方。」',action:'接收研究紀錄'}
];
// 其他末日世界與舊版已生成的都市沿用固定站點。
export const fieldPoints=[378,1060,1730];
export const signalPositions=f=>f.disaster?.city?.points??fieldPoints;
export const fieldRule=f=>!f.disaster || f.tutorial || f.elapsed<30 || f.elapsed>=120?null:signals[(f.disaster.signal+(f.elapsed>=75?1:0))%signals.length];

// 事件在地圖生成時決定，讀檔與開關門不重抽。既有入口與教學不額外消耗亂數。
export function seedDisaster(f,random,drop,base) {
  const w=disasterOf(f.world.id);
  if(!w || f.tutorial) return f;
  const pick=n=>Math.floor(random()*n);
  f.disaster={signal:pick(3),visitor:pick(encounters.length),linked:false,met:false,boss:'sealed',dose:0,shield:0,used:false};
  const districts={
    outbreak:['感染林地','檢疫山道','封鎖廣場','軍用碼頭','撤離車站'],
    fallout:['黃化林地','放射山區','觀測基地','核電廠','廢棄專線'],
    frost:['凍林','雪崩山口','冰湖營地','破冰船塢','停駛列車'],
    flood:['紅樹林','孤島高地','半沉舊城','避難船塢','水下車站'],
    dunes:['綠洲','風蝕山道','沙城遺址','乾涸船塢','荒漠鐵道']
  };
  for(const [i,z] of f.zones.entries()) {
    z.name=districts[w.id][z.kind];
    f.rooms[i+1].name=z.name+(i%2?'物資庫':'避難室');
    f.loot.push(drop(z.left+350+pick(60),base,w.bonus));
  }
  f.loot.push(drop(616,base,w.bonus),drop(995,base,'food'));
  // 分開補給物和互動點。上層平台可作為避水處與遮陽棚。
  f.ledges.push({x:616,h:58,w:86},{x:1160,h:62,w:86});
  if(w.id==='outbreak') {
    for(const m of f.enemies) if(m.kind==='cub') m.undead=true;
  }
  return f;
}
