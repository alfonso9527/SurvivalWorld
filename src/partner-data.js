// 名單順序同時是固定編號，擴充時只在各類尾端加入。價格與技能參數為試玩值。
export const partnerGroups=['物品','裝備','搬運','助戰','傳送'];
export const petRates=[0,.05,.1,.2,.35,.5];
const petPrices=[100,300,500,1000,2000,5000];
const petNames=[
  ['小松鼠','尋寶兔','金羽鷹','九尾靈狐','尋寶精靈','吞寶龍'],
  ['嗅寶犬','尋寶狼','鋼鐵獵鷹','鑑寶狐','鍛造精靈','黃金貔貅'],
  ['搬運熊','大力猩猩','巨角犀牛','飛天巨鷹','空間精靈','虛空鯨']
];
const petFeatures=[
  ['近距拾取','跳躍拾取、開箱','區域飛行、搜索家具','全室外瞬移、破障','穿牆搜索已進入房間','持續吸取全圖，含未進入房間'],
  ['近距撿裝','高速撿取、裝備篩選','飛行、自動出售','全圖比較、自動送倉','全圖撿取、自動拆解','瞬間回收、完整篩選'],
  ['徒步搬運','奔跑運送','背負運送','飛越障礙','跨世界傳送門','跨世界直接入倉']
];
export const petBook=petNames.flatMap((names,group)=>names.map((name,i)=>({
  name,group,i,id:'p'+group+i,price:petPrices[i],tip:petFeatures[group][i],
  rate:group===2?0:petRates[i],load:group===2?[1,2,3,5,10,Infinity][i]:0
})));
const warBeasts=[
  ['戰狼',500,100,80,80,130,['狼牙突襲'],['嗜血追獵'],'撲擊流血，對殘血敵人增傷'],
  ['鐵甲犀牛',1000,300,70,250,80,['大地衝撞','震地怒吼'],['鋼鐵壁壘','守護本能'],'衝撞、嘲諷小怪，主人瀕危時給盾'],
  ['雷霆獵豹',2000,120,150,80,200,['雷光閃襲','雷霆連鎖','極速獵殺'],['靜電累積','雷霆共鳴'],'移動蓄電、連鎖雷擊，主人攻速提升'],
  ['烈焰獅王',5000,200,200,150,150,['烈焰吐息','焚天怒吼','煉獄火海'],['灼熱領域','引燃','百獸之王'],'近身灼燒、火海，主人攻擊提升'],
  ['幽冥戰馬',10000,300,250,200,180,['冥界奔襲','靈魂踐踏','幽冥護盾','死亡宣判'],['靈魂汲取','幽冥之軀','恐懼光環','冥王庇護'],'擊殺聚盾、緩速、閃避，機率以 1 HP 存活'],
  ['蒼穹神龍',30000,500,500,300,250,['神龍吐息','九天雷劫','龍爪裂空','天龍降世','萬龍朝宗'],['真龍威壓','龍鱗護體','龍血沸騰','神龍賜福','龍魂共鳴'],'雷劫、龍魂追擊，主人攻防提升']
];
export const warpNames={point:'定點傳送',home:'返回電梯',world:'跨世界',friend:'玩家傳送'};
const warpBeasts=[
  ['幻影白鹿',1000,150,60,['point']],
  ['歸途靈狐',2000,180,45,['home']],
  ['星穹天馬',5000,200,30,['point','home']],
  ['虛空麒麟',10000,250,15,['point','home','world']],
  ['時空鯤鵬',30000,300,5,['point','home','world','friend']]
];
export const mountBook=[
  ...warBeasts.map(([name,price,life,attack,guard,speed,skills,traits,tip],i)=>({id:'w'+i,group:3,i,name,price,life,attack,guard,speed,skills,traits,tip})),
  ...warpBeasts.map(([name,price,speed,cool,ports],i)=>({id:'t'+i,group:4,i,name,price,speed,cool,ports,tip:ports.map(v=>warpNames[v]+(v==='friend'?'（待開放）':'')).join('、')}))
];
export const partnersById=Object.fromEntries([...petBook,...mountBook].map(o=>[o.id,o]));
export const mountCardPrice=1000;
export const gearDisposal=['留在原地','自動出售','送入倉庫','自動拆解'];
export const gearUnlock=[0,2,3,4];
export const gearGold=[1,3,5,10,20,30,50,75,100,150];
export const gearParts=[1,2,3,5,8,12,18,25,35,50];
export const gearGems=[0,0,0,1,2,3,5,8,12,20];
export const petSwitches={get:'拾取物資',open:'開箱',search:'搜索家具',break:'破壞障礙',rooms:'探索室內',equipment:'拾取裝備',fresh:'只撿未收藏',transport:'搬運家具'};
export const partnerHint='商店「夥伴」可買三類寵物、助戰或傳送坐騎。點夥伴圖可放大，再點收合。裝備頁每類寵物各帶一隻、坐騎共一隻。先鎖定要保留的裝備。電梯工作台能出售或拆解，安全層鐵匠和交易市場能批售裝備與物資。坐騎可下騎助戰或傳送到已探索的都市，陣亡要用坐騎復活卡。';
export const petOf=(p,g)=>partnersById[p.partners?.slots[g]];
export const liveBeast=(p,id)=>p.partners?.mounts[id]?.hp>0;
export function mountOf(p){
  const b=p.partners;
  return b && liveBeast(p,b.active)?partnersById[b.active]:null;
}
export const mounted=p=>!!(p.partners?.riding && !p.pack?.riding && !p.legion?.court?.seat && !p.carry && mountOf(p));
export const lockedItem=(p,key)=>!!p.partners?.locks.includes(key);
export const petAllowed=(b,g,key)=>b.mode[g]===0 || b.filters[g].includes(key)===(b.mode[g]===1);
export const mountVitality=(p,m)=>Math.ceil((100+(p.attributes?.base.vit??0)+4*(p.attributes?.spent.vit??0)+2*p.rank)*(m.life??100)/100);
export const partnerSteps=(p)=>mounted(p)?mountOf(p).speed/100:1;
