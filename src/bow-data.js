import { martialMana } from './combat-attributes.js';
import { summonLevel, summonTierEnd } from './summon-data.js';
import { availableSP, skillRequirement } from './skill-points.js';

// 弓術各項學一次。除每箭倍率、十二神影繼承、射日、九階容量及逐箭回復外，費用、距離、持續時間等為試玩值。
export const ARCHER=7;
export const arrowScale=.25,twelveInheritance=.5;
export const arrowRule='每箭基礎倍率 '+arrowScale+'，十二神影繼承本體 '+twelveInheritance*100+'% 攻擊力。';
export const bowSchools=['弓箭手','疾風射手','神射手','天空遊俠','追魂射手','幻影射手','風暴射手','星辰射手','虛空射手','箭神'];
export const bowKit={
  basic:{name:'追風連射',desc:'長按自動鎖敵，可走射、跳射。點敵人指定目標。每箭基礎倍率 '+arrowScale+'，每射一箭得 1 箭意。',limit:1,range:230,color:'#62f4cd'},
  arts:['trio','drawBow','vaultShot','shaftRain','recallArrows']
};
export const bowTree={},bowArts={};
function bowBranch(tier,rows) {
  for(const [key,name,desc,type,mp=0,requires=''] of rows) {
    const active=typeof type==='number';
    const kind=active?(['bowRush','bowLimit'].includes(key)?'開關':'主動'):type||'被動';
    const d={key,name,desc,tier,kind,mp,requires,cost:5*tier,max:1};
    if(active) bowArts[key]={...d,hit:['trio','drawBow','vaultShot','shaftRain'].includes(key),seconds:type,color:tier===9?'#ffdc74':tier>=5?'#bbc1ff':'#70f2ce'};
    if(tier) bowTree[key]=d;
  }
}
bowBranch(0,[
  ['trio','三連矢','集中射出三箭。',2,4],
  ['drawBow','滿弦射擊','按住蓄力，放開射出貫穿箭。弓弦閃光時放開必暴擊。',3,6],
  ['vaultShot','後躍射擊','向後翻躍射擊，短暫迴避。',4,5],
  ['shaftRain','落雨箭','向目標附近降下三波箭雨。',7,10],
  ['recallArrows','回天箭','拔出留矢，沿路貫穿敵人。',5,6]
]);
bowBranch(1,[
  ['bowStep','疾風步','往移動方向突進並射擊。',3,5],
  ['bowRush','極速弓術','每秒耗 3 MP，射速提高 50%。',2],
  ['quickNock','快速搭弓','提高射速，蓄力更快。'],
  ['bowFeet','輕盈步伐','走射時維持完整移速。'],
  ['twinWind','雙重追風','普攻每次射出兩箭。','進化'],
  ['bowSight','心眼Ⅰ','射程增至 320，擴大高低差鎖定。','強化']
]);
bowBranch(2,[
  ['pierceBow','破甲箭','貫穿敵人，6 秒內弓術增傷 25%。',6,8],
  ['weakShot','弱點狙擊','集中一箭，必定暴擊。',5,8],
  ['eagleEye','鷹眼','提高暴擊率與暴擊傷害。'],
  ['farBow','百步穿楊','依距離增傷，最高 50%。'],
  ['fullDraw','完美滿弦','閃光時放箭再提高 50% 傷害。'],
  ['cloudShot','穿雲箭','滿弦射擊貫穿整條射線。','進化']
]);
bowBranch(3,[
  ['skyStep','踏空','空中再跳一次，換向可改變落點。也可空中再按跳躍。',2,4],
  ['skyRain','空中亂射','升空滯留，向下方敵人連射。',5,8],
  ['glideBow','滑翔','空中按住跳躍緩降，仍能射擊。','特殊'],
  ['airBow','制空優勢','空中增傷 25%，提高射速。'],
  ['swiftReturn','燕返','精準迴避時重置踏空。',null,0,'skyStep'],
  ['swallowShot','飛燕連射','後躍射擊可連用三次。','進化'],
  ['airSight','心眼Ⅱ','在空中可向身後鎖敵。','強化']
]);
bowBranch(4,[
  ['hunterMark','死亡標記','優先鎖定一敵，持續 10 秒增傷。',6,6],
  ['trueAim','百發百中','8 秒強化追蹤，箭矢不受一般落空影響。',14,12],
  ['soulVolley','追魂奪命','連射六波追蹤箭，擊倒後轉向下個目標。',7,12],
  ['bowFocus','專注','持續射擊同一敵人逐漸增傷。'],
  ['bowHunt','獵殺','依目標損失生命提高傷害。'],
  ['nineShot','九連矢','三連矢進化為九箭。','進化'],
  ['wideSight','心眼Ⅲ','連射最多鎖定五個目標。','強化']
]);
bowBranch(5,[
  ['bowClones','幻影分身','召出兩道同步射擊的幻影，持續 15 秒。',20,16],
  ['mirrorSwap','鏡花水月','與移動方向的幻影換位，短暫迴避。',4,5,'bowClones'],
  ['crossBow','八方箭陣','八方交叉射擊鎖定目標。',6,10],
  ['bowTrace','殘影追擊','射擊時有機會追加殘影箭。'],
  ['mirrorLife','虛實交錯','致命攻擊時犧牲一道幻影保命，冷卻 60 秒。',null,0,'bowClones'],
  ['mirrorRain','幻影箭雨','每道幻影同步施放落雨箭。','進化'],
  ['mirrorPower','幻影精通Ⅰ','分身傷害繼承由 30% 提至 50%。','強化']
]);
bowBranch(6,[
  ['galeStream','暴風連射','4 秒持續射出密集箭流，可移動。',8,14],
  ['heartVolley','千箭穿心','集中箭束攻擊一敵，消耗 60 箭意。',6,10],
  ['bowLimit','極限解放','每秒消耗 20 箭意，射速翻倍。',2],
  ['unboundBow','無限攻速','超過動作速度的射速折算為額外箭矢。'],
  ['bowFury','越戰越勇','連續走射提高射速，最多提高 50%。'],
  ['quadWind','四重追風','普攻每次射出四箭。','進化',0,'twinWind'],
  ['moreClones','幻影精通Ⅱ','幻影分身增至三道。','強化',0,'bowClones']
]);
bowBranch(7,[
  ['sevenStars','北斗七星','七箭依序射出，逐箭增傷。',5,10],
  ['starFallBow','星河墜落','全場降下六波星辰箭雨。',12,16],
  ['starOrbit','星軌環繞','星箭繞身，10 秒內自動攻擊。',14,12],
  ['starChord','星辰共鳴','每命中七箭追加一箭，追加箭不再觸發共鳴。'],
  ['starShield','星光庇護','每累積 20 箭意產生護盾，最高為生命上限的兩成。'],
  ['starRenew','星矢再生','召回後保留兩成留矢。','特殊被動'],
  ['starClones','星辰幻影','幻影增至五道並追加星光箭。','進化',0,'moreClones']
]);
bowBranch(8,[
  ['voidHop','虛空穿梭','瞬移至前方，在原地留下射擊幻影。',4,7],
  ['voidGate','次元箭門','8 秒內裂縫複製本體箭矢。',14,16],
  ['voidSeal','空間封鎖','定身敵人 3 秒，對首領改為增傷。',9,12],
  ['voidReturn','空間折射','貫穿箭折返追加傷害。'],
  ['voidSight','虛空之眼','鎖定距離擴展至全場，仍受門牆阻隔。'],
  ['voidClones','次元幻影','八道幻影可模仿一般攻擊技能。','進化',0,'starClones'],
  ['allSight','心眼Ⅳ','可同時鎖定範圍內所有敵人。','強化',0,'wideSight']
]);
bowBranch(9,[
  ['endlessBow','無盡神射','普攻進化為全場高速連射，長按逐漸加速。','進化'],
  ['allArrows','萬箭歸宗','補滿自身箭意，並為場上每個敵人掛滿可引爆的留矢。自身與敵人都已滿時不消耗 MP 或冷卻。',6,12],
  ['starPierce','貫星','蓄力射穿全場，最多注入 500 箭意增傷。',5,10],
  ['twelveBows','十二神影','十二道神影自主追射，同步普攻與一般技能，每道繼承 '+twelveInheritance*100+'% 攻擊力，持續 30 秒。',30,15],
  ['skyDomain','無限箭域','12 秒內從天空、地面及裂縫射出追蹤箭。',18,20],
  ['sunShot','射日','耗盡箭意。每敵九日，每顆太陽造成攻擊力 × 施放前箭意，爆炸完全疊加並燃燒。每輪另引爆該敵留矢。',30],
  ['godHeart','箭神之心','箭意滿時強化回魔。每支箭仍固定 +1。'],
  ['godQuiver','神之留矢','單一敵人最多保留一萬支箭。'],
  ['godAim','絕對命中','追蹤箭不受一般落空影響。'],
  ['manyMinds','一心萬用','自動分配箭束，單一目標集中全部火力。'],
  ['godMirrors','神弓共鳴','十二神影繼承本體 '+twelveInheritance*100+'% 攻擊力，追加星光箭也適用。',null,0,'twelveBows'],
  ['godLimit','超越極限','滿箭意時提高攻速及暴擊傷害。']
]);
// 神弓共鳴隨十二神影生效，保留舊配點鍵。可用 SP 依技能費用重算，不另寫入補償。
bowTree.godMirrors.cost=0;
bowTree.godMirrors.kind='固有被動';
export const bowTier=p=>p.raidForm?9:summonLevel(p.rank).tier;
export const bowCapacity=p=>bowTier(p)===9?10000:bowTier(p)>=6?200:100;
export const arrowLimit=p=>p.bow.sp.godQuiver?10000:[30,50,100,200,500,1000,2000,3000,5000,5000][bowTier(p)];
export const bowSP=p=>availableSP(p.rank,p.bow.sp,bowTree);
export const bowReason=(p,k)=>k==='godMirrors' && p.bow.sp.twelveBows?'已隨十二神影生效':skillRequirement(p.rank,bowTier(p),p.bow.sp,bowTree,k);
export const freshBow=(sp={})=>({sp,mp:100,intent:0});
export function learnBow(p,k) {
  const reason=bowReason(p,k);
  if(reason) return reason;
  p.bow.sp[k]=1;
  if(k==='twelveBows') p.bow.sp.godMirrors=1;
  return '已學習「'+bowTree[k].name+'」';
}
export function validBow(p) {
  const b=p.bow;
  if(p.career.job!==ARCHER) return b===undefined;
  if(!b || !Number.isSafeInteger(p.rank) || p.rank<1 || p.rank>summonTierEnd(9) || !Number.isFinite(b.mp) || b.mp<0 || b.mp>martialMana(p) || !Number.isInteger(b.intent) ||
     b.intent<0 || b.intent>bowCapacity(p) || !b.sp || typeof b.sp!=='object' || Array.isArray(b.sp)) return false;
  return Object.entries(b.sp).every(([k,v])=>Object.hasOwn(bowTree,k) && v===1 &&
    bowTree[k].tier<=bowTier(p) && (!bowTree[k].requires || b.sp[bowTree[k].requires])) && bowSP(p)>=0;
}
export function bowBasic(p) {
  const sp=p.bow.sp;
  const name=sp.endlessBow?'無盡神射':sp.quadWind?'四重追風':sp.twinWind?'雙重追風':bowKit.basic.name;
  return {...bowKit.basic,name,range:sp.voidSight||sp.endlessBow?9999:sp.bowSight?320:230};
}
