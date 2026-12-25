import { skillTerms, availableSP, skillRequirement } from './skill-points.js';
import { summonLevel } from './summon-data.js';

// 劍術試玩表。cost 為每級 SP，intent 為施放時的劍意，兩項資源分開計算。
export const swordSchools=['入門','快劍','破陣','御劍','追影','劍雨','天劍','劍陣','劍域','斷界'];
export const swordTree={},advancedSwordArts={};
const bladeTints=['','#78eee3','#ffbf7e','#83cbff','#e89dff','#80efbe','#ffdb76','#98b2ff','#ffc5e1','#fff0ae'];
function swordBranch(tier,rows) {
  for(const [key,name,kind,desc,art,requires='',base=''] of rows) {
    const d={key,name,tier,kind,desc,requires,base,...skillTerms(tier,kind)};
    if(art) {
      const [seconds,intent,style,range,scale,extra]=art;
      const damage=range?{hit:true,range,scale}:null;
      d.art=advancedSwordArts[key]={name,desc,kind,seconds,cost:intent,style,color:bladeTints[tier],...damage,...extra};
    }
    swordTree[key]=d;
  }
}
swordBranch(1,[
  ['swiftPierce','追風刺','主動','刺向最近一敵，命中得 1 劍意。',[4,0,'pierce',136,1.8,{limit:1,gain:1}]],
  ['swiftForm','快劍式','開關','普攻速度每級 +8%。兩種劍式只能啟用一種。',[2,0,'form']],
  ['keenEdge','磨刃','被動','普攻傷害每級 +6%。'],
  ['footwork','輕身','被動','踏風斬加速每級延長 0.5 秒。'],
  ['twinStar','雙星連劍','進化','三連劍射程 +12。',null,'','basic'],
  ['moonSpirit','引月','強化','挑月斬命中多得 1 劍意。']
]);
swordBranch(2,[
  ['cragCut','斷岩斬','主動','迎面重斬，強力擊退敵人。',[6,2,'split',112,3.8,{push:340}]],
  ['ringCut','震劍','主動','震開身邊的敵人，命中得 1 劍意。',[7,0,'ring',106,1.8,{radial:true,push:290,gain:1}]],
  ['openEdge','起手式','被動','第一段普攻倍率每級 +0.2。'],
  ['braced','沉肩','被動','架劍格擋時間每級 +0.04 秒。'],
  ['swordBreath','劍息','被動','成功格擋每級回復 2 生命。'],
  ['roundMoon','圓月斬','進化','挑月斬改為周身攻擊，半徑 116。',null,'moonSpirit','moonCut']
]);
swordBranch(3,[
  ['flyingBlade','飛劍','主動','遠攻單一目標，命中得 2 劍意。',[5,0,'flying',238,2.1,{limit:1,gain:2}]],
  ['returnGale','回風劍','主動','旋身收劍，命中回復 6 生命。',[8,2,'ring',130,2.6,{radial:true,heal:6,cap:6}]],
  ['storedEdge','藏鋒','特殊','立即獲得 3 劍意。已滿時不施放。',[16,0,'store']],
  ['farEdge','劍芒','被動','前方傷害劍技每級增加 8 射程。'],
  ['quickAnswer','應敵','被動','反擊時限每級延長 0.5 秒。'],
  ['tripleStar','三星連劍','進化','普攻第三段改為周身攻擊，半徑 108。',null,'twinStar','basic'],
  ['swordPursuit','乘風','強化','追風刺命中再得 1 劍意並加速 1 秒。',null,'swiftPierce']
]);
swordBranch(4,[
  ['shadowChase','追影斬','主動','鎖定前方最近一敵，目標生命低於四成時傷害翻倍。',[7,2,'cross',182,3.1,{limit:1,execute:true}]],
  ['bloodMoon','血月斬','主動','每擊中一敵回復 5 生命，最多 15。',[11,3,'crescent',154,4,{radial:true,heal:5,cap:15}]],
  ['fullEdge','滿弦','被動','劍意滿時普攻增傷，每級 +10%。'],
  ['shadowStep','影步','被動','加速期間劍技每級增傷 6%。'],
  ['retaliation','還擊','被動','格擋後反擊增傷每級再加 8 個百分點。'],
  ['longDraw','一線天','進化','拔刀斬射程 +48，倍率 +1。',null,'farEdge','drawCut'],
  ['rockWave','碎岳','強化','斷岩斬改為周身攻擊，並凝滯 0.6 秒。',null,'cragCut']
]);
swordBranch(5,[
  ['rainBlades','落劍雨','主動','劍雨落下，短暫凝滯周圍敵人。',[10,3,'rain',176,4.2,{radial:true,freeze:.65}]],
  ['lotusGuard','蓮華架','主動','展開 1.2 秒格擋架勢，每級再增加 0.1 秒，成功時可反擊。',[10,0,'lotus']],
  ['cloudRift','穿雲','主動','貫穿前方敵人，命中得 2 劍意。',[6,0,'pierce',214,2.5,{gain:2}]],
  ['bladeHeart','劍心','被動','消耗劍意的劍技每級增傷 5%。'],
  ['wideCircle','圓舞','被動','周身傷害劍技每級增加 6 半徑。'],
  ['starFall','落星連劍','進化','普攻第三段額外獲得 1 劍意。',null,'tripleStar','basic'],
  ['skyBlade','雙飛','強化','飛劍可貫穿多敵，倍率 +0.8。',null,'flyingBlade']
]);
swordBranch(6,[
  ['sunWheel','日輪劍','主動','旋出光輪，命中後加速 3 秒。',[9,3,'ring',164,4.5,{radial:true,haste:3}]],
  ['sunPierce','長虹貫日','主動','遠距離貫穿重擊。',[12,4,'beam',292,6.8]],
  ['flyingForm','御劍式','開關','普攻射程每級 +24。與快劍式互斥。',[2,0,'form']],
  ['steadyHand','凝神','被動','非消耗型劍技每級增傷 8%。'],
  ['skyHeart','天劍心法','被動','拔刀斬與長虹貫日每級增加 0.4 倍倍率。'],
  ['mirrorGuard','鏡心架','進化','架劍時間 +0.15 秒，成功格擋再得 1 劍意。',null,'braced','bladeGuard'],
  ['deepStore','聚氣','強化','藏鋒額外獲得 2 劍意。',null,'storedEdge']
]);
swordBranch(7,[
  ['intentWell','劍池','特殊被動','劍意上限從 5 提升至 7。'],
  ['starArray','七星劍陣','主動','以自身為陣心，接下來 7 秒普攻增傷 35%。',[17,3,'array',172,4.5,{radial:true}]],
  ['thunderCut','雷光斬','主動','前方雷擊，凝滯 1 秒並獲得 2 劍意。',[8,0,'bolt',190,3.2,{freeze:1,gain:2}]],
  ['icePetals','霜花劍','主動','冰花綻開，周圍敵人凝滯 1.6 秒。',[14,3,'lotus',160,4.1,{radial:true,freeze:1.6}]],
  ['arrayHeart','守陣','被動','七星劍陣每級延長 1 秒。',null,'starArray'],
  ['stillEdge','靜刃','被動','站穩時劍技每級增傷 7%。'],
  ['typhoon','龍捲斬','進化','踏風斬半徑 +44，命中獲得 2 劍意。',null,'footwork','windCut']
]);
swordBranch(8,[
  ['edgeDomain','無塵劍域','主動','展開 6 秒劍域，期間劍技增傷 25%。',[20,4,'domain',196,5.2,{radial:true}]],
  ['fallingSky','天隕劍','主動','劍從天落，重擊前方最近一敵並短暫凝滯。',[12,4,'split',223,7.6,{limit:1,freeze:.8}]],
  ['soulReap','歸魂劍','主動','周身斬擊，命中獲得 3 劍意並回復 8 生命。',[14,0,'crescent',143,3,{radial:true,gain:3,heal:8,cap:8}]],
  ['clearSky','澄空','被動','無塵劍域每級延長 1 秒。',null,'edgeDomain'],
  ['piercingLight','透光','被動','單體劍技每級增傷 9%。'],
  ['manyCuts','萬鋒斬','進化','千鋒斬半徑 +38，倍率 +2。',null,'wideCircle','thousandCuts'],
  ['jadeRain','玉碎','強化','落劍雨額外凝滯 1 秒，倍率 +1。',null,'rainBlades']
]);
swordBranch(9,[
  ['worldCut','一劍斷界','主動','耗盡七點劍意，沿前方斬開長距離劍痕。',[24,7,'rift',346,13],'intentWell'],
  ['myriadSwords','萬劍歸宗','主動','劍群歸一，周圍敵人生命低於四成時傷害翻倍。',[20,5,'rain',224,8.5,{radial:true,execute:true}]],
  ['heavenGate','天門開','主動','命中得 4 劍意，並加速 4 秒。',[14,0,'beam',252,4.8,{gain:4,haste:4}]],
  ['unbroken','不折','被動','生命低於一半時，普攻和劍技每級增傷 10%。'],
  ['endsMeet','首尾相接','被動','第三段普攻倍率每級 +0.4。'],
  ['masterBlade','劍道宗師','被動','所有傷害劍技倍率每級 +0.3。'],
  ['heavenStar','天河連劍','進化','第三段普攻半徑再加 48，命中加速 2 秒。',null,'starFall','basic'],
  ['boundless','無極劍','進化','萬鋒斬消耗降為 4 劍意，命中回復 10 生命。',null,'manyCuts','thousandCuts']
]);
export const swordSP=p=>availableSP(p.rank,p.swordplay.sp??{},swordTree);
export function swordLearnReason(p,key) {
  if(!p.swordplay || p.duel || p.career.stage!=='play') return '尚未開放';
  return skillRequirement(p.rank,summonLevel(p.rank).tier,p.swordplay.sp??{},swordTree,key);
}
export function learnSword(p,key) {
  const reason=swordLearnReason(p,key);
  if(reason) return reason;
  const sp=p.swordplay.sp??={};
  sp[key]=(sp[key]||0)+1;
  return '已學習「'+swordTree[key].name+'」Lv.'+sp[key];
}
const swordUpgrades=Object.values(swordTree).filter(d=>d.base);
export function swordEvolution(p,key) {
  return p.swordplay?.sp && swordUpgrades.findLast(d=>d.base===key && p.swordplay.sp[d.key]);
}
export function validSwordSkills(p) {
  const {sp={},stance,buff={}}=p.swordplay;
  const record=o=>o && typeof o==='object' && !Array.isArray(o);
  if(!record(sp)||!record(buff)) return false;
  for(const [key,n] of Object.entries(sp)) {
    const d=Object.hasOwn(swordTree,key) && swordTree[key];
    if(!d || !Number.isInteger(n) || n<1 || n>d.max || d.tier>summonLevel(p.rank).tier || d.requires&&!sp[d.requires]) return false;
  }
  if(stance!==undefined && (typeof stance!=='string' || !sp[stance] || advancedSwordArts[stance]?.kind!=='開關' ||
    ![...p.career.slots,p.career.primary].includes(stance))) return false;
  return swordSP(p)>=0 && Object.entries(buff).every(([k,t])=>sp[k] && Number.isFinite(t) && t>=0 &&
    (k==='starArray' && t<=7+(sp.arrayHeart||0) || k==='edgeDomain' && t<=6+(sp.clearSky||0)));
}
