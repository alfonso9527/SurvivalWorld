import { inside } from './physics.js';
import { frontierPerson } from './horizon.js';
import { rebelEnd, rebelHit, rebelRange, roomOf } from './resident-care.js';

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
    emit('note',frontierPerson(h,id).name+' 造反！跳起或離開紅區',p.x,p.y-54);
    return true;
  }
  const prev=a.at;
  a.at+=dt;
  if(prev<rebelHit && a.at>=rebelHit){
    const hit=inside(p) && Math.abs(p.x-a.x)<=rebelRange && Math.abs(p.y-a.y)<38 && !p.hurt && !p.blood && !p.career.ward;
    const loss=hit?Math.min(p.hp-1,Math.ceil(p.max*.15)):0;
    if(loss>0){
      p.hp-=loss;p.hurt=.45;
      emit('hurt','居民突襲 · 生命 −'+loss,p.x,p.y-24,null,{amount:loss,source:'hurt'});
    }else emit('note','避開突襲',p.x,p.y-30);
  }
  if(a.at<rebelEnd)return prev<rebelHit && a.at>=rebelHit;
  const id=a.id,name=frontierPerson(h,id).name;
  // 餐水先拿電梯箱，沒有才拿餐櫃，零件只能從電梯箱拿。
  const take=k=>{
    const box=h[k]>0 || k==='gear'?h:v;
    if(!box[k])return 0;
    box[k]--;return 1;
  };
  const food=take('food'),water=take('water'),gear=food || water?0:take('gear');
  const e=v.lastEscape={id,food,water,gear};
  v.rooms[roomOf(v,id)].ids=[];
  delete v.people[id];delete v.uprising;v.fallen[id]='逃離';
  emit('note',name+' 逃離電梯 · '+stolenGoods(e),p.x,p.y-25);
  return true;
}
