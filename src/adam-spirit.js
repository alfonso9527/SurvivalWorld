import { adamHP, adamCast, adamMoves, adamDamage, adamPhase, adamHits, adamRecovery, adamHeal } from './adam-data.js';

// 亡靈保留原本的五階段、狂暴、預警時間、衝刺、屍群、震地與落點。戰場計時不寫入亡靈庫。
export function adamSpirit(ctx,front,r,u,foe,mode,boost,trace) {
  const {m,deal}=ctx,now=m.t;
  const phase=adamPhase(r.hp);
  if(phase!==u.stage) {u.turn=0;u.stage=phase;}
  if(!foe) {
    u.charge=null;
    if(now-(u.fought??0)>60 && r.hp<adamHP) r.hp=adamHeal(r.hp,Math.min(.14,now-(u.healAt??now)));
    u.healAt=now;return 0;
  }
  u.fought=now;
  let total=0;
  const strike=(target,power,label)=>{
    if(target.hp<=0) return;
    total+=deal(target,power*boost,mode||'army',true);
    trace(m,u.x,u.y-65,target,6,label);
  };
  if(u.horde>now && now>=u.packAt) {
    u.packAt=now+1.3;
    for(let i=0;i<2;i++) strike(foe,90,'感染者');
  }
  if(mode==='nrEnd' || mode==='nrCalamity') {
    for(const target of front.foes) strike(target,Math.max(...r.d.moves.map(o=>o.hit)),'原點歸零');
    return total;
  }
  if(!u.charge && now>=u.next && Math.abs(foe.x-u.x)<=340) {
    const c=adamCast(r.hp,u.turn++,u.x,foe.x,front.left,front.right);
    u.charge=c;u.fireAt=now+c.wind;u.name=adamMoves[c.index].name;
  }
  const c=u.charge;
  if(!c) return total;
  c.left=u.fireAt-now;
  if(c.left>0) return total;
  u.charge=null;u.cast=now;u.next=now+adamRecovery(r.hp);u.impact=c;
  const shape=adamMoves[c.index].shape;
  if(shape==='dash') u.x=c.aim;
  if(shape==='quake' && m.field?.sector===10) m.field.broken=5;
  if(shape==='swarm') {u.horde=now+9;u.packAt=now;}
  for(const target of front.foes) if(adamHits(c,target,front.left,front.right)) {
    if(shape==='quake' && !target.big && !target.duel) target.vy=-205;
    strike(target,adamDamage(c),u.name);
  }
  return total;
}
