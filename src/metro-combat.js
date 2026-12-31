import { petOf } from './partner-data.js';
import { rollRaidItem } from './raid-gear.js';
import { collectEquipment, petGearMode } from './recycling.js';
import { dimensionSlow } from './blade-dimension.js';
import { sagePinned } from './divine-combat.js';
import { adamHP, adamId, adamName, adamCast, adamDamage, adamHits, adamSpeed, adamFury, adamPhase, adamRecovery, adamMoves, adamWait, adamForms } from './adam-data.js';
import { adamSessions, metroZone, metroBoss, metroClock, metroNews, metroSquad, metroRanking, metroUnit, metroMob, metroLeave } from './metro.js';
import { leaveAdamSoul } from './legion.js';
import { applyExperience } from './workshop.js';

export function metroReward(s,rank,won,damage,random=Math.random) {
  const p=s.hero;
  const amount=100+(rank<=10?50:0)+(rank<=3?50:0)+(won?100:0);
  s.home.elevatorCoins=Math.min(Number.MAX_SAFE_INTEGER,(s.home.elevatorCoins??0)+amount);
  if(rank<=3) p.gem=Math.min(Number.MAX_SAFE_INTEGER,p.gem+3);
  if(rank===1) p.metroMvp=true;
  if(won) p.godSlayer=true;
  // 討伐經驗等於本輪個人有效扣血，不經過一般擊殺的天賦加值。
  const xp=Math.min(Math.floor(damage),Number.MAX_SAFE_INTEGER-p.xp);
  p.xp+=xp;
  applyExperience(p);
  let extra='';
  const rate=petOf(p,1)?.rate;
  if(rate && random()<rate){
    const item=rollRaidItem(p,9,random),mode=petGearMode(p,item.id);
    const result=collectEquipment(p,s.home,item.id,mode<0?2:mode);
    if(result)extra=' · '+item.name+' '+result;
  }
  return '寶箱 +'+amount+' 電梯幣 · +'+xp.toLocaleString('zh-TW')+' EXP'+extra;
}
function cityScore(s,m,id,emit,now) {
  const b=s.elevator.metropolis,z=metroZone(s.floor);
  if(!b.hp) return;
  const hp=Math.max(0,m.hp),hit=Math.max(0,b.hp-hp);
  if(!hit) return;
  b.score[id]=(b.score[id]??0)+hit;
  const old=adamPhase(b.hp);
  b.hp=hp;b.last=now;z.active=true;
  if(hp) {
    if(adamPhase(hp)>old) metroNews(b,adamName+' · '+adamForms[adamPhase(hp)]+' · 剩餘 '+Math.ceil(hp/adamHP*100)+'%');
    return;
  }
  const p=s.hero,me='p'+p.id,won=id===me,ranking=metroRanking(b);
  b.until=now+adamWait;
  const killer=ranking.find(o=>o.id===id).name;
  b.first??=killer;b.lastHit=killer;
  const rank=ranking.findIndex(o=>o.id===me)+1;
  let result=killer+' 擊殺亞當';
  if(rank) {
    // 暫定討伐寶箱即領。按實際參與者給獎，死亡換人不能冒領。
    result+=' · 第 '+rank+' 名，'+metroReward(s,rank,won,ranking[rank-1].damage);
  }
  const a=p.legion;
  if(won && a && !a.rows.some(r=>!r.bound && r.d.id===adamId)) {
    leaveAdamSoul(p,m,s.floor,b.score[me]);
    result+=' · 按 1 呼喊亞當';
  } else if(a) result+=won?' · 已有同種契約':' · 人機尾刀，未留下殘魂';
  z.active=false;
  z.enemies=z.enemies.filter(o=>o!==m && !o.horde);
  metroNews(b,result);emit('bank',result);
}
export function metroFinish(s,m,emit,now=Date.now()) {
  const z=metroZone(s.floor);
  if(!z || !m.adam || !s.elevator.metropolis.hp) return;
  const shared=adamSessions.get(s);
  if(shared) return shared.hit(m);
  cityScore(s,m,'p'+s.hero.id,emit,now);
  s.hero.kills++;
}
export function metroCredit(s,emit,now=Date.now()) {
  const z=metroZone(s.floor),m=metroBoss(z);
  if(m && adamSessions.has(s)) return adamSessions.get(s).hit(m);
  if(m) cityScore(s,m,'p'+s.hero.id,emit,now);
}
function metroStrike(s,z,m,hit,emit) {
  const b=s.elevator.metropolis,c=m.cast,move=adamMoves[c.index];
  m.impact={...c,left:.42};delete m.cast;m.rest=adamRecovery(m.hp);
  if(move.shape==='dash') m.x=c.aim;
  if(move.shape==='quake') z.broken=5;
  if(move.shape==='swarm' && z.enemies.filter(o=>o.horde).length<4) {
    for(const offset of [-120,120]) {
      const o=metroMob(z,Math.round(c.aim+offset),true);
      Object.assign(o,{hp:28000,max:28000,horde:true,attack:90});
      z.enemies.push(o);
    }
  }
  for(const [i,o] of z.squad.entries()) {
    if(!b.bots[i] || !adamHits(c,o,z.left,z.right)) continue;
    b.bots[i]=Math.max(0,b.bots[i]-adamDamage(c));
    if(!b.bots[i]) metroNews(b,metroSquad[i]+' 於病毒原點陣亡');
  }
  const p=s.hero;
  if(adamHits(c,p,z.left,z.right)) hit(s,m,adamDamage(c),emit,true);
}
function metroAdam(s,z,m,dt,hit,emit,now) {
  const b=s.elevator.metropolis,p=s.hero;
  m.hurt=Math.max(0,m.hurt-dt);m.ice=0;m.knock=0;
  const shared=adamSessions.get(s);
  if(shared) return shared.advance(z,m,dt,()=>metroStrike(s,z,m,hit,emit));
  if(!z.active && p.x<820) {
    metroClock(b,now);m.hp=b.hp;m.max=Math.max(m.max,m.hp);return;
  }
  const sealed=sagePinned(p,m);
  if(!sealed && now>b.last+60000) {
    metroClock(b,now);
    m.hp=b.hp;m.max=Math.max(m.max,m.hp);
  }
  if(!b.engaged) {b.engaged=true;metroNews(b,'世界警報 · 原初感染者亞當甦醒！');}
  z.active=true;b.last=now;
  const stage=adamPhase(m.hp);
  if(stage!==m.stage) {m.stage=stage;m.turn=0;emit('note','亞當異變 · '+adamForms[stage]);}
  if(m.impact && (m.impact.left-=dt)<=0) delete m.impact;
  const danger=m.cast && m.cast.left<.72;
  for(const [i,o] of z.squad.entries()) {
    const target=danger && m.cast.index===12?m.cast.safe:m.x+(i===1?166:-185+i*52);
    o.x=Math.min(z.right-36,Math.max(z.left+40,o.x+Math.max(-94*dt,Math.min(94*dt,target-o.x))));
  }
  if((z.volley-=dt)<=0) {
    z.volley=1.65;
    for(const [i,o] of z.squad.entries()) if(b.bots[i]) {
      const dmg=[14200,18100,12600][i];
      m.hp=Math.max(0,m.hp-dmg);cityScore(s,m,'b'+i,emit,now);
      if(!m.hp) return;
    }
  }
  if(sealed) return;
  // 破曉只放慢敵人，不影響討伐隊、重生或回程信標。
  if(dimensionSlow(p)) dt*=.25;
  if(m.cast) {
    if((m.cast.left-=dt)<=0) metroStrike(s,z,m,hit,emit);
    return;
  }
  m.dir=Math.sign(p.x-m.x)||1;
  m.vx=Math.abs(p.x-m.x)>65?m.dir*adamSpeed*(adamFury(m.hp)?1.6:1):0;
  m.x=Math.min(z.right-55,Math.max(z.left+55,m.x+m.vx*dt));
  if((m.rest-=dt)<=0) {
    m.cast=adamCast(m.hp,m.turn++,m.x,p.x,z.left,z.right);
    m.vx=0;
  }
}
function metroHunt(s,z,m,dt,hit,emit) {
  const p=s.hero;
  m.hurt=Math.max(0,m.hurt-dt);
  if(m.ice>0) {m.ice=Math.max(0,m.ice-dt);return;}
  const dx=p.x-m.x,near=Math.abs(dx)<(m.big?59:45);
  if(m.wind>0) {
    m.wind=Math.max(0,m.wind-dt);
    if(!m.wind) {
      m.rest=1.3;
      if(near && p.y>212) hit(s,m,m.attack,emit);
    }
    return;
  }
  m.rest=Math.max(0,m.rest-dt);
  const goal=Math.abs(dx)<365 || m.alert || m.horde?dx:m.origin+Math.sin(z.age*.86+m.slot)*74-m.x;
  m.dir=Math.sign(goal)||m.dir;
  m.vx=near?0:Math.sign(goal)*Math.min(m.speed,Math.abs(goal)*6);
  m.x=Math.min(z.right-55,Math.max(z.left+42,m.x+(m.vx+m.knock)*dt));
  m.knock*=.88;
  if(near && !m.rest && p.y>212) {m.target='hero';m.wind=m.big?.82:.48;}
}
export function metroTick(s,dt,hit,emit,now=Date.now()) {
  const z=metroZone(s.floor),p=s.hero,b=s.elevator.metropolis;
  z.age+=dt;
  if(z.broken>0) z.broken=Math.max(0,z.broken-dt);
  if(z.sector===10 && !metroBoss(z) && !adamSessions.has(s)) {
    metroClock(b,now);
    if(b.hp) {
      if(p.legion) p.legion.souls=p.legion.souls.filter(v=>v.d.id!==adamId);
      z.enemies.push(metroUnit(b));
    }
  }
  if(z.sector>0 && z.sector<10) {
    for(let i=0;i<5+Math.floor(z.sector/3);i++) {
      if(z.enemies.some(m=>m.slot===i)) continue;
      z.spawn[i]??=z.age+18;
      if(z.age>=z.spawn[i]) {z.enemies.push(metroMob(z,i));delete z.spawn[i];}
    }
  }
  for(const m of z.enemies) {
    if(m.hp<=0) continue;
    if(m.adam) metroAdam(s,z,m,dt,hit,emit,now);
    else metroHunt(s,z,m,dimensionSlow(p)?dt*.25:dt,hit,emit);
    if(s.dead) return;
  }
  if(z.signal>0 && (z.signal-=dt)<=0) {
    metroLeave(s);
    emit('gate','回程完成 · 回到原樓層電梯');
  }
}
