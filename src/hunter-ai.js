import { integrate } from './physics.js';

// 攻擊開始就鎖定方向、落點。離開預警區可躲避，門板與路障在命中時再次檢查。
export function huntSpecial(s,m,type,dt,walls,hit) {
  if(dt<=0) return;
  const p=s.hero,dx=p.x-m.x;
  const blocked=x=>walls.some(w=>(w.x-m.x)*(w.x-x)<0);
  const low=p.y>m.y-type.height;
  m.burst=Math.max(0,m.burst-dt);
  if(m.dash>0) {
    const from=m.x,travel=type.rush*Math.min(dt,m.dash);
    m.vx=m.dir*travel/dt;
    integrate(s,m,dt,walls);
    m.dash=Math.max(0,m.dash-dt);
    const contact=low && !blocked(p.x) && dx*m.dir>=0 && (p.x-m.x)*m.dir<=type.reach;
    if(contact || Math.abs(m.x-from)<travel-.001) m.dash=0;
    if(!m.dash) {m.rest=type.rest;m.burst=.18;}
    if(contact) hit(type.damage);
    return;
  }
  if(m.wind>0) {
    if(type.radius && blocked(m.aimX)) {
      m.wind=0;
      m.rest=type.rest;
    } else {
      // 俯衝與鑽地沿著鎖定點移動，途中仍可被擊退或冰凍，硬牆照常阻擋。
      if(type.travel && m.wind<=type.travel) {
        m.vx=(m.aimX-m.x)/Math.max(dt,m.wind);
      }
      m.wind=Math.max(0,m.wind-dt);
    }
    if(!m.wind && !m.rest) {
      if(m.kind==='boar') m.dash=type.dash;
      else {
        m.rest=type.rest;
        m.burst=.24;
        const aligned=type.radius?Math.abs(p.x-m.aimX)<=type.radius:dx*m.dir>=0 && dx*m.dir<=type.reach;
        if(aligned && low && !blocked(p.x)) hit(type.damage);
      }
    }
  } else if(m.alert && !m.hurt && !m.rest) {
    m.dir=dx<0?-1:1;
    if(!blocked(p.x) && Math.abs(dx)<=type.range) {
      m.wind=type.wind;
      m.aimX=p.x;
    } else if(Math.abs(dx)>8) m.vx=m.dir*type.speed;
  }
  m.vx+=m.knock;
  m.knock*=Math.pow(.87,dt*60);
  integrate(s,m,dt,walls);
}
