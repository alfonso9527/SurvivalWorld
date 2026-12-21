// 暫定試玩值。生長週期以就職後主動換樓並成功抵達的次數計算。
export const farmSites={
  plot:{name:'土地',activity:'種植'},
  pen:{name:'養殖場',activity:'養殖'}
};
export const farmKinds={
  carrot:{fresh:{carrot:1},name:'胡蘿蔔',group:'plot',trips:1,feed:0,item:'food',yield:1},
  wheat:{name:'小麥',group:'plot',trips:2,feed:0,fresh:{flour:2}},
  cow:{name:'乳牛',group:'pen',trips:3,feed:2,fresh:{milk:2,meat:1}},
  mint:{name:'薄荷',group:'plot',trips:2,feed:0,item:'herb',yield:2},
  hen:{fresh:{egg:2,chicken:1},name:'蛋雞',group:'pen',trips:2,feed:1,item:'food',yield:4},
  fish:{fresh:{fish:2},name:'鯉魚',group:'pen',trips:1,feed:1,item:'food',yield:2}
};
