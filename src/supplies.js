import { coopGain } from './coop-hooks.js';
// 即食補給的份量與回復量為試玩值。箱子是搬運物，拆封後才成為可食用的庫存。
export const snacks={
  noodles:{mood:4,name:'泡麵',full:36,drink:0},
  sandwich:{mood:5,name:'三明治',full:30,drink:0},
  burger:{mood:10,name:'漢堡',full:45,drink:0},
  cola:{mood:6,name:'可樂',beverage:true,full:5,drink:32},
  riceball:{mood:3,name:'飯糰',full:24,drink:0},
  hotdog:{mood:6,name:'熱狗',full:28,drink:0},
  juice:{mood:5,name:'果汁',beverage:true,full:8,drink:30},
  sports:{mood:2,name:'運動飲料',beverage:true,full:0,drink:40}
};
const snackIds=Object.keys(snacks);
export const snackSlots=()=>Object.fromEntries(snackIds.map(id=>[id,0]));
export const caseSize=3;
export const supplyCases=Object.fromEntries(snackIds.map(id=>[id+'Case',{name:snacks[id].name+'箱',w:32,h:28,foodId:id}]));
export const isSupplyCase=o=>!!o && Object.hasOwn(supplyCases,o.type);

// 只在建立樓層時放置。主街前段固定有四種箱裝，支線依位置輪替，不消耗地圖亂數。
export function scatterSupplies(f,base) {
  const add=(a,id,x,tag)=>a.objects.push({type:id+'Case',x,id:f.n+'-補給-'+tag});
  for(const [i,x] of [501,762,1200,1360].entries()) add(f,snackIds[i],x,i);
  for(const [i,x] of [248,f.n>=2 && !f.disaster?.city?405:425,855,1110].entries()) {
    f.loot.push({type:snackIds[(f.n+i)%4],x,y:base});
    f.loot.push({type:snackIds[4+(f.n+i)%4],x:f.zones[i].left+165,y:base});
  }
  for(const [i,r] of f.rooms.entries()) {
    const j=(f.n+i)%snackIds.length;
    add(r,snackIds[j],r.center+88,'室'+i);
    r.loot.push({type:snackIds[(j+4)%snackIds.length],x:r.center-38,y:base});
  }
}
export function unloadCase(p,h) {
  if(!isSupplyCase(p.carry)) return false;
  const id=supplyCases[p.carry.type].foodId;
  if(!Number.isSafeInteger(h[id]+caseSize)) return false;
  h[id]+=caseSize;coopGain(p,id,caseSize);
  p.carry=null;
  return true;
}
export function upgradeSnacks(s) {
  if(!s?.hero || !s.home) return;
  for(const bag of [s.hero,s.home]) for(const id of snackIds) if(bag[id]===undefined) bag[id]=0;
}
