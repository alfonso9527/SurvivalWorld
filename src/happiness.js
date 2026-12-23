import { leisureMood } from './furnishings.js';

// 分類、配分、階段及放鬆加成均為試玩值。只讀取電梯中已安置的家具。
export const happinessGroups=[
  {name:'舒適',types:['bed','sofa','chair','fan','plant','washer','wardrobe','climate','shower']},
  {name:'飲食',types:['fridge','barrel','stove','microwave','cooker','cooler','vending']},
  {name:'娛樂',types:['radio','tv','bookcase','aquarium','guitar','computer']},
  {name:'收納',types:['box','shelf','cart','suitcase','safe','trunk']},
  {name:'工作',types:['bench','toolbox','desk','generator','beacon','medicine','rack','battery']}
];
export const happinessPoints=5, happinessCap=20, happinessMax=happinessCap*happinessGroups.length;
const happinessLevels=['起居簡單','初具規模','舒適宜居','溫馨滿屋','幸福洋溢','理想家園'];

// 拖曳預覽可以帶入一件候選家具，無須另存分數或記錄加分事件。
export function cabinHappiness(c,extraType) {
  const installed=new Set(c.items.map(o=>o.type));
  if(extraType) installed.add(extraType);
  const groups=happinessGroups.map(({name,types})=>{
    const present=types.filter(type=>installed.has(type));
    return {name,types,present,score:Math.min(happinessCap,present.length*happinessPoints)};
  });
  const score=groups.reduce((n,g)=>n+g.score,0);
  const bonus=Math.floor(score/happinessCap);
  return {score,groups,bonus,label:happinessLevels[bonus],mood:leisureMood.mood+bonus};
}

// 暫定每次擴建多需 5 分。門檻封頂後仍可繼續擴建，不回收既有艙房。
export function expansionGoal(c,score=cabinHappiness(c).score) {
  const level=c.tier+2,required=Math.min(happinessMax,(level-1)*5);
  return {level,required,missing:Math.max(0,required-score)};
}

export function happinessPreview(c,type) {
  const current=cabinHappiness(c),group=current.groups.find(g=>g.types.includes(type));
  if(!group) return null;
  const reason=group.present.includes(type)?'已安置同款':group.score===happinessCap?'這類已滿分':'';
  const next=reason?current:cabinHappiness(c,type);
  return {name:group.name,reason,score:next.score,delta:next.score-current.score,mood:next.mood};
}
