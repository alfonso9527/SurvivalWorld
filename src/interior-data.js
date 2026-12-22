// 每款各有一扇窗景、一種掛飾與兩種實體家具配置。價格均為暫定試玩值。
export const interiorModes={wall:'背景',standard:'標準樣板',deluxe:'豪華樣板',decor:'裝飾'};
export const interiorPrices={wall:24,decor:8,standard:28,deluxe:64};
export const interiorThemes={
  palace:['中國古風','朱樓月影','宮燈','chair','bookcase','plant'],
  greece:['希臘風','愛琴神殿','雙耳陶瓶','fridge','aquarium','plant'],
  london:['英國風','霧都鐘樓','黃銅掛鐘','radio','bookcase','chair'],
  loft:['歐美風','曼哈頓夜景','黑膠唱片','fridge','tv','radio'],
  sakura:['和風','櫻雪鳥居','櫻花摺扇','plant','bookcase','radio'],
  paris:['法式','塞納晚霞','玫瑰花束','chair','guitar','plant'],
  alps:['瑞士木屋','雪峰晨光','鹿角掛飾','radio','fridge','bookcase'],
  nile:['埃及古國','尼羅金砂','黃金聖甲蟲','plant','aquarium','chair'],
  bazaar:['摩洛哥','星夜市集','琉璃吊燈','chair','fridge','plant'],
  reef:['深海','珊瑚海溝','貝殼珍珠','fridge','aquarium','radio'],
  neon:['賽博都市','霓虹雨巷','霓虹閃電','radio','computer','fridge'],
  brass:['蒸汽工業','齒輪之城','蒸汽壓力錶','chair','toolbox','radio'],
  bamboo:['江南園林','煙雨竹林','山水掛軸','plant','chair','bookcase'],
  canyon:['美式西部','赤岩荒野','牛仔帽','radio','guitar','fridge'],
  venice:['威尼斯','水都拱橋','舞會面具','chair','aquarium','guitar'],
  aurora:['北歐','極光松林','冰晶雪花','fridge','bookcase','plant'],
  castle:['哥德古堡','紫月尖塔','雙燭壁燈','radio','bookcase','guitar'],
  orbit:['太空站','行星軌道','衛星模型','fridge','computer','radio'],
  island:['南洋海島','椰林夕照','船錨','plant','fridge','guitar'],
  mill:['荷蘭田園','風車花田','鬱金香','chair','plant','radio']
};
export const interiorIds=Object.keys(interiorThemes);
export function suiteSpec(id,mode) {
  const [,,,extra,a,b]=interiorThemes[id];
  const rows=[['stove','bench',extra]];
  if(mode==='deluxe') rows.push([a,'sofa',b]);
  return rows;
}
