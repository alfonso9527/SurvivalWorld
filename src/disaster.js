import { productiveResidents } from './resident-care.js';
import { deliverStock } from './warehouse.js';
import { shiftOutpost } from './outpost.js';
import { nextFloorNumber } from './floor-log.js';
import { diving, routePosition } from './world-rooms.js';
import { squall } from './voyage.js';
import { commissionPack, questMark } from './quest-record.js';
import { havenNumber, havenProfile } from './haven-data.js';
import { ageMeals } from './expiry.js';
import { afflict } from './health.js';
import { autoUtilities } from './grid.js';
import { agePantry } from './pantry.js';
import { advanceFarm } from './farm.js';
import { finishFieldStep } from './field-progress.js';
import { bestiary } from './enemy-types.js';
import { disasterOf, encounters, signalPositions, fieldRule } from './disaster-data.js';
import { canNavigate, worldById } from './destinations.js';
import { BASE, GATE, monster, LENGTH } from './data.js';
import { inside, near, obstacles } from './physics.js';
import { worldFrontier } from './world.js';

export function recordVisit(c,id) {
  if(id===havenProfile.id || !worldById(id)) return;
  c.logbook??=[];
  if(!c.logbook.includes(id)) c.logbook.push(id);
}
export function travelBenefits(s,previous,manual) {
  const {elevator:c,home:h,hero:p}=s;
  recordVisit(c,previous);recordVisit(c,s.floor.world.id);
  delete c.target;
  if(s.dead || !manual || p.career.stage!=='play') return;
  advanceFarm(h);
  agePantry(s);
  ageMeals(s);
  autoUtilities(s);
  // 洪水、核污染世界進站時，未淨化的水箱有一份水受污染。密封飲料不受影響。
  if(['flood','fallout'].includes(s.floor.world.id) && c.utilities.tank && !(h.projects??[]).includes('flood') && c.grid.dirtyWater<Number.MAX_SAFE_INTEGER) {
    c.utilities.tank--;c.grid.dirtyWater++;
  }
  const built=h.projects??[];
  if(built.includes('outbreak')) p.kits++;
  if(built.includes('fallout') && c.radar===2) c.power=Math.min(3,c.power+1);
  if(built.includes('frost')) deliverStock(s,'food',1);
  const helpers=productiveResidents(h);
  if(built.includes('dunes') && helpers) deliverStock(s,'food',2);
  if(helpers) deliverStock(s,'gear',1);
  shiftOutpost(h);
}
export function fieldCommand(s,cmd) {
  const {hero:p,elevator:c,home:h,floor:f}=s;
  if(s.dead || s.travel || p.career.stage!=='play' || f.room!==-1 || !inside(p)) return '';
  const [op,key]=cmd.split('-');
  if(op==='course') {
    if(key==='random') {delete c.target;return '恢復隨機穿越';}
    if(havenNumber(nextFloorNumber(s)) || !canNavigate(c,f.world,key,h)) return '';
    c.target=key;
    return '已設定下次主動換樓目標，出發時扣 1 格電力';
  }
  if(cmd==='research' && c.radar!==2) {
    if(commissionPack(s,'radar')) questMark(p,'radar');
    else if((h.research??0)>=(c.radar?3:1)) h.research-=c.radar?3:1;
    else return '';
    c.radar=(c.radar??0)+1;
    finishFieldStep(s,'research');
    if(c.radar===2) c.power=3;
    return c.radar===1?'偵測器上線，地圖可看隱藏規則與訪客':'解鎖重訪，導航電力已充滿';
  }
  if(cmd==='charge' && c.radar===2 && c.power<3 && h.gear>=2) {
    h.gear-=2;c.power++;
    return '導航電力 +1';
  }
  if(op==='project' && disasterOf(key) && h.samples?.[key]>=1 && !h.projects?.includes(key)) {
    h.samples[key]--;
    (h.projects??=[]).push(key);
    return disasterOf(key).project+'已啟用';
  }
  if(cmd==='filter' && f.disaster && !f.disaster.used && h.projects?.includes('flood')) {
    f.disaster.used=true;f.disaster.shield=45;
    return '已備妥淨水，出艙後防護 45 秒';
  }
  return '';
}
// 核心過載只縮短安全期。預留完整的內外圈崩塌時間，不讓紅線瞬移。
function overloadCost(f) {
  const loss=disasterOf(f.world.id)?.overload??0,c=f.world.collapse;
  return f.limit-f.elapsed>c.outer+c.inner+loss?loss:0;
}
export function streetSignals(f) {
  const d=f.disaster;
  if(!d || f.tutorial) return [];
  const w=disasterOf(f.world.id),v=encounters[d.visitor];
  const points=signalPositions(f);
  const names=[!d.linked && w.station,d.linked && !d.met && v.name,d.met && d.boss==='sealed' && '危險訊號'];
  const verbs=['啟動'+w.station,v.action,'挑戰晶冠王'+(overloadCost(f)?' · 時限 −'+w.overload+'秒':'')];
  return names.flatMap((name,i)=>name && points[i]<=worldFrontier(f,LENGTH)?
    [{type:'field',x:points[i],name,action:verbs[i],index:i}]:[]);
}
export const fieldSites=f=>f.room>=0?[]:streetSignals(f);
// 導引與操作共用同一個現場判定。執行時重新查詢，避免舊提示重領或觸發下一站。
export function fieldInteraction(s) {
  const {hero:p,floor:f}=s;
  if(!f.disaster || !f.started || s.dead || s.travel) return null;
  const site=fieldSites(f)[0];
  if(!site) return null;
  const inRange=near(p,site,42);
  const reason=!inRange?'靠近後互動':
    !p.grounded || p.y!==BASE?'落到地面後互動':p.carry?'先放下家具':'';
  return {site,inRange,reason};
}
export function fieldAction(s,o,emit) {
  const {hero:p,floor:f}=s,d=f.disaster,w=disasterOf(f.world.id);
  const target=fieldInteraction(s);
  if(!target || target.reason || target.site.index!==o.index || target.site.x!==o.x) return;
  if(o.index===1 && d.visitor===1 && !p.food) return emit('note','需要 1 份隨身罐頭，可向左找補給');
  const bag=o.index===2?null:(p.salvage??={id:w.id,samples:0,research:0,resident:false});
  if(o.index===0) {
    finishFieldStep(s,'sample');
    d.linked=true;d.shield=Math.max(25,d.shield);d.dose=0;
    bag.samples++;bag.research++;
    emit('bank',w.material+' +1 · 可回電梯入庫，或往右尋找訊號');
  } else if(o.index===1) {
    d.met=true;
    if(d.visitor===0) bag.resident=true;
    if(d.visitor===1) {p.food--;if(p.keep.food) p.keep.food--;bag.samples+=2;}
    if(d.visitor===2) bag.research+=3;
    emit('bank',['居民同行 · 回電梯安置','交易成功 · '+w.material+' +2','研究資料 +3'][d.visitor]);
  } else {
    const cost=overloadCost(f);
    f.limit-=cost;
    d.boss='awake';
    const x=o.x+205,hp=bestiary.king.hp;
    f.enemies.push({...monster(x,true),kind:'king',duel:true,hp,max:hp,challenge:f.n,cycle:0,phase:1,burst:0,aimX:x,alert:true});
    emit('gate',cost?'核心過載 · 完全崩塌提前 '+cost+' 秒':'晶冠王甦醒 · 留意地面的攻擊預警');
  }
}
export function bossPrize(s,m,emit) {
  const d=s.floor.disaster;
  if(!m.duel || m.challenge!==s.floor.n || d?.boss!=='awake') return;
  d.boss='won';
  const p=s.hero;
  p.survivalArt=true;
  const bag=p.salvage??={id:s.floor.world.id,samples:0,research:0,resident:false};
  bag.research+=2;bag.samples+=2;
  emit('bank','取得《荒野求生》 · 危害累積減少四分之一');
}
export function secureSamples(s) {
  const {hero:p,home:h}=s,b=p.salvage;
  if(!b || s.dead || s.floor.room!==-1 || !inside(p)) return 0;
  h.samples??={};
  h.samples[b.id]=(h.samples[b.id]??0)+b.samples;
  h.research=(h.research??0)+b.research;
  if(b.resident) h.residents=(h.residents??0)+1;
  if(b.samples || b.research) finishFieldStep(s,'bank');
  delete p.salvage;
  return b.samples+b.research+Number(b.resident);
}
export function hazardRate(s) {
  const {hero:p,floor:f}=s,d=f.disaster;
  if(!d || f.tutorial || !f.started || inside(p)) return -16;
  if(diving(f)) {
    if(p.y<BASE-85 || f.exploration.step && Math.abs(p.x-routePosition(f,0))<=42) return -35;
    return d.shield>0?-16:12*(f.protectedTrip?.5:1)*(p.survivalArt?.75:1);
  }
  if(f.room>=0 || d.shield>0) return -16;
  const w=disasterOf(f.world.id),moving=Math.abs(p.vx)>20;
  let rate=w.rate;
  if(squall(f)) rate*=1.75;
  if(w.id==='fallout' && f.exploration?.step) rate*=.5;
  if(w.id==='flood' && p.y<BASE-22) return -22;
  if(w.id==='dunes') {
    if(f.ledges.some(l=>near(l,p,l.w/2) && p.y>BASE-l.h+15)) return -12;
    if(moving) rate*=1.7;
  }
  if(w.id==='outbreak') {
    if((!moving || p.assassin?.sp.hush) && !p.swing) return -9;
    if(p.swing) rate*=4;
  }
  if(w.id==='frost' && moving) rate*=.3;
  if(f.protectedTrip) rate*=.5;
  return rate*(fieldRule(f)?.factor??1)*(p.survivalArt?.75:1);
}
export function fieldTick(s,dt,emit) {
  const {floor:f,hero:p}=s,d=f.disaster;
  if(!d || f.tutorial || !f.started) return false;
  const w=disasterOf(f.world.id),before=d.dose;
  d.dose=Math.max(0,before+dt*hazardRate(s));
  if(!inside(p) && (f.room<0 || diving(f))) d.shield=Math.max(0,d.shield-dt);
  if(before<75 && d.dose>=75) emit('note',w.meter+'過高！'+(diving(f)?'連按跳躍浮上水面':w.tip));
  if(d.dose<100) return false;
  if(w.id==='outbreak') {
    d.dose=0;
    for(const x of [p.x-145,p.x+145]) {
      if(x<GATE+50 || x>f.end-25 || obstacles(s).some(b=>Math.abs(b.x-x)<45)) continue;
      f.enemies.push({...monster(x),kind:'cub',undead:true,infectedLook:'frenzied',alert:true});
    }
    emit('gate','聲響引來活屍！');
  } else {
    d.dose=60;
    const loss=Math.min(12,p.hp);
    p.hp-=loss;
    if(p.hp && !f.protectedTrip && w.id==='fallout') afflict(p,'poison',emit);
    if(p.hp && !f.protectedTrip && !p.blood && w.id==='frost') p.condition.ill=true;
    emit('hurt',w.meter+'過高 · 生命 −'+loss,p.x,p.y-26,null,{amount:loss,source:'hurt'});
  }
  return p.hp<=0;
}
