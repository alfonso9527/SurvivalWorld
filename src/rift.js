import { sagePinned } from './divine-combat.js';
import { asHunter } from './enemy-types.js';
import { grantSigil } from './sigil.js';

// 每次開門只讀既有世界種子。三座獵場、精英、掉落與稀有度暫供試玩。
export const riftThemes=[
  {name:'風弦樹海',tone:'#6ff2b9',sky:['#0a2136','#327a78'],mobs:['bat','mantis'],king:'藤冠獵王',danger:'荊棘追蹤'},
  {name:'赤銅天爐',tone:'#ffc273',sky:['#211738','#a14938'],mobs:['boar','mole'],king:'鑄日巨靈',danger:'熔鐵地浪'},
  {name:'月蝕神殿',tone:'#cfadff',sky:['#101335','#694894'],mobs:['toad','bat'],king:'蝕月祭司',danger:'雙月夾擊'}
];
export const riftPads=[[608,60],[746,124],[980,62],[1118,126],[1456,58],[1590,119]];
export const riftLimit=1680;
export const riftMarks=[
  {x:746,h:124,key:1,label:'點亮西塔'},
  {x:1118,h:126,key:2,label:'點亮東塔'},
  {x:1590,h:119,key:4,label:'解開隱星 · 傳說星印'}
];
export const riftHere=f=>f.rift && f.room===f.rift.room?f.rift:null;
export const riftBoss=r=>riftThemes[r.family].king;
export const riftCharged=f=>!!f.rift && (f.rift.mask&3)===3;
export function addRift(f,monster,force) {
  const v=f.exploration;
  if(!v || f.rift || f.n<12 || f.arena || f.tutorial || f.disaster?.city || f.world.id==='harvest' ||
    (force===undefined && f.n!==12 && v.seed%3!==0)) return;
  const family=force??(v.seed>>>8)%3,t=riftThemes[family];
  const x=424,room=f.rooms.length;
  const r=f.rift={family,room,mask:0,open:false,won:false,claimed:false,clock:0,beat:0,aim:0};
  const a={left:266,right:2540,center:x,name:t.name,kind:[0,3,2][family],stair:'裂隙',visited:false,
    sites:[{type:'exit',x}],loot:[],blocks:[],objects:[],enemies:[],
    ledges:riftPads.map(([x,h])=>({x,h,w:124}))};
  for(const [i,kind] of t.mobs.entries()) {
    const m=asHunter(monster(817+i*397),kind);
    m.elite=i+1;m.riftFamily=family;
    m.hp=m.max=Math.ceil(m.max*(2+.85*v.tier));
    a.enemies.push(m);
  }
  f.rooms.push(a);
  f.sites.unshift({type:'enter',to:room,x});
  return r;
}
export function validRift(f) {
  const r=f.rift;
  if(r===undefined) return true;
  if(!r || !f.exploration || f.n<12 || f.disaster?.city || f.world.id==='harvest' ||
    !Number.isInteger(r.room) || r.room!==f.rooms.length-1 || r.room!==f.exploration.room+1 ||
    !Number.isInteger(r.family) || r.family<0 || r.family>=3 ||
    !Number.isInteger(r.mask) || r.mask<0 || r.mask>7 || ![r.open,r.won,r.claimed].every(x=>typeof x==='boolean') ||
    !Number.isFinite(r.clock) || r.clock<0 || r.clock>4 || !Number.isInteger(r.beat) || r.beat<0 || r.beat>2 ||
    !Number.isFinite(r.aim) || r.claimed && !r.won || r.won && !r.open || r.open && !riftCharged(f)) return false;
  const a=f.rooms[r.room];
  if(!a || a.name!==riftThemes[r.family].name || a.center!==424 ||
    !f.sites.some(o=>o.type==='enter' && o.to===r.room && o.x===a.center) ||
    !a.sites.some(o=>o.type==='exit' && o.x===a.center)) return false;
  const units=a.enemies.concat(a.resting??[]).filter(m=>m.elite!==undefined);
  return units.every(m=>m.riftFamily===r.family && [1,2,3].includes(m.elite) && (m.elite===3?m.kind==='king':m.kind===riftThemes[r.family].mobs[m.elite-1])) &&
    new Set(units.map(m=>m.elite)).size===units.length &&
    units.some(m=>m.elite===3)===(r.open && !r.won) && (!r.open || !units.some(m=>m.elite<3));
}
export function riftTarget(s) {
  const p=s.hero,f=s.floor,r=riftHere(f);
  if(!r || f.tutorial || !p.grounded || p.carry) return;
  for(const mark of riftMarks) if(!(r.mask&mark.key) && !r.claimed && (mark.key!==4 || riftCharged(f)) &&
    Math.abs(p.x-mark.x)<=54 && p.y===264-mark.h) return {type:'rift',x:mark.x,action:mark.label,key:mark.key};
  if(p.y!==264) return;
  if(Math.abs(p.x-1310)<=46) return {type:'rift',x:1310,action:r.open?'前往王座':'啟動星門',key:8};
  if(r.open && Math.abs(p.x-1810)<=46) return {type:'rift',x:1810,action:'傳送回雙塔',key:16};
  if(r.won && !r.claimed && Math.abs(p.x-2240)<=54)
    return {type:'rift',x:2240,action:r.mask&4?'拾取傳說星印':'拾取星印 · 不取隱星',key:32};
  if(r.won && Math.abs(p.x-2400)<=46) return {type:'rift',x:2400,action:'傳送回出口',key:64};
}
export function riftAction(s,o,emit,monster,warp) {
  const f=s.floor,p=s.hero,r=riftHere(f),live=riftTarget(s);
  if(!live || live.key!==o.key || live.x!==o.x) return;
  const a=f.rooms[r.room];
  if(o.key<=4) {
    r.mask|=o.key;
    emit('bank',o.key===4?'隱星已入手 · 寶匣升為傳說':riftCharged(f)?'雙塔共鳴！星門右上方出現隱星':'雙塔已亮一座，尋找另一座');
    return;
  }
  if(o.key===32) {
    const msg=grantSigil(p,f.exploration.seed,r.family,r.mask&4);
    if(!msg) return emit('note','星印已滿 · 在裝備分解備用星印再來');
    r.claimed=true;emit('bank',msg);return;
  }
  if(o.key===8 && !r.open) {
    if(!riftCharged(f)) return emit('note','先跳上雙塔，站穩按 E 點亮兩座燈');
    if(a.enemies.some(m=>m.elite)) return emit('note','先消滅雙塔精英');
    const m=monster(2190,true);
    m.kind='king';m.elite=3;m.riftFamily=r.family;m.hp=m.max=54*(1+f.exploration.tier)**2;
    a.enemies.push(m);r.open=true;r.clock=3;r.beat=r.family;
  }
  warp(p,o.key===8?1880:o.key===16?1364:a.center);
  emit('place',o.key===8?riftBoss(r):o.key===16?'雙塔 · 留意右上方的隱星':'按 E 回到主街');
}
export function riftGoal(f,p) {
  const r=riftHere(f);
  if(!r) return '';
  const a=f.rooms[r.room],elite=a.enemies.find(m=>m.elite && m.elite<3);
  const goal=(x,text)=>(p.x>x+46?'← ':p.x<x-46?'→ ':'')+text;
  if(r.claimed) return goal(p.x>riftLimit?2400:424,'撤回出口 · E');
  if(!riftCharged(f)) {
    const m=riftMarks[r.mask&1?1:0];
    return goal(m.x,m.label+' · 跳上高台按 E');
  }
  if(elite) return goal(elite.x,'消滅雙塔精英');
  if(r.won) return goal(2240,'開啟星印寶匣'+(r.mask&4?' · 傳說':' · 可先回頭尋星'));
  if(p.x<riftLimit) return !(r.mask&4) && p.x>1370?goal(1590,'隱星 · 登上高台按 E'):goal(1310,'星門 E · 右上藏有隱星');
  return r.clock<=1?['移開！避開鎖定區','跳起躲地浪！','站在雙月之間！'][r.beat]:goal(2190,riftBoss(r)+' · 留意地面預警');
}
// 預警和傷害共用同一組範圍。保留職業免疫、閃避、護盾和受傷後的無敵時間。
export function riftZones(r) {
  if(r.beat===1) return [[r.aim,168]];
  if(r.beat===2) return [[r.aim-92,56],[r.aim+92,56]];
  return [[r.aim,58]];
}
export function riftTick(s,dt,hit,emit) {
  const f=s.floor,r=riftHere(f),p=s.hero;
  if(!r || !r.open || r.won || f.tutorial || p.x<riftLimit) return;
  const m=f.rooms[r.room].enemies.find(o=>o.elite===3 && o.hp>0);
  if(!m || m.ice>0 && sagePinned(p,m)) return;
  if(r.clock>1 && r.clock-dt<=1) {
    r.aim=p.x;
    emit('gate',['移開！避開鎖定區','跳起躲地浪！','站在雙月之間！'][r.beat]);
  }
  r.clock=Math.max(0,r.clock-dt);
  if(r.clock) return;
  if(riftZones(r).some(([x,half])=>Math.abs(p.x-x)<=half) && (r.beat!==1 || p.y>230)) hit(s,m,13,emit,true);
  r.clock=3.2;r.beat=(r.beat+1)%3;
}
