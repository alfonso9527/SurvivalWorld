// 固定停靠不加入隨機世界池。安全層的服務、售價及整備規則均為暫定試玩值。
export const havenProfile={
  id:'haven',theme:0,name:'安全層',regions:['星燈商街'],rule:'和平區',
  tip:'商街沒有怪物，不會崩塌。靠近店員按 X、E 或點「交談」。',stay:0,limit:null,outer:0,inner:0
};
export const havenNumber=n=>Number.isSafeInteger(n) && n>=11 && n%10===1;
export const atHaven=f=>f?.world?.id===havenProfile.id;
export const havenShops=[
  {id:'diner',x:338,name:'餐廳',host:'阿禾',job:'主廚',color:'#ff9962',coat:'#b34838',hair:'#793e32',
    greeting:'剛熬好的南瓜濃湯，配一籃熱麵包。坐下來吃吧。',offers:['supper']},
  {id:'mart',x:564,name:'超市',host:'米果',job:'店長',color:'#88df92',coat:'#31897c',hair:'#9c5938',
    greeting:'補給會直接送到你的電梯。出發前記得從電梯箱帶走。',offers:['water','food']},
  {id:'clinic',x:790,name:'醫院',host:'白露',job:'醫師',color:'#ff96a7',coat:'#f0e3d1',hair:'#594468',
    greeting:'先包紮，再出發。也可以帶一份藥包防身。',offers:['treat','kits']},
  {id:'forge',x:1016,name:'鐵匠鋪',host:'鐵叔',job:'鐵匠',color:'#ffcc63',coat:'#995537',hair:'#453749',
    greeting:'挑件趁手的吧！空欄會直接穿上，已有裝備就替你收好。門板和零件也交給我。',offers:['repair','parts']},
  {id:'bazaar',x:1242,name:'交易市場',host:'梨安',job:'商人',color:'#6ae3e2',coat:'#167f92',hair:'#224c67',
    greeting:'收購電梯箱裡的剩餘物資。看清楚數量再成交。',offers:['sellWood','sellGem']},
  {id:'guild',x:1468,name:'電梯公會',host:'星野',job:'接待員',color:'#c0a1ff',coat:'#65549c',hair:'#55405e',
    greeting:'每座安全層都能登記一次。把資料帶回電梯，就能研發偵測和導航。',offers:['register']}
];
export const nearbyShop=x=>havenShops.find(shop=>Math.abs(shop.x-x)<=80);
