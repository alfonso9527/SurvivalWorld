// 暫定試玩值。飽足與水分愈高愈好，木材換成火力，沒有烹調就不消耗火力。
export const needRules={max:100,low:25,foodSeconds:6,waterSeconds:4,damageSeconds:5};
export const hearthCost={gear:2,wood:2};
export const woodHeat=2;
export const provisions={
  food:{name:'罐頭',full:30,drink:0},
  water:{name:'飲用水',full:0,drink:45},
  roast:{name:'炭烤拼盤',full:55,drink:0,cost:{food:1}},
  stew:{name:'暖胃燉湯',full:70,drink:55,cost:{food:1,water:1}}
};
export const emptyPantry=()=>({water:0,roast:0,stew:0});
export const freshNeeds=()=>({full:needRules.max,drink:needRules.max,foodTime:0,waterTime:0,exposure:0});
