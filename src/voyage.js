// 正式範圍為 0～9 階與角色相差至多一階。機率、時段、倍率和特殊站解鎖條件均為試玩值。
export const specialStops=[
  {id:'orbit',theme:2,name:'失落天文台',regions:['星軌外廊'],rule:'雙向星流',limit:255,outer:75,inner:35,
    tip:'主街星風每 6 秒逆轉。進入觀測穹頂，點亮鏡頭後趕往對面接收星圖。'},
  {id:'harvest',theme:0,name:'無人豐收站',regions:['自動溫室'],rule:'豐收',limit:null,outer:0,inner:0,
    tip:'沒有原生敵群，作物與補給充足。留意跟進電梯的敵人。'},
  {id:'relic',theme:2,name:'星蝕密庫',regions:['倒數星廊'],rule:'急速崩塌',limit:165,outer:70,inner:30,
    tip:'低重力。開門後迅速找星盤，趁星門還在時返回電梯。'}
];
export const voyageRules={
  breeze:['順風','向右移動快 15%'],anchor:['逆流','向右移動慢 15%'],
  homewind:['歸風','向左移動快 20%'],spring:['彈跳','起跳初速提高 8%'],
  parts:['廢鐵潮','開箱額外獲得 2 零件'],ore:['晶脈','開箱額外獲得 1 晶石'],
  timber:['漂木','開箱額外獲得 3 木材'],aid:['救濟','開箱額外獲得 1 藥草']
};
export function voyageTicket(seed,playerTier,intro=false) {
  const low=Math.max(0,playerTier-1),high=Math.min(9,playerTier+1);
  return {version:1,seed,playerTier,tier:low+Math.floor(seed/4294967296*(high-low+1)),intro};
}
export function validTicket(t) {
  return !!t && t.version===1 && Number.isInteger(t.seed) && t.seed>=0 && t.seed<4294967296 &&
    Number.isInteger(t.playerTier) && t.playerTier>=0 && t.playerTier<=9 && typeof t.intro==='boolean' &&
    t.tier===voyageTicket(t.seed,t.playerTier).tier;
}
// 使用獨立的亂數流。增減地圖上的物件或調整抽獎順序，不影響規則和時限。
export function voyageSpec(ticket,profile) {
  let seed=ticket.seed^0x2468ace1;
  const pick=n=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return Math.floor(seed/4294967296*n);
  };
  const tier=ticket.tier,peace=profile.id==='harvest',rush=profile.id==='relic';
  const districts=6+pick(5),density=peace?0:2+pick(2)+Math.floor(tier/4);
  const species=pick(5),richness=1+2*tier+pick(2)+(peace?4:rush?6:0);
  const duration=pick(5)*15-30;
  const stay=ticket.intro?30:rush?15:[20,30,40][pick(3)];
  const limit=profile.limit===null || ticket.intro?profile.limit:profile.limit+duration;
  const pool=Object.keys(voyageRules);
  pool.splice(pool.indexOf(pick(2)?'anchor':'breeze'),1);
  const draw=()=>pool.splice(pick(pool.length),1)[0];
  const rules=Array.from({length:1+Math.floor(tier/3)},draw);
  const hidden=[draw(),draw()];
  return {...ticket,districts,density,species,richness,stay,limit,rules,hidden};
}
// 只在目前世界覆寫規則。原始種子與抽中的清單維持不變，回訪仍沿用第一次選擇。
export function canWeave(f,op) {
  const v=f?.exploration;
  if(!v || !Array.isArray(v.rules) || !Array.isArray(v.hidden) || f.tutorial || f.arena || f.n<11) return false;
  if(typeof op!=='string' || !/^(erase|(?:add|swap)-[a-z]+)(?:-[a-z]+)?$/.test(op)) return false;
  const [mode,k,old]=op.split('-');
  if(mode==='erase') return v.rules.includes(k??v.rules[0]);
  if(mode==='add'?old!==undefined:!v.rules.includes(old??v.rules[0])) return false;
  return Object.hasOwn(voyageRules,k) && !['anchor','breeze'].includes(k) && !v.rules.includes(k) && !v.hidden.includes(k);
}
export function publicRules(f) {
  const v=f.exploration,op=f.weave;
  if(!op) return v.rules;
  const [mode,k,old]=op.split('-');
  if(mode==='add') return v.rules.concat(k);
  if(mode==='erase') return v.rules.filter(id=>id!==(k??v.rules[0]));
  return v.rules.map(id=>id===(old??v.rules[0])?k:id);
}
export function liveRules(f) {
  const v=f.exploration;
  if(!v || f.tutorial) return [];
  const list=publicRules(f);
  if(f.elapsed<30 || f.elapsed>=120) return list;
  return list.concat(v.hidden[Number(f.elapsed>=75)]);
}
export function voyageSpeed(f,axis) {
  const active=liveRules(f);
  const speed=axis<0?(active.includes('homewind')?1.2:1):active.includes('breeze')?1.15:active.includes('anchor')?.85:1;
  if(f.world?.id==='orbit' && f.room===-1 && axis) return speed*(axis===(Math.floor(f.elapsed/6)%2?-1:1)?1.35:.8);
  return speed;
}
export function squall(f) {
  return !!f.exploration && !f.tutorial && f.started && ['frost','dunes'].includes(f.world.id) &&
    (f.elapsed+f.exploration.seed%12)%45>=25;
}
