import { inside, integrate } from './physics.js';
import { hunterType } from './enemy-types.js';

export function validPatrol(m) {
  if(m.patrol===undefined) return true;
  const {left,right}=m.patrol??{};
  return Number.isFinite(left) && Number.isFinite(right) && left>=0 && left<right &&
    right-left<=210 && (m.dir===1 || m.dir===-1) && m.kind!=='king' && !m.practice && !m.trial;
}

// 僅處理巡邏與折返。出手、擊退與入侵電梯仍交給原戰鬥流程。
export function patrolStep(s,m,dt,walls,distance,spotted) {
  if(inside(m) || m.wind || m.dash || m.burst || m.hurt || Math.abs(m.knock)>.5) return false;
  if(spotted || (s.floor.started && m.alert && distance<480)) {
    const blocked=walls.some(b=>!(m.big && b.door) && (b.x-m.x)*(b.x-s.hero.x)<0);
    if(!blocked) return false;
  }
  m.alert=false;
  m.knock=0;
  const {left,right}=m.patrol;
  if(m.x<=left) m.dir=1;
  if(m.x>=right) m.dir=-1;
  const speed=m.big?22:(hunterType(m)?.speed??86)*.42;
  const remaining=m.dir===1?right-m.x:m.x-left;
  m.vx=dt>0?m.dir*Math.min(speed,remaining/dt):0;
  integrate(s,m,dt,walls);
  return true;
}
