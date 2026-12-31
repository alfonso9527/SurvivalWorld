import { saddleUnit } from './cavalry.js';
import { STEP } from './data.js';
import { edges, obstacles, bound } from './physics.js';
import { visibleEnemies } from './spirit-ai.js';

// 近身時讓出主人的輪廓，受門牆限制。只調整顯示，不改索敵、傷害或夥伴座標。
function separation(p,u,limits) {
  if(u.id<2 || saddleUnit(p,u) || Math.abs(u.dx)>=48) return 0;
  const {left,right}=limits;
  let side=Math.sign(u.dx)||(u.id%2?-1:1)*p.dir;
  if(side*bound(side*48,left,right)<30 && Math.abs(u.dx)<22 && (side>0?-left:right)>=48) side=-side;
  return bound(side*48,left,right)-u.dx;
}

// 步距只跟實際世界座標走。靈界躍遷、重新召喚和鏡頭位移不算跑步。
// 以個體為鍵，神獸降臨的化身與本體可以同時朝不同方向移動。
export function makeSpiritMotion() {
  const tracks=new WeakMap();
  function update(s,reset) {
    const p=s.hero,a=p.pack;
    if(!a) return;
    const limits=visibleEnemies(p,[],obstacles(s),edges(s));
    function sample(u) {
      if(!u.out || !u.hp || s.dead || s.travel) {tracks.delete(u);return;}
      const x=p.x+u.dx,old=tracks.get(u),offset=separation(p,u,limits);
      if(!old || reset || Math.abs(x-old.x)>16) {
        tracks.set(u,{x,cycle:0,dir:0,offset});
        return;
      }
      const delta=x-old.x;
      old.x=x;
      old.dir=Math.abs(delta)>.01?Math.sign(delta):0;
      if(old.dir) old.cycle=(old.cycle+Math.min(Math.abs(delta)/58,STEP*4.2))%1;
      else old.cycle=0;
      const slide=old.offset+bound(offset-old.offset,-5,5);
      old.offset=saddleUnit(p,u)?0:bound(slide,limits.left-u.dx,limits.right-u.dx);
    }
    a.units.forEach(sample);
    if(a.avatar) sample(a.avatar);
  }
  return {sync:s=>update(s,true),advance:s=>update(s,false),sample:u=>tracks.get(u)};
}
