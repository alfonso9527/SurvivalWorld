import { atPort, portPads } from './plaza-data.js';
import { riftHere, riftLimit } from './rift.js';
import { diving } from './world-rooms.js';
import { guildHall } from './guild-data.js';
import { DECK, deckLeft, bottom, footDeck } from './building.js';
import { BASE, GATE, GOODS } from './data.js';
import { area } from './regions.js';
export const leftEnd = h => deckLeft(h);
export function edges(s) {
  if(s.duel) return s.duel.bounds;
  if(s.hero.guild) {
    const {left,right}=guildHall(s.hero.guild.level);
    return [left-22,right+9];
  }
  const f=s.floor;
  const r=riftHere(f);
  if(r && !r.open) return [area(f).left,riftLimit];
  return f.room>=0 ? [area(f).left,area(f).right] : [leftEnd(s.elevator),f.end];
}

export const bound = (x,a,b) => Math.max(a, Math.min(b,x));
export const CABIN_RIGHT=GATE-12;
export const inside = actor => actor.x<=CABIN_RIGHT;
export const near = (a,b,r) => Math.abs(a.x-b.x) <= r;
export const sealed = s => s.elevator.door > 0 && (!s.floor.open || s.floor.aperture < 1);

export function obstacles(s) {
  const walls = area(s.floor).blocks.filter(b => b.hp>0);
  if (s.floor.room<0 && sealed(s)) walls.push({x:GATE,w:6,h:220,door:true});
  return walls;
}
export function furniture(s) { return s.duel || s.hero.guild?[]: s.floor.room>=0?area(s.floor).objects:s.elevator.items.concat(s.floor.objects); }

// 硬牆用側面掃掠，平台與家具只承接由上向下穿越頂面者。
export function integrate(s, actor, dt, walls, player=false, through=false) {
  const r=9;
  const previous=actor.x;
  const [lo,hi]=edges(s);
  let x=bound(previous+actor.vx*dt,lo+22,hi-r);
  for(const b of walls) {
    if(actor.y<=BASE-b.h) continue;
    const left=b.x-b.w/2-r, right=b.x+b.w/2+r;
    if (previous<=left && x>left) x=left;
    if (previous>=right && x<right) x=right;
  }
  // 只有電梯底層有出口。上層的邊牆不會被跳躍或低重力穿越。
  const decks=player && s.floor.room<0 && inside(actor) ? s.elevator.decks.length : 0;
  if(decks && actor.y<=BASE-DECK) x=bound(x,deckLeft(s.elevator,Math.min(decks,footDeck(actor)))+22,GATE-12);
  actor.x=x;
  if(player && !s.duel && diving(s.floor)) actor.vy=Math.min(through?190:83,actor.vy+300*dt);
  else actor.vy+=(s.floor.theme===2 || s.floor.float>0 ? 630 : 985)*dt;
  const y=actor.y+actor.vy*dt;
  let floor=BASE;
  if(player && !through && actor.vy>=0) {
    for(let i=Math.min(decks,footDeck(actor));i>0 && BASE-i*DECK<=y;i--) {
      const top=BASE-i*DECK;
      if(actor.y<=top && y>=top && x>=deckLeft(s.elevator,i)+22 && x<=GATE-12) floor=Math.min(floor,top);
    }
    const platforms=area(s.floor).broken>0?[]:atPort(actor)?portPads:[...area(s.floor).ledges,...furniture(s)];
    for(const b of platforms) {
      const d=GOODS[b.type] || b;
      const top=bottom(b)-d.h;
      if(actor.y<=top && y>=top && near(actor,b,d.w/2+5)) floor=Math.min(floor,top);
    }
  }
  for(const b of walls) {
    const top=BASE-b.h;
    if(actor.y<=top && y>=top && near(actor,b,b.w/2+r-0.01)) floor=Math.min(floor,top);
  }
  actor.grounded=y>=floor;
  // 上層較窄時，以腳下這一列的屋頂為界，避免從高家具跳起被拉進隔壁艙房。
  let ceiling=60;
  if(decks && x<=GATE-12) {
    let top=0,high=decks;
    while(top<high) {
      const mid=Math.ceil((top+high)/2);
      if(x>=deckLeft(s.elevator,mid)+22) top=mid;
      else high=mid-1;
    }
    ceiling=BASE-(top+1)*DECK+6;
  }
  actor.y=bound(y,ceiling,floor);
  if(actor.grounded || actor.y===ceiling) actor.vy=0;
}
