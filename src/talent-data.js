// 試玩資料。沿用第 1～3 版的天賦編號 0～13，後續編號只追加、不重排。
export const GRADES=['D','C','B','A','S','SS','SSS'];
export const GLOW=['#c6dfef','#80e9aa','#7ecbff','#bf9eff','#ffd36c','#ff9994','#ff97dc'];
// 七張獨立權重表，每列由該列最低階開始。數值供試玩，沒有定案。
export const ROLLS=[
  [46,25,14,8,4,2,1],
  [50,25,13,7,4,1],
  [53,26,13,6,2],
  [55,29,12,4],
  [64,29,7],
  [80,20],
  [1],
];

function gene(id,name,min,weight,stats={},rule='',extra=0) {
  return {id,name,min:GRADES.indexOf(min),weight,stats,rule,extra};
}
// 每項能力用「起始加成、每次進化的增量」表示。效果說明與戰鬥使用相同資料。
export const GENES=[
  gene(0,'健步','D',12,{speed:[33,6]}),
  gene(1,'巧手','C',10,{smash:[1,1]}),
  gene(2,'健體','B',10,{life:[25,8]}),
  gene(3,'搬運達人','A',7,{carry:[1,0],haul:[0,12]}),
  gene(4,'重擊','S',5,{hit:[1,1]}),
  gene(5,'再生','SS',4,{drain:[10,6]}),
  gene(6,'共鳴','SSS',2,{},'首次獲得時追加 2 抽',2),
  gene(7,'拾荒','D',12,{wood:[1,1]}),
  gene(8,'食療','C',10,{food:[10,5]}),
  gene(9,'悟性','B',9,{xp:[1,1]}),
  gene(10,'鐵壁','A',7,{guard:[3,1]}),
  gene(11,'回流','S',5,{haste:[2,1]}),
  gene(12,'星火','SS',4,{pulse:[3,2]}),
  gene(13,'萬象','SSS',1,{},'首次獲得時追加 3 抽',3),
  gene(14,'天道眷顧','SSS',2,{},'每天可免費抽 1 次，台灣時間午夜更新'),
  gene(15,'命運賭徒','SSS',2,{},'可永久獻出目前生命上限的 1/4 追加 2 抽'),
  // 融合限定
  gene(16,'踏風','B',0,{speed:[42,10],carry:[1,0],haul:[16,8]}),
  gene(17,'長生','A',0,{life:[45,12],drain:[9,3]}),
  gene(18,'破軍','A',0,{hit:[2,1],smash:[3,1]}),
  gene(19,'燎原','S',0,{pulse:[6,2],haste:[2,1]}),
  gene(20,'天工','B',0,{wood:[2,1],gear:[1,1],xp:[1,1]}),
  gene(21,'不屈','SS',0,{guard:[5,2],life:[60,20],hit:[3,1]}),
  gene(22,'摘星','SSS',0,{hit:[5,0],pulse:[10,0],xp:[3,0]}),
  // 變異限定
  gene(23,'靈脈','A',0,{pulse:[3,2],life:[15,10]}),
  gene(24,'風骨','B',0,{speed:[48,9],guard:[1,1]}),
  gene(25,'晶殼','S',0,{guard:[6,2],speed:[-25,0]}),
  gene(26,'蝕魂','C',0,{food:[-18,2]}),
];

export const FUSIONS=[
  {out:16,parts:[[0,3,7,24],[1,2,3,8,10]]},
  {out:17,parts:[[2,5,8,23],[0,2,5,8,9,10,26]]},
  {out:18,parts:[[1,4,10,25],[2,3,4,7,10,12]]},
  {out:19,parts:[[5,11,12,23],[0,4,8,9,11,12]]},
  {out:20,parts:[[1,3,7,9],[0,1,7,9,11,26]]},
  {out:21,parts:[[16,17,18,19,20],[4,5,10,16,17,18,19,20,25]]},
  {out:22,parts:[[6,13,14,15,21],[6,13,14,15,19,20,21]]},
];
// 變異各自決定階級，不能低於新天賦的起始階級。
export const CHANGES=[
  {out:23,delta:0,forced:false},
  {out:24,delta:1,forced:false},
  {out:25,delta:1,forced:true},
  {out:26,delta:-1,forced:true},
];
const statText={
  speed:'移速',smash:'路障傷害',life:'生命上限',haul:'搬運移速',hit:'普攻傷害',
  drain:'擊倒回血',wood:'拆解非工坊家具獲木材',gear:'拆解非工坊家具獲零件',food:'罐頭回復',
  xp:'每次經驗',guard:'怪物減傷',haste:'共鳴冷卻',pulse:'共鳴傷害',
};
export function geneValue(id,rank,key) {
  const g=GENES[id],pair=g.stats[key];
  return pair?pair[0]+pair[1]*(rank-g.min):0;
}
export function effectText(id,rank) {
  const g=GENES[id];
  if(g.rule) return g.rule;
  return Object.keys(g.stats).map(k=>{
    if(k==='carry') return '免除搬運減速及跳躍懲罰';
    const n=geneValue(id,rank,k);
    if(!n) return '';
    if(k==='haste') return statText[k]+' −'+n+' 秒（最低 2 秒）';
    return statText[k]+(n>0?' +':' ')+n;
  }).filter(Boolean).join('、');
}
export function talentStat(p,key) {
  let value=0;
  for(const id of p.traits) value+=geneValue(id,p.talent.grades[id],key);
  return value;
}
export const geneLabel=(id,grade)=>GRADES[grade]+' '+GENES[id].name;
export const heldLabel=(p,id)=>geneLabel(id,p.talent.grades[id]);
