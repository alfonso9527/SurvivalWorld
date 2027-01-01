import { coopGain } from './coop-hooks.js';
import { petBundles, petRejects } from './pet-loot.js';
import { addRift, riftAction, riftTarget } from './rift.js';
import { roomTarget, roomAction, roomClock } from './world-actions.js';
import { liveRules, voyageRules } from './voyage.js';
import { fieldInteraction, fieldAction } from './disaster.js';
import { asHunter } from './enemy-types.js';
import { regroupPack } from './contract.js';
import { collapseDuration, worldFrontier, passageSeconds, collapsing } from './world.js';
import { levelNotice } from './attributes.js';
import { luckyRoll, rareGems } from './luck.js';
import { visitTalentRoom, talentChest } from './talent-events.js';
import { progressMission } from './careers.js';
import { BASE, GATE, LENGTH, monster, drop } from './data.js';
import { area, EVENTS, eventPeriod } from './regions.js';
import { CABIN_RIGHT, inside, bound, near, edges, obstacles } from './physics.js';
import { award, deposit, hasDevice } from './workshop.js';

export const collapseTime=collapseDuration;
// 以角色中心為準，紅線與死亡判定都停在艙內最後一個安全位置。
export const frontier=f=>Math.max(CABIN_RIGHT,worldFrontier(f,LENGTH));
export const passageClosed=(f,o)=>(o.type==='enter'||o.type==='exit') && o.x>frontier(f);
export function exitWarning(s) {
  const f=s.floor;
  if(f.room<0 || !collapsing(f)) return '';
  const exit=area(f).sites.find(o=>o.type==='exit');
  if(!exit || passageClosed(f,exit)) return '出口已崩塌 · '+(recallReason(s)?'無可用信標':'從背包使用回程信標');
  const seconds=Math.ceil(passageSeconds(f,LENGTH,exit.x));
  return (s.hero.x>exit.x?'← ':'→ ')+'中央出口約 '+seconds+' 秒後封閉';
}
export const hiddenEntrance=(f,o)=>o.type==='enter' &&
  f.blocks.some(b=>b.secret && (b.entryX??b.x)===o.x && b.hp>0);
export function portal(s) {
  const f=s.floor,p=s.hero;
  const star=riftTarget(s);
  if(star) return star;
  if(!p.grounded || p.y!==BASE) return null;
  const objective=roomTarget(s);
  if(objective) return objective;
  const target=fieldInteraction(s);
  if(target && !target.reason) return target.site;
  return area(f).sites.find(o=>!o.done && !hiddenEntrance(f,o) && near(o,p,42) &&
    o.type!=='crew' && o.type!=='pet');
}
export function siteName(f,o) {
  if(o.type==='rift' || o.type==='field' || o.type==='explore') return o.action;
  if(o.type==='enter') return f.rooms[o.to].stair+' · '+f.rooms[o.to].name;
  if(o.type==='exit') return '返回主街';
  if(o.type==='crew' || o.type==='pet') return '';
  if(o.type==='vault') return '開啟守衛寶庫';
  return '搜索補給箱';
}
function warp(p,x) {
  regroupPack(p);
  p.x=x;p.y=BASE;
  p.vx=p.vy=p.swing=p.jumpBuffer=0;
  p.grounded=true;
}
// 保留原本的主題和物件，每層只在首次成功開門時結算一次。
export function openFloor(s,random) {
  const f=s.floor;
  if(f.started || !f.open || f.rich!==null) return;
  if(f.arena) for(const m of f.enemies) m.alert=true;
  addRift(f,monster);
  f.rich=luckyRoll(s.hero,'floor',random);
  if(f.rich) {
    for(const x of [410,870,1350,...f.zones.map(z=>z.left+500)]) f.loot.push(drop(x,BASE,'gem'));
  }
}
export function interact(s,o,emit,random=Math.random) {
  const p=s.hero,f=s.floor;
  if(!o || s.dead || s.travel) return;
  if(o.type==='rift') return riftAction(s,o,emit,monster,warp);
  if(o.type==='explore') return roomAction(s,o,emit);
  if(o.type==='field') return fieldAction(s,o,emit);
  if(o!==portal(s)) return;
  if(o.type==='enter' || o.type==='exit') {
    if(passageClosed(f,o)) return emit('note','通道已崩塌');
    f.room=o.type==='enter'?o.to:-1;
    warp(p,o.type==='enter' && f.rift?.room===o.to?o.x+65:o.x);
    if(f.room>=0) {
      const room=area(f);
      room.visited=true;
      if(p.career.branch===1 && !room.surveyed) {
        room.surveyed=true;
        progressMission(s,1,emit);
      }
    }
    emit('place',f.room<0?'回到主街':area(f).name);
    if(f.room>=0) visitTalentRoom(s,emit);
    return;
  }
  return openCache(s,o,emit,random);
}
export function openCache(s,o,emit,random,byPet=false){
  const {hero:p,floor:f}=s;
  if(o.done)return;
  if(o.type==='vault' && f.enemies.some(m=>m.kind==='king' && !m.duel)) return emit('note','先擊倒沿途的晶冠守衛');
  const vault=o.type==='vault',active=liveRules(f);
  let rare=false;
  const items=petBundles(p,()=>{
    const win=luckyRoll(p,'chest',random);
    rare||=win;
    return {gem:(vault?4:1)+(win?rareGems:0)+(active.includes('ore')?1:0),
      gear:(vault?6:2)+(active.includes('parts')?2:0),wood:active.includes('timber')?5:2,herb:active.includes('aid')?1:0};
  },random);
  if(byPet)petRejects(s,o.x,items);
  for(const [k,n] of Object.entries(items)){p[k]+=n;coopGain(p,k,n);}
  const {gear=0,gem:gems=0,wood=0,herb=0}=items;
  emit('bank',(rare?'珍稀':'')+(vault?'守衛寶庫':'補給箱')+' · 零件 +'+gear+'　晶石 +'+gems+'　木材 +'+wood+(herb?'　藥草 +'+herb:''));
  o.done=true;
  const report=rare?(kind,text)=>emit(kind,'珍稀獎勵 · 額外晶石 +'+rareGems+'　'+text):emit;
  if(award(p,2)) report('bank','角色'+levelNotice(p));
  if(o.type==='cache'||o.type==='vault') talentChest(s,o.type==='vault',report);
}
export function recallReason(s) {
  if(s.floor.rooms?.[s.floor.room]?.sector!==undefined) return '請使用街區上方的回程信標';
  if(inside(s.hero)) return '已在電梯內';
  if(s.floor.recalled) return '本層已使用';
  if(!hasDevice(s.elevator,'beacon')) return '需安置信標';
  if(!hasDevice(s.elevator,'generator')) return '需安置發電機';
  if(!s.floor.open || s.floor.aperture<1) return '電梯門未開';
  return '';
}
export function recall(s) {
  if(s.dead || s.travel || recallReason(s)) return false;
  s.floor.room=-1;
  s.floor.recalled=true;
  delete s.hero.guild;
  warp(s.hero,140);
  deposit(s);
  return true;
}
export function expeditionTick(s,dt,emit,random=Math.random) {
  const f=s.floor,p=s.hero,a=area(f);
  roomClock(f,dt,emit);
  if(f.exploration && !f.tutorial && !collapsing(f)) {
    const start=f.elapsed-dt;
    if(start<120 && f.elapsed>=120) emit('note','臨時穿越規則已解除');
    else if(start<30 && f.elapsed>=30 || start<75 && f.elapsed>=75) {
      const id=f.exploration.hidden[Number(f.elapsed>=75)];
      emit('note','規則變化 · '+voyageRules[id].join(' · '));
    }
  }
  f.float=Math.max(0,f.float-dt);
  if(f.ev>=f.events.length || f.elapsed<(f.ev+1)*eventPeriod) return;
  const id=f.events[f.ev++];
  const [lo,hi]=edges(s);
  const x=bound(p.x+110,Math.max(GATE+80,lo+70),hi-120);
  if(id===0) a.loot.push(drop(x,BASE,'gear'),drop(x+38,BASE,'herb'));
  if(id===1 && !f.tutorial) {
    for(const dx of [0,60]) {
      const m=monster(x+dx);
      if(obstacles(s).some(b=>near(m,b,b.w/2+10))) m.x-=58;
      m.alert=true;
      a.enemies.push(dx?asHunter(m,'bat'):{...m,kind:'lynx'});
    }
  }
  if(id===2) f.float=22;
  if(id===3) s.elevator.door=Math.min(s.elevator.door,Math.max(1,s.elevator.door-12));
  const rain=luckyRoll(p,'event',random);
  if(rain) for(const dx of [-55,0,55]) a.loot.push(drop(x+dx,BASE,'gem'));
  // 教學層不生成追獵者，仍保留同次事件的幸運星雨判定。
  if(id===1 && f.tutorial) {
    if(rain) emit('gate','星雨 · 附近落下晶石');
    return;
  }
  emit('gate',EVENTS[id].name+' · '+EVENTS[id].description+(rain?'　星雨 · 附近落下晶石':''));
}
