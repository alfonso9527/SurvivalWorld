import { summonLevel, summonTierEnd } from './summon-data.js';
import { availableSP, skillRequirement } from './skill-points.js';
import { rankLife } from './talents.js';

// 職業編號只追加。血池費用、一般招式倍率和持續時間均為暫定試玩值。
export const BLOOD=9;
export const bloodSchools=['噬血者','血獵者','凝血者','血魔','血族伯爵','血族公爵','血族親王','血之君王','血之主宰','血之始祖'];
export const bloodHint='噬血者按住獻血把 HP 存入血池，至少保留 1 HP。長按 J 攻擊，命中先補生命，溢出回存。缺血可按回流。';
export const bloodShowHint='九階始祖真身戴冠懸浮，血之國度喚出跟隨移動的血色王座。血月降臨可單獨施放，消耗全部血池，十二次心跳後響指引爆。';
export const bloodKit={
  basic:{name:'血爪',limit:1,range:82,color:'#ff466b',desc:'消耗 1 血池，近身連抓兩次。每段命中都能噬血。'},
  arts:['bnGive','bnBite','bnEdge','bnStep','bnTake']
};
export const bloodKeys=['bnAncestor','bnRealm','bnArms','bnRelease','bnMoon'];
export const bloodArts={},bloodTree={};
// 每列依序為代號、名稱、效果、冷卻或種類、血池費用、攻擊範圍、段數、每段倍率。
function bloodBranch(tier,rows) {
  for(const [key,name,desc,type,price=0,range=0,hits=1,scale=1] of rows) {
    const active=typeof type==='number';
    const d={key,name,desc,tier,kind:active?(key==='bnMoon'?'特殊':'主動'):type||'被動',cost:tier*5,max:1};
    if(active) bloodArts[key]={...d,seconds:type,price,range,hits,scale,color:'#ff5077'};
    if(tier) bloodTree[key]=d;
  }
}
bloodBranch(0,[
  ['bnGive','獻血','每次將最多 10% 生命上限存入血池，長按連續存入。',.18],
  ['bnBite','噬咬','撲向獵物，造成 3 倍傷害並獲得四倍吸血。',2,3,195,1,3],
  ['bnEdge','血刃','揮出穿透敵人的遠距血刃。',3,4,360,1,2],
  ['bnStep','血影步','向前閃避，短暫免受攻擊。',3,2],
  ['bnTake','生命回流','每次消耗血池補回最多 20% 生命上限，長按連續回流。',.18]
]);
bloodBranch(1,[
  ['bnRip','撕裂狂爪','近身連擊八次。',4,5,110,8,.7],
  ['bnRush','血腥突襲','突進至獵物身前並重擊。',4,6,265,1,5],
  ['bnDrain','鮮血掠奪','吸取周圍敵人生命，吸血提高至六倍。',7,8,240,2,2],
  ['bnScent','血腥氣息','標記受傷的獵物，突進優先追蹤殘血目標。'],
  ['bnHunt','狩獵本能','對半血以下的敵人增傷 30%。'],
  ['bnSharp','鋒利血爪','血爪擴至 118 距離並追加一擊。','進化']
]);
bloodBranch(2,[
  ['bnLance','凝血長槍','以長槍貫穿一列敵人。',4,9,520,1,7],
  ['bnStorm','血刃風暴','六把血刃迴旋斬擊。',6,12,190,6,1.4],
  ['bnWall','血之壁壘','凝成生命上限 40% 的護盾，持續 10 秒。',14,18],
  ['bnDense','血液濃縮','一般技能與神兵血耗降低 20%，最低 1 點。'],
  ['bnMend','凝血再生','每秒回復生命上限的 1%。'],
  ['bnTriple','三重血刃','血刃改為三段穿透。','進化']
]);
bloodBranch(3,[
  ['bnBurst','血液引爆','引爆周圍血液，對流血目標再加倍。',6,20,270,1,10],
  ['bnChain','血之束縛','血鏈定住普通怪並吸取五次生命。',8,24,330,5,2],
  ['bnRain','血雨','上空落下十二枚血刺。',8,28,420,12,1],
  ['bnBleed','血蝕','命中使獵物流血三秒，每秒追加 30% 傷害基值。'],
  ['bnSense','血液感應','對流血敵人增傷 25%。'],
  ['bnFeast','貪婪噬咬','噬咬同時撕咬範圍內其他獵物。','進化']
]);
bloodBranch(4,[
  ['bnFlight','血翼展開','飛行 8 秒，按住跳躍上升，按下方向鍵下降。',12,30],
  ['bnBats','血蝠群','蝠群穿梭敵陣，連擊十次。',7,34,460,10,1.6],
  ['bnMist','血霧化身','化身血霧自由飛行，免疫敵人攻擊 3 秒。',12,40],
  ['bnBody','血族之軀','生命上限增加 50，每秒額外恢復 1% 生命。'],
  ['bnNight','黑夜眷顧','永夜商廊、午夜鐘塔、永夜雪原與血月期間，攻速與吸血增加 30%。'],
  ['bnBlink','血影穿梭','血影步可連閃三次再進入冷卻。','進化']
]);
bloodBranch(5,[
  ['bnSea','血海','腳下展開血海 8 秒，每秒吞噬附近敵人。',12,50,310,8,3],
  ['bnSpike','血獄穿刺','地面升起四重尖刺。',6,42,350,4,5],
  ['bnReverse','血液逆流','連續六次衝擊，使普通怪僵直。',8,45,300,6,4],
  ['bnBanquet','鮮血盛宴','一次擊中多名敵人，吸血增加 50%。'],
  ['bnRecycle','血液回收','擊殺回收生命上限的 10% 至血池。'],
  ['bnStormUp','萬刃風暴','血刃風暴升為二十四段。','進化']
]);
bloodBranch(6,[
  ['bnSacrifice','血祭','將當前生命的 90% 存入血池，保留 1 HP，成功後增傷 50% 持續 8 秒。',15],
  ['bnScythe','猩紅處刑','巨鐮橫掃，對生命低於 30% 的目標造成三倍傷害。',8,75,290,1,22],
  ['bnFury','血之狂暴','10 秒內攻速加倍，移速增加 40%。',15,60],
  ['bnDesperate','瀕死本能','生命低於 30% 時增傷 50%。'],
  ['bnResist','不滅血脈','遭受致死攻擊時以一條生命等量血池保命，保留 1 HP。冷卻 60 秒。'],
  ['bnAbyss','深淵血爪','普攻擴大至 250 距離，掃過全部敵人。','進化']
]);
bloodBranch(7,[
  ['bnDomain','猩紅領域','跟隨自身的領域每秒吸取周圍生命，持續 10 秒。',15,85,450,10,4],
  ['bnPuppet','血之傀儡','以最近 30 秒擊殺的殘血製造傀儡，每秒耗 1 血追擊，持續 15 秒。',12,50],
  ['bnGather','萬血歸一','回收傀儡、分身與神兵，每具補充半條生命等量的血池。',10],
  ['bnRule','君王威壓','附近普通怪移動減慢 35%。'],
  ['bnResonate','血脈共鳴','血池達正常容量一半時，吸血增加 50%。'],
  ['bnOcean','無盡血海','血海擴至整個場景。','進化']
]);
bloodBranch(8,[
  ['bnGod','血神降臨','化身巨大的血神，傷害增加 80%，持續 15 秒。',25,140],
  ['bnCopies','萬血分身','十二具分身同步普攻與一般攻擊技，各造成 25% 傷害，持續 15 秒。',25,120],
  ['bnDisaster','血色天災','全場降下二十道血矛。',12,150,Infinity,20,3],
  ['bnRecycleHP','血肉重構','受到敵人傷害時，將損血的 30% 存入血池。'],
  ['bnRegen','極限再生','生命低於 30% 時吸血加倍。'],
  ['bnWings','血神之翼','飛行延長至 12 秒並加速。八階顯示六翼，九階只顯示王冠。','進化']
]);
bloodBranch(9,[
  ['bnAncestor','始祖真身','戴上血色王冠並懸浮 30 秒，增傷與吸血加倍，一般血耗減半。',30,200],
  ['bnRealm','血之國度','升起隨身血色王座，以血雨和血海連結全場，每秒吸血，持續 15 秒。',30,240,Infinity,15,6],
  ['bnArms','萬血神兵','開啟五道血門，劍、槍、斧、鐮、弓輪流自動追擊 15 秒，每擊消耗 2 血。',30,160],
  ['bnRelease','血源解放','心臟迸發血紋，15 秒內允許額外蓄積正常血池的 50%，結束後超額消散。',30],
  ['bnUndying','不死之身','遇襲化霧，15 秒內優先消耗血池承受敵人傷害，耗盡後再扣生命。',30,100],
  ['bnMoon','血月降臨','耗盡血池，鎖定出手攻擊力。全場十二次心跳各 10 倍，第十三次響指引爆 100 倍。',30,-1,Infinity,13,10],
  ['bnLine','始祖血脈','生命上限增加 100，吸血增加 25%。'],
  ['bnEndless','無盡血源','血源解放額外容量由 50% 提高至 100%。'],
  ['bnDominion','鮮血統治','每次噬血疊加 3% 攻速，最多十層，停止命中 3 秒後消退。'],
  ['bnEternal','血液永生','受到致命攻擊，優先消耗三條生命等量的血池重構滿血，冷卻 90 秒。'],
  ['bnPrimal','原初噬血','溢出的生命以 150% 存入血池。'],
  ['bnDivine','血之神性','出手前血池達正常容量時增傷 50%。']
]);
export const bloodTier=p=>p.raidForm?9:summonLevel(p.rank).tier;
export const bloodCap=p=>p.max*[2,5,10,20,30,50,80,100,150,200][bloodTier(p)];
export const freshBlood=()=>({pool:0,sp:{},resist:0,eternal:0});
export const bloodSP=p=>availableSP(p.rank,p.blood.sp,bloodTree);
export const bloodReason=(p,k)=>skillRequirement(p.rank,bloodTier(p),p.blood.sp,bloodTree,k);
export function learnBlood(p,k) {
  const why=bloodReason(p,k);
  if(why) return why;
  p.blood.sp[k]=1;
  if(k==='bnLine' || k==='bnBody') rankLife(p);
  return '已學習「'+bloodTree[k].name+'」';
}
export function validBlood(p) {
  const a=p.blood;
  if(p.career.job!==BLOOD) return a===undefined;
  const ok=(n,top)=>Number.isFinite(n) && n>=0 && n<=top;
  if(!a || !Number.isFinite(p.max) || p.max<1 || !Number.isSafeInteger(p.rank) || p.rank<1 || p.rank>summonTierEnd(9) ||
    !ok(a.pool,bloodCap(p)) || !ok(a.resist,60) || !ok(a.eternal,90) ||
    Object.keys(a).length!==4 || !a.sp || typeof a.sp!=='object' || Array.isArray(a.sp)) return false;
  return Object.entries(a.sp).every(([k,v])=>Object.hasOwn(bloodTree,k) && v===1 &&
    bloodTree[k].tier<=bloodTier(p)) && bloodSP(p)>=0;
}
export function bloodUpgrade(p,k) {
  const sp=p.blood.sp,up={bnEdge:'bnTriple',bnBite:'bnFeast',bnStorm:'bnStormUp',bnStep:'bnBlink',bnSea:'bnOcean',bnFlight:'bnWings'}[k];
  if(sp[up]) return bloodTree[up];
}
export function bloodBasic(p) {
  const sp=p.blood.sp,d=bloodTree[sp.bnAbyss?'bnAbyss':sp.bnSharp?'bnSharp':''];
  return {...bloodKit.basic,...(d?{name:d.name,desc:d.desc}:{}),limit:sp.bnAbyss?undefined:1,range:sp.bnAbyss?250:sp.bnSharp?118:82,hits:sp.bnSharp?3:2,scale:1,price:1};
}
