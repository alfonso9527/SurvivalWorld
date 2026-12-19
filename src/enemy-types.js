// 怪物個體的試玩參數，不改世界難度、掉落或區域生成亂數。
export const hunters={
  boar:{name:'赤鐵戰豬',tip:'橘線亮起，跳過衝鋒',color:'#ff9347',hp:6,speed:69,range:142,wind:.76,rest:1.24,damage:18,height:34,dash:.36,rush:400,reach:23},
  toad:{name:'毒囊蟾',tip:'離開綠圈，避開落點',color:'#bbfb4e',hp:4,speed:52,range:183,wind:1.08,rest:1.48,damage:13,height:31,radius:37,flight:.56},
  bat:{name:'緋翼蝠',tip:'紅翼俯衝，離開紅色箭頭',color:'#ff799f',hp:4,speed:113,range:145,wind:.86,rest:1.16,damage:14,height:39,radius:30,travel:.31},
  mole:{name:'金鑽鼴',tip:'地表碎裂，離開金色裂縫',color:'#ffcb56',hp:5,speed:59,range:134,wind:1.22,rest:1.29,damage:17,height:66,radius:34,travel:.68},
  mantis:{name:'裂月螳',tip:'紫鐮鎖定，退開或繞背',color:'#d29aff',hp:5,speed:103,range:73,wind:.59,rest:.94,damage:16,height:83,reach:86}
};
export const bestiary={
  ...hunters,
  lynx:{name:'霜牙豹',tip:'青牙亮起，退開再反擊',color:'#5afcff',hp:4},
  ape:{name:'紅晶巨猿',tip:'舉拳時跳開，牠能破門',color:'#ff7967',hp:8},
  king:{name:'晶冠王',tip:'首領試作 · 半血後當心晶牢',color:'#ffd66b',hp:56}
};
// 舊檔依原本的追獵或破門行為換上新圖，不重建敵人。
export const beastKind=m=>m.kind==='king'?'king':m.big?'ape':hunterType(m)?m.kind:'lynx';
export const hunterType=m=>Object.hasOwn(hunters,m.kind)?hunters[m.kind]:null;
export function asHunter(m,kind) {
  const {hp}=hunters[kind];
  return {...m,kind,hp,max:hp,aimX:m.x,dash:0,burst:0};
}

// 沿用已抽好的地區與房間順序，不額外消耗亂數或增加怪物總數。
const entrancePacks=[['boar','toad','mantis'],['mantis','boar','toad'],['toad','mantis','boar']];
const localPacks=['toad','mantis','mantis','boar','toad'];
export function populateHunters(f,region) {
  if(f.tutorial) return;
  for(const m of f.enemies.slice(0,5)) m.kind=m.big?'ape':'cub';
  const order=entrancePacks[f.theme];
  const indices=[1,4];
  indices.forEach((i,j)=>f.enemies[i]=asHunter(f.enemies[i],order[(region-1+j)%order.length]));
  for(const [i,z] of f.zones.entries()) {
    const street=f.enemies.findIndex(m=>m.kind==='lynx' && m.x>=z.left && m.x<z.right);
    const room=f.rooms[i+1];
    if(i%2===0 && street>=0) f.enemies[street]=asHunter(f.enemies[street],localPacks[z.kind]);
    else room.enemies[0]=asHunter(room.enemies[0],localPacks[z.kind]);
    const other=i%2===0?room.enemies:f.enemies;
    const slot=i%2===0?0:street;
    if(slot>=0) other[slot]=asHunter(other[slot],(Math.floor(i/2)+f.theme+region)%2?'bat':'mole');
  }
}

export function validHunter(m) {
  const type=hunterType(m);
  if(!type) return true;
  const within=(v,max)=>Number.isFinite(v) && v>=0 && v<=max;
  return !m.big && !m.practice && !m.trial && (m.dir===1 || m.dir===-1) &&
    within(m.wind,type.wind) && within(m.dash,type.dash??0) && within(m.burst,.24) &&
    Number.isFinite(m.aimX) && !(m.wind && m.dash);
}
