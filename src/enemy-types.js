// 怪物個體的試玩參數，不改世界難度、掉落或區域生成亂數。
export const hunters={
  boar:{name:'赤鐵戰豬',tip:'橘線亮起，跳過衝鋒',color:'#ff9347',hp:6,speed:69,range:142,wind:.76,rest:1.24,damage:18,height:34,dash:.36,rush:400,reach:23},
  toad:{name:'毒囊蟾',tip:'離開綠圈，避開落點',color:'#bbfb4e',hp:4,speed:52,range:183,wind:1.08,rest:1.48,damage:13,height:31,radius:37,flight:.56},
  mantis:{name:'裂月螳',tip:'紫鐮鎖定，退開或繞背',color:'#d29aff',hp:5,speed:103,range:73,wind:.59,rest:.94,damage:16,height:83,reach:86}
};
export const hunterType=m=>Object.hasOwn(hunters,m.kind)?hunters[m.kind]:null;
export function asHunter(m,kind) {
  const {hp}=hunters[kind];
  return {...m,kind,hp,max:hp,aimX:m.x,dash:0,burst:0};
}

// 沿用已抽好的世界、區域與房間順序，替換部分小怪，不增加怪物總數。
const entrancePacks=[['boar','toad','mantis'],['mantis','boar','toad'],['toad','mantis','boar']];
const localPacks=['toad','mantis','mantis','boar','toad'];
export function populateHunters(f,region) {
  if(f.tutorial) return;
  const order=entrancePacks[f.theme];
  const indices=[1,4];
  indices.forEach((i,j)=>f.enemies[i]=asHunter(f.enemies[i],order[(region-1+j)%order.length]));
  for(const [i,z] of f.zones.entries()) {
    const street=f.enemies.findIndex(m=>m.kind==='runner' && m.x>=z.left && m.x<z.right);
    const room=f.rooms[i+1];
    if(i%2===0 && street>=0) f.enemies[street]=asHunter(f.enemies[street],localPacks[z.kind]);
    else room.enemies[0]=asHunter(room.enemies[0],localPacks[z.kind]);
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
