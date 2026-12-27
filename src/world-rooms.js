import { asHunter } from './enemy-types.js';
import { voyageSpec, validTicket } from './voyage.js';

// 第一條岔路必定在路障之前。色彩、步驟與產量暫供試玩。
export const worldRooms={
  market:{name:'地下貨倉',color:'#ffbc65',kind:4,stock:'food',actions:['翻找貨架','打開食品庫'],hint:'左架找倉庫鑰匙，右邊領取庫存。',shops:['超市後廚','罐頭貨架','物流室','冷藏櫃','員工餐廳']},
  warehouse:{name:'急凍機房',color:'#89eaff',kind:3,stock:'gear',actions:['啟動除霜機','取出冰封食材'],hint:'啟動左側除霜機，等冰層融化再去右邊取魚和肉。',shops:['製冰室','凍品間','理貨台','冷媒站','保鮮庫']},
  twilight:{name:'熄燈商廊',color:'#e4a9ff',kind:2,stock:'gem',actions:['點亮引路燈','換取秘藏 · 零件 −2'],hint:'點亮左側引路燈，找隱藏商人。帶 2 零件可交易一次。',shops:['舊影城','燈具行','霓虹舞廳','暗巷','星光百貨']},
  outbreak:{name:'求救訊號',color:'#ff8875',kind:4,stock:'herb',actions:['敲門引開屍潮','救出倖存者'],hint:'左側引開屍潮，清除追兵後到右側接人，再帶回電梯。'},
  fallout:{name:'地下實驗室',color:'#bbf66d',kind:3,stock:'gem',actions:['穿上防輻射服','封存突變樣本'],hint:'左側防輻射服本層減少輻射，清除變異生物後到右側取樣。'},
  frost:{name:'冰封暖站',color:'#bbecff',kind:0,stock:'wood',actions:['點燃暖爐','取出冰封寶物'],hint:'暖爐可抵禦失溫。等冰層融化後到右側取寶。暴風雪時避免遠行。'},
  flood:{name:'沉船甲板',color:'#65e8ff',kind:3,stock:'gear',actions:['啟動供氧閥','打撈沉船箱'],hint:'連按跳躍浮出水面，向下潛。左側開閥可換氣，再潛到右側。'},
  dunes:{name:'綠洲遺跡',color:'#ffda8d',kind:1,stock:'water',actions:['汲取綠洲泉水','灌注古代祭壇'],hint:'沙塵暴時進室內。左側綠洲補水，再將泉水灌入右側遺跡。'},
  harvest:{name:'循環溫床',color:'#9af498',kind:0,stock:'food',actions:['開啟灌溉','採收溫室作物'],hint:'開啟左側水閘，等作物成熟再前往右側採收。'},
  orbit:{name:'觀測穹頂',color:'#82f0ed',kind:2,stock:'gear',actions:['校準望遠鏡','接收星圖'],hint:'在亮起的鏡頭按 E，8 秒內跑到另一端接收星圖，逾時可重來。完成後家園夜空會出現流星。'},
  relic:{name:'雙星祭室',color:'#ffd887',kind:2,stock:'gem',actions:['校準第一星盤','校準第二星盤','領取星藏'],hint:'依照星盤亮起的順序校準，在倒數結束前領取星藏，超時須重來。'}
};
export const inWorldRoom=f=>!!f.exploration && !f.tutorial && f.room===f.exploration.room;
export const diving=f=>inWorldRoom(f) && f.world.id==='flood';
export function routePosition(f,index=f.exploration.step) {
  const v=f.exploration,room=f.rooms[v.room];
  const sign=['relic','orbit'].includes(f.world.id) && v.seed%2?1:-1;
  return room.center+sign*(index%2?-1:1)*(f.world.id==='outbreak'?133:193);
}
export function furnishExpedition(f,monster,base) {
  const id=f.world.id,w=worldRooms[id],v=f.exploration;
  v.step=0;v.timer=0;v.room=f.rooms.length;
  if(f.disaster?.city) v.room=f.disaster.city.annex;
  else {
    const x=600+v.seed%23;
    const room={center:x,left:x-350,right:x+350,name:w.name,stair:'下樓',kind:w.kind,
      visited:false,objects:[],enemies:[],loot:[],blocks:[],ledges:[],sites:[{type:'exit',x}]};
    f.sites.unshift({type:'enter',x,to:v.room});
    f.rooms.push(room);
    if(id==='flood') room.ledges.push({x:x-97,h:102,w:82},{x:x+105,h:112,w:72});
    if(id==='fallout') {
      for(const [dx,kind] of [[-280,'toad'],[275,'mantis']]) {
        const mutant=asHunter(monster(x+dx),kind);
        mutant.mutant=true;
        mutant.hp=mutant.max*=2;
        room.enemies.push(mutant);
      }
    }
  }
  // 同一地圖升階，每區固定多一份散落物。現有箱子和幸運加成仍獨立結算。
  for(const [i,z] of f.zones.entries()) {
    if(w.shops) {
      z.name=w.shops[z.kind];
      f.rooms[i+1].name=z.name+(f.rooms[i+1].stair==='下樓'?'地庫':'閣樓');
    }
    const stock=id==='market'?['food','food','water']:[w.stock,'gear','wood','gem'];
    for(let j=0;j<v.richness;j++) {
      f.loot.push({x:z.left+90+(j*113+v.seed%47)%900,y:base,type:stock[j%stock.length]});
    }
  }
  for(const a of [f,...f.rooms]) {
    if(id==='harvest') a.enemies=[];
    for(const m of a.enemies) if(m.kind!=='king') m.hp=m.max=Math.ceil(m.max*(1+v.tier*.35));
  }
  if(id==='harvest') f.events=f.events.map(e=>e===1?0:e);
}
export function validExploration(f,profile) {
  const v=f.exploration;
  if(v===undefined) return true;
  if(!validTicket(v) || !profile || !Object.hasOwn(worldRooms,profile.id)) return false;
  const spec=voyageSpec(v,profile);
  for(const key of Object.keys(spec)) if(JSON.stringify(spec[key])!==JSON.stringify(v[key])) return false;
  if(v.districts!==f.zones.length || v.room!==v.districts+1 || f.rooms.length!==v.room+1+Number(!!f.rift) ||
     v.stay!==f.stay.required || (f.limit!==v.limit && !(profile.overload && f.disaster?.boss!=='sealed' && f.limit===v.limit-profile.overload))) return false;
  const r=f.rooms[v.room],w=worldRooms[profile.id];
  if(profile.id==='outbreak'?f.disaster?.city?.annex!==v.room:r.center!==600+v.seed%23 || r.name!==w.name) return false;
  return f.sites.some(o=>o.type==='enter' && o.to===v.room && o.x===r.center) &&
    r.sites.some(o=>o.type==='exit' && o.x===r.center) &&
    Number.isInteger(v.step) && v.step>=0 && v.step<=w.actions.length && (!v.step || r.visited) &&
    Number.isFinite(v.timer) && v.timer>=0 && v.timer<=12 &&
    (profile.id!=='orbit' || (v.step===1)===(v.timer>0)) &&
    (!v.timer || (profile.id==='orbit'?v.step===1 && v.timer<=8:profile.id==='relic'?v.step===1 || v.step===2:v.step===1 && ['warehouse','frost','harvest'].includes(profile.id)));
}
