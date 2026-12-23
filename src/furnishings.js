// 尺寸、搜索收穫、回收材質與休閒效果皆為試玩設定。用途沿用既有介面與資源判定。
export const leisureMood={mood:5};
export const furnishingPages={domestic:'管理電梯生活',inventory:'打開背包與電梯箱',fashion:'更換時裝',map:'查看地圖',provisions:'飲食補給',kitchen:'壁爐料理',craft:'製作工坊',gear:'整理裝備'};
export const furnishings={
  sofa:{name:'雙人沙發',w:64,h:35,loot:{coins:1},wood:true,relax:'靠著抱枕休息'},
  chair:{name:'單人扶手椅',w:38,h:38,loot:{food:1},wood:true,relax:'坐下歇一會'},
  bookcase:{name:'書櫃',w:46,h:62,loot:{wood:1},wood:true,relax:'讀一本故事書'},
  wardrobe:{name:'衣櫃',w:48,h:64,loot:{coins:1},wood:true,page:'fashion'},
  desk:{name:'書桌',w:58,h:34,loot:{gear:1},wood:true,page:'map'},
  plant:{name:'龜背芋盆栽',w:34,h:42,loot:{herb:1},wood:true,relax:'照顧盆栽'},

  tv:{name:'映像管電視',w:48,h:43,loot:{gear:1},relax:'看一集老卡通'},
  radio:{name:'手提收音機',w:36,h:28,loot:{gear:1},relax:'聽音樂廣播'},
  fan:{name:'立扇',w:34,h:54,loot:{gear:1},relax:'吹吹涼風'},
  aquarium:{name:'熱帶魚缸',w:56,h:38,loot:{raw:1},relax:'看小魚游泳'},
  guitar:{name:'木吉他',w:28,h:56,loot:{coins:1},wood:true,relax:'彈一首曲子'},
  computer:{name:'桌上型電腦',w:52,h:42,loot:{gear:1},page:'map'},

  microwave:{name:'微波爐',w:42,h:28,loot:{sandwich:1},page:'kitchen'},
  cooker:{name:'電鍋',w:36,h:28,loot:{riceball:1},page:'kitchen'},
  cooler:{name:'飲水機',w:30,h:61,loot:{water:1},page:'provisions'},
  vending:{name:'飲料販賣機',w:42,h:64,loot:{cola:1,juice:1},page:'provisions'},
  washer:{name:'滾筒洗衣機',w:42,h:46,loot:{coins:1},page:'fashion'},
  cart:{name:'購物車',w:54,h:40,loot:{noodles:1},page:'inventory'},

  medicine:{name:'醫藥櫃',w:40,h:54,loot:{herb:2},page:'craft'},
  toolbox:{name:'工具車',w:46,h:40,loot:{gear:1},page:'craft'},
  suitcase:{name:'旅行箱',w:32,h:43,loot:{sports:1},page:'inventory'},
  safe:{name:'保險箱',w:40,h:40,loot:{coins:2},page:'inventory'},
  rack:{name:'裝備架',w:48,h:58,loot:{gear:1},wood:true,page:'gear'},
  climate:{name:'冷氣',w:38,h:62,loot:{gear:1},page:'domestic'},
  battery:{name:'蓄電池',w:38,h:34,loot:{gear:1},page:'domestic'},
  shower:{name:'淋浴間',w:48,h:78,loot:{raw:1},page:'domestic'},
  trunk:{name:'皮革旅行大箱',w:52,h:32,loot:{hotdog:1},wood:true,page:'inventory'}
};
export function furnishingUse(d,mood=leisureMood.mood) {
  return d.relax?d.relax+' · 心情 +'+mood:furnishingPages[d.page];
}

// 入口跟著世界輪替，街區和側室各自依場景選物。只在新樓層執行，不消耗地圖亂數。
const storefronts={
  market:['cart','microwave','vending','cooker'],warehouse:['toolbox','washer','rack','trunk'],
  twilight:['sofa','tv','guitar','aquarium'],outbreak:['medicine','computer','radio','suitcase'],
  fallout:['safe','toolbox','computer','washer','battery'],frost:['chair','cooker','bookcase','wardrobe'],
  flood:['aquarium','trunk','cooler','plant','shower'],dunes:['fan','cooler','desk','vending','climate']
};
const districtGoods=[
  ['plant','radio','trunk','medicine','guitar','chair'],
  ['bookcase','plant','desk','cooker','chair','aquarium'],
  ['wardrobe','safe','guitar','desk','sofa','bookcase','shower'],
  ['toolbox','computer','rack','washer','fan','microwave','battery','climate'],
  ['suitcase','vending','cart','cooler','tv','sofa']
];
const roomGoods={
  flats:['sofa','tv','wardrobe','washer'],shops:['cart','vending','microwave','safe'],
  hospital:['medicine','cooler','desk'],police:['rack','safe','computer','radio'],
  bunker:['radio','trunk','toolbox','cooler'],camp:['cooker','suitcase','guitar','fan'],
  地下診所:['medicine','chair','cooler'],維修廠:['toolbox','rack','computer'],屋頂花園:['plant','chair','aquarium'],
  地下書庫:['bookcase','desk','safe']
};
export function scatterFurnishings(f) {
  const seed=f.n-2+f.world.region-1;
  let serial=0;
  const add=(a,x,pool,i)=>a.objects.push({x,type:pool[i%pool.length],id:f.n+'-家具-'+serial++});
  const front=storefronts[f.world.id]??storefronts.market;
  // 都市第一站在入口隨機移動，改用第二道路障後方的空位。
  add(f,f.disaster?.city?1310:450,front,seed);
  add(f,1426,front,seed+1);
  for(const [i,z] of f.zones.entries()) {
    const pool=districtGoods[z.kind],offset=seed+i;
    add(f,z.left+764,pool,offset);
    add(f,z.left+878,pool,offset+1);
  }
  for(const [i,r] of f.rooms.entries()) {
    const pool=roomGoods[r.building]??roomGoods[r.name]??districtGoods[r.kind];
    const offset=seed+i;
    if(r.right-r.left<1000) add(r,r.center-88,pool,offset);
    else {
      add(r,r.center-385,pool,offset);
      add(r,r.center+268,pool,offset+1);
    }
  }
}
