import { BASE, LENGTH, GATE, GOODS } from './data.js';

export const bound = (x,a,b) => Math.max(a, Math.min(b,x));
export const inside = actor => actor.x <= GATE - 12;
export const near = (a,b,r) => Math.abs(a.x-b.x) <= r;
export const sealed = s => s.home.door > 0 && (!s.floor.open || s.floor.aperture < 1);

export function obstacles(s) {
  const walls = s.floor.blocks.filter(b => b.hp>0);
  if (sealed(s)) walls.push({x:GATE,w:6,h:220,door:true});
  return walls;
}
export function furniture(s) { return s.home.items.concat(s.floor.objects); }

// 硬牆用側面掃掠，平台與家具只承接由上向下穿越頂面者。
export function integrate(s, actor, dt, walls, player=false, through=false) {
  const r=9;
  const previous=actor.x;
  let x=bound(previous+actor.vx*dt,22,LENGTH-r);
  for(const b of walls) {
    if(actor.y<=BASE-b.h) continue;
    const left=b.x-b.w/2-r, right=b.x+b.w/2+r;
    if (previous<=left && x>left) x=left;
    if (previous>=right && x<right) x=right;
  }
  actor.x=x;
  actor.vy+= (s.floor.theme===2 ? 630 : 985)*dt;
  const y=actor.y+actor.vy*dt;
  let floor=BASE;
  if(player && !through && actor.vy>=0) {
    for(const b of [...s.floor.ledges,...furniture(s)]) {
      const d=GOODS[b.type] || b;
      const top=BASE-d.h;
      if(actor.y<=top && y>=top && near(actor,b,d.w/2+5)) floor=Math.min(floor,top);
    }
  }
  for(const b of walls) {
    const top=BASE-b.h;
    if(actor.y<=top && y>=top && near(actor,b,b.w/2+r-0.01)) floor=Math.min(floor,top);
  }
  actor.grounded=y>=floor;
  actor.y=bound(y,60,floor);
  if(actor.grounded || actor.y===60) actor.vy=0;
}
