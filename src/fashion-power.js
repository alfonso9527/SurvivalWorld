import { fashionParts } from './fashion.js';
import { inProfession } from './progression.js';

// 試玩資料。時裝以套裝代號和部位共同識別，原始造型不提供加成。
export const fashionStats={
  hit:'普攻',guard:'怪物減傷',speed:'移速',
  smash:'拆障傷害',haul:'搬運移速',food:'罐頭回復',drain:'擊倒回復',reach:'拾取範圍',
};
export const pieceStats={
  fox:    {hat:['hit',1],   suit:['guard',1], back:['speed',8],
    hair:['haul',4],face:['reach',4],gloves:['smash',1],shoes:['speed',3],weapon:['food',2]},
  moon:   {hat:['food',6],  suit:['guard',1], back:['reach',14],
    hair:['reach',5],face:['haul',4],gloves:['food',2],shoes:['speed',4],weapon:['reach',4]},
  pilot:  {hat:['smash',1], suit:['haul',16], back:['speed',10],
    hair:['speed',3],face:['reach',5],gloves:['haul',6],shoes:['haul',5],weapon:['smash',1]},
  sprout: {hat:['food',8],  suit:['drain',2], back:['reach',20],
    hair:['reach',4],face:['speed',3],gloves:['haul',6],shoes:['speed',3],weapon:['reach',6]},
  rabbit: {hat:['speed',12],suit:['guard',2], back:['haul',24],
    hair:['food',3],face:['reach',5],gloves:['food',2],shoes:['reach',3],weapon:['smash',1]},
  tide:   {hat:['drain',1], suit:['smash',1], back:['hit',1],
    hair:['speed',4],face:['haul',5],gloves:['reach',5],shoes:['speed',3],weapon:['food',3]},
};

// 套裝主動技能沿用角色的冷卻計時，拆套不清空計時。
export const suitArts={
  foxfire:{name:'狐火',get desc(){return '向前放出狐火，造成 '+this.scale+' 倍普攻傷害，每命中一敵回復 '+this.heal+' 點生命，最多回復 '+this.cap+' 點';},
    seconds:9,color:'#ff9975',range:180,scale:2,heal:3,cap:9},
  stasis:{name:'星幕',get desc(){return '凍結周圍敵人 '+this.freeze+' 秒，並回復自身 '+this.heal+' 點生命';},
    seconds:16,color:'#ceadff',range:160,freeze:3,heal:12},
  cyclone:{name:'氣旋',desc:'推開附近敵人並吸取周圍物資，搬運時也可使用',
    seconds:10,color:'#86ecff',range:180,push:420,carry:true},
};
export const suitPowers={
  fox:{name:'獵焰',get desc(){return '對大型敵人傷害 +'+this.elite;},skill:'foxfire',elite:1},
  moon:{name:'星律',get desc(){return '主動技能冷卻縮短 '+this.haste+' 秒，最短 2 秒';},skill:'stasis',haste:1},
  pilot:{name:'輕載',desc:'搬運時也能以空手高度跳躍',skill:'cyclone',light:true},
};
export function suitPower(look) {
  const id=look?.hat;
  return id && id===look.suit && id===look.back && Object.hasOwn(suitPowers,id)?suitPowers[id]:null;
}
export const activeSuit=p=>inProfession(p)?suitPower(p.look):null;

const bonusParts=Object.keys(fashionParts);
function pieceValue(id,part,key) {
  const bonus=pieceStats[id]?.[part];
  return bonus?.[0]===key?bonus[1]:0;
}
// 只從已穿上的部位即時計算，不寫回基礎數值或存檔。試穿另傳預覽穿搭。
export function lookStat(look,key) {
  let total=0;
  for(const part of bonusParts) if(look[part]) total+=pieceValue(look[part],part,key);
  return total;
}
export const fashionStat=(p,key)=>p.look && inProfession(p)?lookStat(p.look,key):0;
