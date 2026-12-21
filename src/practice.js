import { atHaven } from './haven-data.js';
import { GATE, BASE, monster } from './data.js';
import { collapsing } from './world.js';

// 舊進度或同層重新創角時，暫存原本的敵人，不重抽地圖、事件或房間。
// 另建陣列，避免換人存檔失敗時改到原角色。
export function practiceFloor(f) {
  const quiet=zone=>{
    const resting=zone.enemies.filter(m=>!m.practice);
    if(!zone.enemies.length) return zone;
    return {...zone,enemies:[],...(resting.length?{resting}: {})};
  };
  return {...quiet(f),tutorial:true,rooms:f.rooms.map(quiet)};
}
export function resumePractice(s) {
  if(s.dead || s.travel || s.floor.tutorial) return;
  if(['talent','ready','haul'].includes(s.hero.career.stage)) s.floor=practiceFloor(s.floor);
}
export const practiceTarget=f=>f.tutorial && f.enemies.find(m=>m.practice);

// 試玩時在交貨後、關門前教學，不阻擋世界崩塌或自動撤離。
export function startPractice(s) {
  const f=s.floor;
  if(atHaven(f) || !f.tutorial || !s.elevator.door || !f.open || f.room>=0 || collapsing(f) || practiceTarget(f)) return;
  const target=monster(Math.max(GATE+28,s.hero.x+48));
  target.practice=true;
  target.dir=-1;
  f.enemies.push(target);
}

// 只走到普攻範圍內，不反擊、不破門。舊檔若在艙內深處交貨，也能原地練習。
export function approachPlayer(m,p,dt) {
  m.hurt=Math.max(0,m.hurt-dt);
  m.vx=m.x>p.x+48?-86:0;
  m.x=Math.max(p.x+48,m.x+m.vx*dt);
  m.y=BASE;
}
