import { occupiedSlots, rackCapacity } from './warehouse.js';
import { signalFiles, signalPhases, signalPaths, signalGifts, signalNames, signalRoutes, signalJobs, firstSignals } from './anomaly-data.js';
import { inside } from './physics.js';
import { monster, BASE } from './data.js';
import { worn, deviceLife } from './grid.js';
import { homeDevices } from './domestic-data.js';
import { nextFloorNumber } from './floor-log.js';
import { havenNumber } from './haven-data.js';

// 訊號只跟著這座電梯。使用已抽好的樓層種子，不消耗世界、戰鬥與幸運亂數。
export const newRadio=()=>({heart:false,next:null,live:null,log:[]});
export const newSignal=(n,id,phase)=>({n,id,phase,state:phase==='leave'?'open':'wait',time:0,index:0});
const radioFloor=n=>Number.isSafeInteger(n) && n>=12 && !havenNumber(n);
export function validRadio(r) {
  if(r===undefined) return true;
  const file=id=>typeof id==='string' && Object.hasOwn(signalFiles,id);
  if(!r || Array.isArray(r) || typeof r.heart!=='boolean' || !Array.isArray(r.log) || r.log.length>8 ||
    !r.log.every(o=>o && file(o.id) && radioFloor(o.n) && typeof o.text==='string' && o.text.length<=160)) return false;
  if(r.next!==null && (!r.next || !['hunt','crown','warning'].includes(r.next.id) ||
    !Number.isSafeInteger(r.next.due) || r.next.due<13)) return false;
  const e=r.live;
  if(e===null) return true;
  if(!e || !file(e.id) || !radioFloor(e.n) || typeof e.phase!=='string' || !Object.hasOwn(signalPhases,e.phase) ||
    !Number.isFinite(e.time) || e.time<0 || e.time>13 || !Number.isSafeInteger(e.index) || e.index<0 ||
    (r.heart && e.id==='heart')) return false;
  if(e.state==='path' || e.state==='found') {
    const path=signalPaths[e.id];
    return !!path && (e.state==='path'?e.index<path.length:e.index===path.length);
  }
  if(e.index) return false;
  if(e.state==='bond') return e.id==='heart';
  if(e.state==='fight' || e.state==='won') return signalRoutes[e.id].some(([k])=>k==='fight');
  return e.state==='wait' || e.state==='open';
}
export function tuneRadio(s) {
  const n=nextFloorNumber(s),d=s.destination;
  if(!d || d.returnFloor!==undefined || n<12 || s.hero.career.stage!=='play' || s.floor.arena) return;
  const r=s.elevator.radio??=newRadio();
  r.live=null;
  if(havenNumber(n)) return;
  if(r.next && r.next.due<=n) {
    r.live=newSignal(n,r.next.id,'leave');r.next=null;
    return;
  }
  let v=(d.seed^Math.imul(n,0x9e3779b1))>>>0;
  v=Math.imul(v^(v>>>16),0x7feb352d)>>>0;
  v=(v^(v>>>15))>>>0;
  if(v%100>=40) return;
  const pool=firstSignals.filter(k=>!(r.heart && k==='heart') && !(r.next && (k==='rescue'||k==='future')) && k!==r.log[0]?.id);
  const id=pool[(v>>>12)%pool.length];
  r.live=newSignal(n,id,Object.keys(signalPhases)[(v>>>9)%4]);
}
export function currentSignal(s) {
  const e=s.elevator.radio?.live;
  if(e && e.state!=='wait' && e.n===s.floor.n && !s.travel && !s.dead && !s.duel && !s.floor.arena &&
    !s.floor.tutorial && s.hero.career.stage==='play') return e;
}
export const radioAboard=s=>s.floor.room===-1 && !s.hero.guild && inside(s.hero);
export const signalPoint=e=>e?.state==='path'?signalPaths[e.id][e.index]:null;
export function radioTravel(s,emit) {
  const e=s.elevator.radio?.live;
  if(e?.phase==='shaft' && e.state==='wait' && !s.destination?.returnFloor && s.travel<=.72) {
    e.state='open';emit('gate','井道截獲訊號 · '+signalFiles[e.id][0]);
  }
}
export function radioArrival(s,fresh,emit) {
  const c=s.elevator,r=c.radio;
  if(!r) return;
  if(fresh && r.heart) c.door=Math.min(100,c.door+8);
  const e=currentSignal(s);
  if(e) emit('gate','異常訊號 · '+signalFiles[e.id][0]+' · Y 查看');
}
export function radioStep(s,dt,emit) {
  const e=s.elevator.radio?.live,p=s.hero;
  if(!e || s.duel || s.dead || s.travel || s.floor.n!==e.n || s.floor.tutorial || s.floor.arena ||
    p.career.stage!=='play' || p.guild) return;
  const aboard=radioAboard(s);
  if(e.state==='wait') {
    if(e.phase==='idle'? !aboard : e.phase!=='away' || aboard || !s.floor.started) return;
    e.time=Math.min(12,e.time+dt);
    if(e.time+1e-8<(e.phase==='idle'?12:8)) return;
    e.state='open';emit('gate','異常訊號 · '+signalFiles[e.id][0]+(aboard?' · Y 查看':' · 回艙處理'));
  } else if(e.state==='path' && aboard && Math.abs(p.x-signalPoint(e))<=17 && p.grounded &&
    Math.abs(p.y-BASE)<6 && !p.carry) {
    if(++e.index===signalPaths[e.id].length) {
      e.state='found';emit('bank','接點已連通 · Y 完成事件');
    } else emit('gate','接點亮起 · 前往下一道光柱');
  } else if(e.state==='fight' && !s.floor.enemies.some(m=>m.radioAt===e.n && m.hp>0)) {
    e.state='won';emit('bank','入侵者已清除 · Y 結算');
  }
}
export function signalOptions(s,e) {
  if(!e || !radioAboard(s) || s.hero.carry) return [];
  if(e.state==='bond') return [['accept','確認永久共生','不可逆 · 牆面長出光脈，主動到達新樓修復 8 點門耐久'],['study','停止共生，採樣分離','保留原貌，研究資料 +2']];
  if(e.state==='won' || e.state==='found') return [['claim','完成事件',e.state==='won'?'回收晶石 +3':signalNames(signalGifts[e.id][1])]];
  if(e.state==='fight' || e.state==='path') return [];
  const list=signalRoutes[e.id].filter(([k])=>k!=='chip' || !s.floor.started);
  const job=signalJobs[e.id];
  if(job && s.hero.career.job===job[0]) list.push(['job',job[1],job[2]]);
  return list;
}
export const signalFood=k=>['save','trade','feed'].includes(k);
const radioFailure='儲存失敗，未扣除物資或改變事件。';
export function signalAction(s,key,write) {
  const a=currentSignal(s);
  if(!a || !radioAboard(s) || s.hero.carry || !(key==='skip' && a.state!=='fight' ||
    signalOptions(s,a).some(([id])=>id===key))) return null;
  const c={...s.elevator,radio:structuredClone(s.elevator.radio)},r=c.radio,e=r.live,h={...s.home};
  const {id,n}=e;
  let f=s.floor,items={},text='',resume=false;
  if(signalFood(key)) {
    if(!(h.food>0)) return {message:'電梯箱需要 1 份罐頭。'};
    h.food--;
  }
  if(key==='trace') {e.state='path';resume=true;text='空手走入艙內光柱，依序點亮接點。';}
  else if(key==='fight') {
    e.state='fight';resume=true;text='入侵者闖進電梯！擊倒後按 Y 領取。';
    const group=id==='hunt'||id==='bridge'?[40,172]:[s.hero.x<104?172:40];
    const foes=group.map(x=>({...monster(x),radioAt:n,alert:true,rest:1.1}));
    f={...f,enemies:[...f.enemies,...foes]};
  } else if(key==='feed') {
    e.state='bond';text='它用心跳回應了你。尚未共生，請自行決定。';
  } else {
    if(key==='skip') text='已切斷連線。';
    else if(key==='accept') {r.heart=true;text='共生完成。這座電梯會在你換樓時修復門板。';}
    else if(key==='vent') {
      const old=c.door;
      c.door=Math.max(Math.min(1,old),old-18);
      const unit=c.items.find(o=>Object.hasOwn(homeDevices,o.type) && deviceLife(o)>0);
      if(unit) c.items=c.items.map(o=>{if(o!==unit)return o;const copy={...o};worn(copy);return copy;});
      items={gem:2};text='艙門承受了衝擊，耐久 −'+(old-c.door)+(unit?'，一台家電耐久 −1。':'。');
    } else if(key==='trade') {items={gear:3};text='交易窗合上了。';}
    else if(key==='study') {items={research:2};text='紅光逐漸熄滅。';}
    else if(key==='take') {items={food:3};text='口糧還在保鮮期內。';}
    else if(key==='scrap') {items={gem:2};text='匣底的晶石還在發光。';}
    else if(key==='sell') {items={gear:2};text='頻道已關閉。';}
    else if(key==='welcome') {items={residents:1,research:3};text='少女成為家園的一員。';}
    else if(key==='part') {items={gem:5};text='她留下徽章，踏上歸途。';}
    else if(key==='chip') {items={gem:4};text='晶片背面刻著你的名字。';}
    else if(id==='future') {
      r.next={id:'warning',due:n+1};text='下個新普通樓層，記得先看錄音再開門。';
      if(key==='job') items={research:1};
    } else if(id==='rescue') {
      r.next={id:'hunt',due:n+2};text='你替她藏起徽章。追兵可能在兩層後趕到。';
    } else {
      if(e.state==='won') {text='入侵者已清除。';items={gem:3};}
      else [text,items]=signalGifts[id];
      if(id==='hunt') {r.next={id:'crown',due:n+3};text+='三層後接收回信。';}
    }
    for(const [k,v] of Object.entries(items)) {
      const total=(h[k]??0)+v;
      if(!Number.isSafeInteger(total)) return {message:'電梯箱容量不足，請整理後再試。'};
      h[k]=total;
    }
    if(occupiedSlots(h)>rackCapacity(h))return {message:'倉庫空間不足，請整理後再試。'};
    if(Object.keys(items).length) text+=' '+signalNames(items);
    r.log.unshift({id,n,text});r.log.length=Math.min(8,r.log.length);r.live=null;
  }
  if(!write({...s,elevator:c,home:h,floor:f})) return {message:radioFailure};
  s.elevator=c;s.home=h;
  if(f!==s.floor) s.floor.enemies=f.enemies;
  return {message:text,resume,done:!r.live};
}
