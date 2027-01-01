import { residentStrikeDeath } from './game.js';
import { bloodDefense } from './blood-state.js';
import { inside } from './physics.js';
import { frontierPerson } from './horizon.js';
import { rebelEnd, rebelHit, rebelRange, rebelX, roomOf } from './resident-care.js';

// 反擊不產生樓層擊殺數、掉落或亡靈。本人近距離按普攻，兩次命中解除威脅。
export function counterRebel(s,emit){
  const v=s.home.lodging,a=v?.uprising,p=s.hero;
  if(!a || s.dead || s.travel || s.duel || s.floor.room!==-1 || p.guild || p.carry || !inside(p) ||
     Math.abs(p.y-a.y)>55 || Math.abs(rebelX(a)-p.x)>100 || (a.hitAt!==undefined && a.at-a.hitAt<.42))return false;
  const x=rebelX(a);
  p.dir=x<p.x?-1:1;
  if(a.hitAt===undefined){
    a.hitAt=a.at;emit('hit','造反者 · 再擊中一次',x,a.y-30);
  }else{
    v.fallen[a.id]='戰死';delete v.people[a.id];delete v.uprising;
    emit('break','已擊倒造反者 · 物資保住了',x,a.y-30);
  }
  return true;
}
export function rebelReceipt(e){
  return (e.result?(e.damage?'生命 −'+Math.ceil(e.damage):e.result)+' · ':'')+stolenGoods(e);
}
export function stolenGoods(e){
  return [e.food?'罐頭 ×1':'',e.water?'水 ×1':'',e.gear?'零件 ×1':''].filter(Boolean).join('、') || '沒有物資損失';
}
// 每次只處理一人。敵人鎖定當時位置，讀檔仍從原階段接續，越過出手時刻只命中一次。
export function advanceUprising(s,dt,emit){
  const h=s.home,v=h.lodging,p=s.hero;
  if(!v || !(dt>0) || !Number.isFinite(dt) || s.dead || s.travel || s.duel || p.guild || s.floor.room!==-1)return false;
  let a=v.uprising;
  if(!a){
    if(!inside(p) || !p.grounded)return false;
    const id=Number(Object.keys(v.people).find(i=>v.people[i].rebel));
    if(!id)return false;
    a=v.uprising={id,x:p.x,y:p.y,dir:p.x>100?1:-1,at:0};
    emit('note',frontierPerson(h,id).name+' 造反！按住普攻反擊或跳開',p.x,p.y-54);
    return true;
  }
  const prev=a.at;
  // 先跟進，再鎖定紅區，最後半秒仍可閃避。跨越判定幀不會追著瞬移。
  if(prev<rebelHit-.55 && inside(p) && p.grounded && Math.abs(p.y-a.y)<38){
    const reach=Math.min(dt,.1,rebelHit-.55-prev)*100;
    a.x+=Math.max(-reach,Math.min(reach,p.x-a.x));
  }
  a.at+=dt;
  if(prev<rebelHit && a.at>=rebelHit){
    const hit=inside(p) && Math.abs(p.x-a.x)<=rebelRange && Math.abs(p.y-a.y)<38;
    let loss=hit && !p.hurt && !p.career.ward?Math.max(0,Math.min(p.hp,Math.ceil(p.max*.15))):0;
    if(p.blood && loss)loss=bloodDefense(p,loss,emit);
    a.damage=loss;
    a.result=loss>0?'命中':!hit?'閃避':'抵擋';
    if(loss>0){
      p.hp=Math.max(0,p.hp-loss);p.hurt=.72;
      emit('hurt','居民突襲 · 生命 −'+Math.ceil(loss),p.x,p.y-24,null,{amount:loss,source:'hurt'});
    }else emit('note',a.result+' · 居民突襲',p.x,p.y-30);
  }
  if(p.hp>0 && a.at<rebelEnd)return prev<rebelHit && a.at>=rebelHit;
  const id=a.id,name=frontierPerson(h,id).name;
  // 餐水先拿電梯箱，沒有才拿餐櫃，零件只能從電梯箱拿。
  const take=k=>{
    const box=h[k]>0 || k==='gear'?h:v;
    if(!box[k])return 0;
    box[k]--;return 1;
  };
  const food=take('food'),water=take('water'),gear=food || water?0:take('gear');
  const e=v.lastEscape={id,food,water,gear};
  if(a.result)Object.assign(e,{result:a.result,damage:a.damage});
  v.rooms[roomOf(v,id)].ids=[];
  delete v.people[id];delete v.uprising;v.fallen[id]='逃離';
  if(!p.hp)residentStrikeDeath(s,emit);
  else emit('note',name+' 逃離 · '+rebelReceipt(e),p.x,p.y-25);
  return true;
}
