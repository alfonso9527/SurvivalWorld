import { endDamageHint } from './blade-routes.js';
import { skillTerms, availableSP, skillRequirement } from './skill-points.js';
import { summonLevel } from './summon-data.js';

// 刀術試玩表。cost 為每級 SP，mp 為施放時的魔力，兩項資源分開計算。
export const swordSchools=['入門','快劍','瞬步','居合','追影','裂空','無間','劍舞','解放','刀聖'];
export const swordTree={},advancedSwordArts={};
const bladeTints=['','#78eee3','#ffbf7e','#83cbff','#e89dff','#80efbe','#ffdb76','#98b2ff','#ffc5e1','#fff0ae'];
function swordBranch(tier,rows) {
  for(const [key,name,kind,desc,art,requires='',base=''] of rows) {
    const d={key,name,tier,kind,desc,requires,base,...skillTerms(tier,kind)};
    if(art) {
      const [seconds,mp,style,range,scale,extra]=art;
      const damage=range?{hit:true,range,scale}:null;
      d.art=advancedSwordArts[key]={name,desc,kind,seconds,mp,style,color:bladeTints[tier],...damage,...extra};
    }
    swordTree[key]=d;
  }
}
swordBranch(1,[
  ['swiftPierce','疾風連斬','主動','對前方最近一敵快速連斬五次。',[3,6,'flurry',136,2.5,{strikes:5,limit:1,gain:10}]],
  ['swiftForm','快劍式','開關','普攻速度每級 +8%。兩種劍式只能啟用一種。',[2,0,'form']],
  ['keenEdge','磨刃','被動','普攻傷害每級 +6%。'],
  ['footwork','輕身','被動','踏風斬加速每級延長 0.5 秒。'],
  ['twinStar','雙星連劍','進化','三連劍射程 +12。',null,'','basic'],
  ['moonSpirit','引月','強化','挑月斬命中額外獲得 4 點劍心。']
]);
swordBranch(2,[
  ['cragCut','瞬影斬','主動','穿越前方敵人，在其身後回身，擊退目標。',[4,10,'dash',112,5.5,{dash:136,push:340}]],
  ['ringCut','震劍','主動','震開周圍敵人，命中得 10 劍心。',[4,6,'ring',106,2.5,{radial:true,push:290,gain:10}]],
  ['openEdge','起手式','被動','第一段普攻倍率每級 +0.2。'],
  ['braced','沉肩','被動','架劍格擋時間每級 +0.04 秒。'],
  ['swordBreath','劍息','被動','成功格擋每級回復 2 生命。'],
  ['roundMoon','圓月斬','進化','挑月斬改為周身攻擊，半徑 116。',null,'moonSpirit','moonCut']
]);
swordBranch(3,[
  ['flyingBlade','居合・一閃','主動','點按快斬，按住蓄力，金光時放開可完美拔刀。',[3.5,8,'draw',238,3,{charge:true,limit:1,gain:12}]],
  ['returnGale','回風劍','主動','旋身收劍，命中回復 6 生命。',[5,10,'ring',130,4,{radial:true,heal:6,cap:6}]],
  ['storedEdge','藏鋒','特殊','調息回復 30 MP，魔力已滿時不施放。',[8,0,'store']],
  ['farEdge','劍芒','被動','前方傷害劍技每級增加 8 射程。'],
  ['quickAnswer','應敵','被動','反擊時限每級延長 0.5 秒。'],
  ['tripleStar','三星連劍','進化','普攻第三段改為周身攻擊，半徑 108。',null,'twinStar','basic'],
  ['swordPursuit','乘風','強化','疾風連斬命中再得 6 劍心並加速 1 秒。',null,'swiftPierce']
]);
swordBranch(4,[
  ['shadowChase','殘影追刃','主動','斬擊後殘影補刀，敵人生命低於四成時傷害翻倍。',[4,10,'cross',182,4.5,{echo:true,limit:1,execute:true}]],
  ['bloodMoon','血月斬','主動','每擊中一敵回復 5 生命，最多 15。',[7,14,'crescent',154,6,{radial:true,heal:5,cap:15}]],
  ['fullEdge','滿弦','被動','劍心滿時普攻每級增傷 10%。'],
  ['shadowStep','影步','被動','加速期間劍技每級增傷 6%。'],
  ['retaliation','還擊','被動','格擋後反擊增傷每級再加 8 個百分點。'],
  ['longDraw','一線天','進化','拔刀斬射程 +48，倍率 +1。',null,'farEdge','drawCut'],
  ['rockWave','碎岳','強化','瞬影斬改為周身攻擊，並凝滯 0.6 秒。',null,'cragCut']
]);
swordBranch(5,[
  ['rainBlades','裂空斬','主動','在近身範圍留下交錯斬痕，分四次爆發，凝滯 0.65 秒。',[6,14,'rake',176,6.5,{strikes:4,radial:true,freeze:.65}]],
  ['lotusGuard','蓮華架','主動','格擋 1.2 秒，每級再增加 0.1 秒，成功時可反擊。',[7,7,'lotus']],
  ['cloudRift','穿雲','主動','貫穿前方敵人，命中得 12 劍心。',[3.5,7,'pierce',214,3.5,{gain:12}]],
  ['bladeHeart','重刃','被動','耗魔至少 10 點的劍技每級增傷 5%。'],
  ['wideCircle','圓舞','被動','周身傷害劍技每級增加 6 半徑。'],
  ['starFall','落星連劍','進化','普攻第三段額外獲得 6 劍心。',null,'tripleStar','basic'],
  ['skyBlade','破風','強化','居合・一閃可貫穿多敵，倍率 +0.8。',null,'flyingBlade']
]);
swordBranch(6,[
  ['sunWheel','日輪劍','主動','旋出刀光，命中後加速 3 秒。',[5,12,'ring',164,6.5,{radial:true,haste:3}]],
  ['sunPierce','無間居合','主動','長距離拔刀，收刀閃光時可再按同鍵，最多兩次追斬。',[6,16,'draw',292,10,{draw:true}]],
  ['flyingForm','長鋒式','開關','普攻射程每級 +24。與快劍式互斥。',[2,0,'form']],
  ['steadyHand','凝神','被動','耗魔低於 10 點的劍技每級增傷 8%。'],
  ['skyHeart','拔刀心法','被動','拔刀斬與無間居合每級增加 0.4 倍倍率。'],
  ['mirrorGuard','鏡心架','進化','架劍時間 +0.15 秒，成功格擋再得 6 劍心。',null,'braced','bladeGuard'],
  ['deepStore','聚氣','強化','藏鋒額外恢復 20 MP。',null,'storedEdge']
]);
swordBranch(7,[
  ['intentWell','定心','特殊被動','受到攻擊時損失的劍心從 25 降至 15。'],
  ['starArray','極速劍舞','主動','穿過敵群連斬七次，接下來 7 秒普攻增傷 35%。',[14,16,'dance',172,6,{dash:190,strikes:7,radial:true}]],
  ['thunderCut','迅雷斬','主動','快斬凝滯 1 秒，命中得 12 劍心。',[5,8,'pierce',190,4.5,{freeze:1,gain:12}]],
  ['icePetals','封步斬','主動','低身橫斬，周圍敵人凝滯 1.6 秒。',[8,14,'ring',160,6,{radial:true,freeze:1.6}]],
  ['arrayHeart','餘勢','被動','極速劍舞的普攻增益每級延長 1 秒。',null,'starArray'],
  ['stillEdge','靜刃','被動','站穩時劍技每級增傷 7%。'],
  ['typhoon','旋風斬','進化','踏風斬半徑 +44，命中獲得 12 劍心。',null,'footwork','windCut']
]);
swordBranch(8,[
  ['edgeDomain','劍心解放','主動','爆發 6 秒，劍技增傷 25%、普攻加快 25%、新劍技冷卻縮短 20%。',[14,18,'release',196,7.5,{radial:true}]],
  ['fallingSky','斷嶽斬','主動','斜劈前方最近一敵，凝滯 0.8 秒。',[7,16,'cross',223,11.5,{limit:1,freeze:.8}]],
  ['soulReap','回身斬','主動','周身斬擊，命中獲得 18 劍心並回復 8 生命。',[8,9,'crescent',143,4,{radial:true,gain:18,heal:8,cap:8}]],
  ['clearSky','澄空','被動','劍心解放每級延長 1 秒。',null,'edgeDomain'],
  ['piercingLight','透光','被動','單體劍技每級增傷 9%。'],
  ['manyCuts','萬鋒斬','進化','千鋒斬半徑 +38，倍率 +2。',null,'wideCircle','thousandCuts'],
  ['jadeRain','玉碎','強化','裂空斬額外凝滯 1 秒，倍率 +1。',null,'rainBlades']
]);
swordBranch(9,[
  ['firstScroll','疾風連牙','主動','瞬移至最近敵人旁，疾放 0～2 階連招。每刀另出三道次元斬，每段刻五道刀痕。',[1,18,'relay']],
  ['secondScroll','流影裂空','主動','施放 3～5 階連招。七道殘影繼承 100% 攻擊力，自主追敵及同步出刀 5 秒。再按與金色箭頭標記的殘影換位。',[8,20,'relay']],
  ['heavenGate','破曉','主動','放慢敵人動作，鎖定生命上限最高者九次居合，逐刀翻倍、末刀必暴擊。保留六階日輪與破曉加速。',[5,10,'pierce',252,6,{gain:24,haste:4}]],
  ['myriadSwords','百影斬','主動','七階迅雷、劍舞、封步後隱身，百道刀影分擊全場，單體全收。四成生命以下雙倍。',[8,20,'flurry',224,13,{strikes:8,radial:true,execute:true}]],
  ['worldCut','終式・寂滅','主動','八階解放、斷嶽、回身，穿身收刀後引爆全場刀痕。每道獨立扣除目標生命上限 0.1%。',[10,24,'finish',346,20,{dash:346,finish:true}],'intentWell'],
  ['bladeEnd','終焉','特殊','劍心與 MP 各至少 1 點，耗盡兩者追擊全圖。'+endDamageHint+'固定冷卻 30 秒。',[30,0,'end']],
  ['unbroken','不折','被動','生命低於一半時，普攻和劍技每級增傷 10%。'],
  ['endsMeet','首尾相接','被動','第三段普攻倍率每級 +0.4。'],
  ['masterBlade','劍道宗師','被動','所有傷害劍技倍率每級 +0.3。'],
  ['heavenStar','無影連劍','進化','第三段普攻半徑再加 48，命中加速 2 秒。',null,'starFall','basic'],
  ['boundless','無極劍','進化','萬鋒斬消耗降為 14 MP，命中回復 10 生命。',null,'manyCuts','thousandCuts']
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
