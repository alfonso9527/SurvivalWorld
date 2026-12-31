import { restoreScene } from './stop-storage.js';
import { atHaven } from './haven-data.js';
import { atPort, portGate } from './plaza-data.js';
import { BASE, GATE, monster } from './data.js';
import { regroupPack } from './contract.js';
import { deposit } from './workshop.js';
import { adamHP, adamMoves, adamName, adamHeal, adjustAdamWait } from './adam-data.js';

// 連線、序號與待送傷害不進存檔，也不讓試演共用。
export const adamSessions=new WeakMap();
export const metroNames=['倖存者營地','廢棄住宅區','荒廢商業街','地下鐵路','感染醫院','軍事封鎖區','生化工業區','地下研究所','變異繁殖場','禁忌實驗中心','病毒原點'];
export const metroGate=portGate+326;
export const metroZone=f=>f?.room>=0 && f.rooms?.[f.room]?.sector!==undefined?f.rooms[f.room]:null;
export const metroBeacon=z=>3+z.sector*.5;
export const metroBoss=z=>z?.enemies.find(m=>m.adam);
export const metroSquad=['灰雀','衛川','冬青'];
export const metroAwake=()=>({hp:adamHP,last:0,until:0,cycle:1,score:{},bots:[1500,1900,1300],news:[]});
export function metroNews(b,text) {
  b.news.push(text);
  if(b.news.length>10) b.news.shift();
}
export function metroDiscovery(s,emit) {
  const c=s.elevator,p=s.hero,f=s.floor;
  // 舊版只有到站圖鑑不能證明曾經出艙，保留的街道探索距離則可補發座標。
  const arrived=atPort(p) && !c.guildChat;
  if(arrived) c.guildChat=true;
  if(c.metropolis) return;
  const visited=arrived && s.itinerary?.stops.some(stop=>stop.world.id==='outbreak' && restoreScene(stop)?.seen>GATE+10);
  if(visited || f.world.id==='outbreak' && !f.tutorial && f.started && (f.seen>GATE+10 || f.room<0 && p.x>GATE+10)) {
    c.metropolis=metroAwake();
    emit('bank','座標已記錄 · 公會四樓可前往末日都市');
  }
}
// 脫戰只補上超過 60 秒的實際時間；同一區間不會在重新載入時重算。
export function metroClock(b,now) {
  if(b.online) return;
  if(b.until) {
    adjustAdamWait(b);
    if(now<b.until) return;
    const {cycle,first,news}=b;
    delete b.engaged;delete b.lastHit;
    Object.assign(b,metroAwake(),{cycle:cycle+1,first,news});
    metroNews(b,'世界警報 · 亞當已在病毒原點重生');
  } else if(b.hp<adamHP && now>b.last+60000) {
    b.hp=adamHeal(b.hp,(now-b.last-60000)/1000);
    b.last=now-60000;
  }
}
export function metroUnit(b,x=1030) {
  return {...monster(x,true),kind:'king',adam:true,name:adamName,hp:b.hp,max:adamHP,rest:2.3,turn:0,stage:0};
}
export function metroMob(z,i,spawn=false) {
  const tier=Math.max(0,z.sector-1),heavy=i%4===2,look=['ordinary','frenzied','heavy','guard'][i%4];
  const hp=(heavy?100:42)*(1+tier)**2;
  const x=spawn?Math.min(z.right-50,Math.max(450,i)):785+i*183;
  return {...monster(x,heavy),kind:heavy?'ape':'cub',undead:true,infectedLook:look,slot:i,tier,
    max:hp,hp,attack:Math.round(7+tier*4+(heavy?14:0)),speed:64+tier*6+(look==='frenzied'?51:0),
    rest:.65,origin:x};
}
function metroPlace(s,x) {
  const p=s.hero;
  Object.assign(p,{x,y:BASE,vx:0,vy:0,grounded:true,swing:0,jumpBuffer:0,dir:1});
  regroupPack(p);
}
function metroClear(s) {
  const a=s.hero.legion;
  if(metroZone(s.floor)){
    if(a)a.souls=a.souls.filter(o=>o.d.grade===3 || o.floor!==s.floor.n || o.room!==s.floor.room);
    s.floor.rooms.pop();s.floor.room=-1;
  }
}
export function metroLeave(s,home=true) {
  if(!metroZone(s.floor)) return false;
  metroClear(s);metroPlace(s,140);
  if(home) deposit(s);
  return true;
}
export function metroRoute(s,index,now=Date.now(),fromMount=false) {
  const {hero:p,floor:f,elevator:c}=s,b=c.metropolis,prev=metroZone(f);
  if(!b || !atHaven(f) && !fromMount && !prev || !f.started || s.travel || s.dead || s.duel || p.carry || !p.grounded ||
    !Number.isInteger(index) || index<0 || index>=metroNames.length) return false;
  if(fromMount){
    if(index>(p.metroChart??0))return false;
  }else if(prev) {
    const step=metroTarget(s);
    if(!step || step.dest!==index) return false;
  } else if(!atPort(p) || index>(p.metroChart??0) || f.room!==-1) return false;
  metroClear(s);delete p.guild;c.guildChat=true;
  const core=index===10,back=prev && index<prev.sector;
  const z={sector:index,kind:index%3,name:metroNames[index],left:372,right:core?1510:index?2330:1320,
    center:570,stair:'街區',visited:true,ledges:[],objects:[],blocks:[],loot:[],sites:[],enemies:[],age:0,signal:0,
    squad:[],volley:2.8,spawn:{},active:false};
  if(!core) {
    const heights=[55,112,112,60,96,143,89,52,116,116,58];
    for(let j=0;j<(index?11:4);j++) {
      const h=!j || j===10?55:heights[(j+index*3)%heights.length];
      z.ledges.push({x:678+j*139,w:136-(index+j)%3*9,h});
    }
    if(index) for(let j=0;j<5+Math.floor(index/3);j++) z.enemies.push(metroMob(z,j));
  } else {
    z.ledges=[{x:570,h:58,w:130},{x:1320,h:58,w:130}];
    metroClock(b,now);
    if(b.hp>0) z.enemies.push(metroUnit(b));
    z.squad=metroSquad.map((_,i)=>({x:719+i*108,y:BASE}));
  }
  p.metroChart=Math.max(p.metroChart??0,index);
  if(!atHaven(f))z.warp=true;
  f.room=f.rooms.length;f.rooms.push(z);
  metroPlace(s,back?z.right-171:core?682:545);
  if(back) p.dir=-1;
  return true;
}
export function metroTarget(s) {
  const p=s.hero,z=metroZone(s.floor);
  if(!z || !p.grounded || p.y!==BASE || z.signal>0) return;
  const dest=z.sector && p.x<=498?z.sector-1:z.sector<10 && p.x>=z.right-123?z.sector+1:null;
  if(dest!=null) return {dest,label:(dest>z.sector?'深入':'返回')+' · '+metroNames[dest]};
}
export function metroRecall(s) {
  const z=metroZone(s.floor);
  if(!z || s.dead || s.travel) return;
  z.signal=z.signal?0:metroBeacon(z);
}
export function metroRanking(b) {
  return Object.entries(b.score).sort((a,c)=>c[1]-a[1]).map(([id,damage])=>({
    id,damage,name:id[0]==='p'?(b.online?'旅人 ':'倖存者 ')+id.slice(1):metroSquad[Number(id.slice(1))]
  }));
}
export function validMetro(s) {
  const c=s.elevator,p=s.hero,f=s.floor,b=c?.metropolis,z=metroZone(f);
  const nat=n=>Number.isSafeInteger(n) && n>=0;
  if(c?.adamReceipt!==undefined && !nat(c.adamReceipt)) return false;
  if(b?.legacySoul!==undefined && !nat(b.legacySoul)) return false;
  if(b?.online!==undefined && b.online!==true) return false;
  if(c?.guildChat!==undefined && c.guildChat!==true) return false;
  if(p.metroChart!==undefined && (!b || !nat(p.metroChart) || p.metroChart>10)) return false;
  if([p.metroMvp,p.godSlayer].some(value=>value!==undefined && value!==true)) return false;
  if(b!==undefined) {
    if(!b || !Number.isFinite(b.hp) || b.hp<0 || b.hp>adamHP || !nat(b.last) || !nat(b.until) ||
      [b.first,b.lastHit].some(v=>v!==undefined && (typeof v!=='string' || v.length>64)) ||
      b.engaged!==undefined && b.engaged!==true || !nat(b.cycle) || !b.cycle || (b.hp===0)!==!!b.until || !b.score || Array.isArray(b.score) || typeof b.score!=='object' ||
      !Object.entries(b.score).every(([id,n])=>/^(p[1-9]\d*|b[0-2])$/.test(id) && Number.isFinite(n) && n>0) ||
      !Array.isArray(b.news) || b.news.length>10 || !b.news.every(v=>typeof v==='string' && v.length<=160) ||
      !Array.isArray(b.bots) || b.bots.length!==3 || !b.bots.every(v=>Number.isFinite(v) && v>=0 && v<=1900)) return false;
  }
  if(!z) return !f.rooms?.some?.(r=>r?.sector!==undefined || r?.enemies?.some?.(o=>o?.adam)) &&
    !f.enemies?.some?.(o=>o?.adam);
  if(!b || (!atHaven(f) && (z.warp!==true || !p.partners || f.tutorial || f.arena)) || !f.started || p.guild || !c.guildChat ||
    s.dead || s.travel || p.carry || f.rooms.length!==f.room+1 || f.rooms.slice(0,-1).some(r=>r?.sector!==undefined || r?.enemies?.some?.(o=>o?.adam)) ||
    !nat(z.sector) || !(p.metroChart>=z.sector) || z.name!==metroNames[z.sector] || z.left!==372 ||
    z.right!==(z.sector===10?1510:z.sector?2330:1320) || !Number.isFinite(z.age) || z.age<0 ||
    !Number.isFinite(z.signal) || z.signal<0 || z.signal>metroBeacon(z) || !Array.isArray(z.enemies) || !z.spawn ||
    !Number.isFinite(z.volley) || typeof z.active!=='boolean' || !Array.isArray(z.squad) || z.squad.length!==(z.sector===10?3:0) ||
    z.squad.some(o=>!Number.isFinite(o?.x) || o.y!==BASE)) return false;
  if(typeof z.spawn!=='object' || Array.isArray(z.spawn) || !Object.values(z.spawn).every(Number.isFinite) ||
    z.enemies.some(m=>!m || !m.adam && (!m.undead || !nat(m.slot) || !nat(m.tier) ||
    ![m.speed,m.origin,m.attack].every(Number.isFinite)))) return false;
  const bosses=z.enemies.filter(m=>m?.adam);
  if(bosses.length!==Number(z.sector===10 && b.hp>0)) return false;
  const m=bosses[0];
  if(m && (m.max<1 || m.max>adamHP || m.hp>m.max || m.hp!==b.hp || m.kind!=='king' || !nat(m.turn) ||
    [m.cast,m.impact].some(k=>k && (!nat(k.index) || !adamMoves[k.index] ||
    ![k.left,k.wind,k.origin,k.aim,k.safe].every(Number.isFinite))))) return false;
  return true;
}
