import { snacks, snackSlots } from './supplies.js';
// 暫定試玩值。飽足與水分愈高愈好，木材換成火力，沒有烹調就不消耗火力。
export const needRules={max:100,low:25,foodSeconds:6,waterSeconds:4,damageSeconds:5,guideSeconds:30};
// 心情只跟隨當前角色。起始值與餐點加成暫供試玩。
export const startingMood=50;
export const dinerMeal={name:'今日套餐',full:needRules.max,drink:needRules.max,mood:15};
export const hearthCost={gear:2,wood:2};
export const woodHeat=2;
export const freshMeals={
  soup:{mood:6,name:'胡蘿蔔湯',full:45,drink:55,cost:{carrot:1,water:1}},
  omelet:{mood:5,name:'煎蛋',full:40,drink:0,cost:{egg:1}},
  poultry:{mood:10,name:'炭烤雞腿',full:65,drink:0,cost:{chicken:1}},
  grill:{mood:9,name:'鹽烤魚',full:55,drink:0,cost:{fish:1}},
  chowder:{mood:12,name:'鮮魚湯',full:70,drink:60,cost:{fish:1,water:1}},
  bread:{mood:5,name:'爐烤麵包',full:45,drink:0,cost:{flour:1}},
  steak:{mood:15,name:'煎牛排',full:80,drink:0,cost:{meat:1}},
  cheese:{mood:7,name:'手工乳酪',full:45,drink:10,cost:{milk:1}}
};
export const mealSlots=()=>Object.fromEntries(Object.keys(freshMeals).map(k=>[k,0]));
export const provisions={
  food:{name:'罐頭',full:30,drink:0},
  water:{name:'飲用水',full:0,drink:45,cost:{raw:1}},
  roast:{mood:8,name:'炭烤拼盤',full:55,drink:0,cost:{food:1}},
  stew:{mood:10,name:'暖胃燉湯',full:70,drink:55,cost:{food:1,water:1}},
  ...freshMeals, ...snacks
};
export const emptyPantry=()=>({...mealSlots(),...snackSlots(),water:0,roast:0,stew:0});
export const freshNeeds=()=>({mood:startingMood,full:needRules.max,drink:needRules.max,foodTime:0,waterTime:0,exposure:0});
// 一鍵備糧的暫定試玩標準。每種需求各看一份，湯品可同時滿足兩項。
export const rationRules={full:24,drink:30};
