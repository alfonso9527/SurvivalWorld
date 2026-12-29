import { portGate, portRight } from './plaza-data.js';
import { havenShops } from './haven-data.js';

// 每層共用同一組橫向座標。樓梯以各層的左、右端點相連。
export const guildEntrance=havenShops.find(o=>o.id==='guild');
export const guildDesk=710;
export const guildExit=510;
export const guildRise=216;
export const guildSteps=18;
export const guildStairs=[
  {lower:1,foot:900,top:1098},
  {lower:2,foot:520,top:322},
  {lower:3,foot:956,top:portGate}
];
export const guildHalls=[
  {name:'一般大廳',color:'#ffcd79',left:440,right:900},
  {name:'轉階大廳',color:'#7df5d6',left:520,right:1146,notice:'召喚師、刀客、弓箭手、刺客、噬血者與死靈君王當階滿級後可在中央水晶挑戰轉階。'},
  {name:'副本大廳',color:'#d6a5ff',left:274,right:956,notice:'星門可選 0～9 階。用九階體驗卡通關可得完整經驗，只有正式挑戰掉裝備。向右可上四樓。'},
  {name:'星港市集',color:'#68eed7',left:portGate-74,right:portRight,notice:'內測登入後可看見同場玩家並聊天。人機頻道可詢價，靠近攤主交易，搭星軌到下一區。'}
];
export const guildHall=level=>guildHalls[level-1];
export const guildTitle=level=>level+'F · '+guildHall(level).name;

export function guildLanding(level) {
  const list=[];
  if(level===1) list.push({x:guildExit,label:'返回星燈商街',button:'出塔',exit:true});
  for(const {lower,foot,top} of guildStairs) {
    if(level===lower) list.push({x:foot,to:level+1,label:'上樓 · '+guildHall(level+1).name,button:'上樓'});
    if(level===lower+1) list.push({x:top,to:level-1,label:'下樓 · '+guildHall(level-1).name,button:'下樓'});
  }
  return list;
}
// 樓梯端點外的一小段為走向台階的平地。人物腳下使用當前樓面的局部高度。
export function guildAltitude(g,x) {
  if(!g.to || g.approach) return (g.level-1)*guildRise;
  const n=Math.min(g.level,g.to),r=guildStairs[n-1];
  const fraction=Math.max(0,Math.min(1,(x-r.foot)/(r.top-r.foot)));
  return (n-1+fraction)*guildRise;
}
