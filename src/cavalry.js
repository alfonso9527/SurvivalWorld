import { courtSeat } from './sovereign.js';
import { BASE } from './data.js';
import { inside } from './physics.js';

export const saddleTraits=[
 '移動中按跳躍突進','奔跑留下霜徑','按住跳躍滑翔','滑過路障','高速奔跑、二段跳',
 '空中再跳突進','高跳、連續三跳','奔跑撞碎路障','吞噬瀕死小怪','自由飛行、焰尾','自由飛行、雷雲'
];
export const saddleId=p=>p.pack?.riding && !p.carry?p.pack.saddle??4:-1;
export const saddleUnit=(p,u)=>!!u && p.pack?.units[saddleId(p)]===u;
const rideMotion=new WeakMap();
export function steerSaddle(s,p,input,dt,swim,blocked,launched){
  const id=saddleId(p),seat=courtSeat(p),f=s.floor;
  if(blocked || swim || (id<0 && !seat))return;
  let h=rideMotion.get(p);
  if(!h || h.f!==f || h.id!==id){
    h={f,id,cd:0,jumps:0};rideMotion.set(p,h);
  }
  if(p.grounded || launched)h.jumps=0;
  h.cd=Math.max(0,h.cd-dt);
  // 電梯內保留原本的跳樓板方式，關門和房間界線仍交給碰撞系統處理。
  if(!s.duel && !p.guild && f.room<0 && inside(p))return;
  if(id>=9 || seat>=3){
    const gravity=f.theme===2 || f.float>0?630:985;
    p.vy=(input.down?200:input.jump || input.jumpHeld?p.y>BASE-164?-180:0:0)-gravity*dt;
    p.grace=p.jumpBuffer=0;
  }else if(id===2 && input.jumpHeld && p.vy>0)p.vy=Math.min(p.vy,38);
  else if(id===6 && input.jump && !launched && !p.grounded && h.jumps<2){
    p.vy=-535;h.jumps++;p.jumpBuffer=0;
  }else if(input.jump && !h.cd && (id===0 && input.axis || id===5 && !launched && !p.grounded)){
    p.vx=(input.axis||p.dir)*(id===0?495:570);h.cd=.65;
    if(id===5)p.vy=-125;
  }
}
export function saddlePulse(ctx){
  const {p,foes,hit}=ctx,id=saddleId(p);
  if(id<0)return;
  for(const m of foes){
    if(m.hp<=0)continue;
    const dx=(m.x-p.x)*p.dir;
    if(id===1 && Math.abs(p.vx)>20 && dx<=15 && dx>=-95 && !m.big)m.ice=Math.max(m.ice||0,.7);
    if(id===8 && !m.big && !m.boss && !m.adam && !m.duel && !m.eventBoss && !m.elite && m.clockCore===undefined && !m.trial && !m.practice && m.kind!=='king' &&
      Math.abs(dx)<45 && m.hp<=m.max*.15){
      hit(m,m.hp,null,'spirit');
      if(m.hp<=0)p.pack.devour++;
    }
    if(id===9 && Math.abs(p.vx)>20 && dx<=0 && dx>=-110)hit(m,90,null,'spirit');
    if(id===10 && Math.abs(dx)<=150)hit(m,110,null,'spirit');
  }
}
