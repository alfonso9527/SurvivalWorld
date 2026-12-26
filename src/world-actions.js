import { ensurePost } from './outpost.js';
import { worldRooms, inWorldRoom, routePosition } from './world-rooms.js';
import { BASE, monster } from './data.js';
import { collapsing } from './world.js';
import { ingredients } from './pantry.js';
import { MATERIALS } from './workshop.js';

export function roomObjective(f) {
  if(!inWorldRoom(f)) return;
  const v=f.exploration,w=worldRooms[f.world.id],action=w.actions[v.step];
  if(!action) return;
  const reason=v.step===1 && ['fallout','outbreak'].includes(f.world.id) && f.rooms[v.room].enemies.some(m=>m.hp>0)?
    '先清除室內敵人':v.timer>0 && !['relic','orbit'].includes(f.world.id)?'等待 '+Math.ceil(v.timer)+' 秒':'';
  return {type:'explore',x:routePosition(f),action:reason||action,reason,step:v.step};
}
export function roomTarget(s) {
  const {hero:p,floor:f}=s;
  if(!f.started || s.dead || s.travel || p.carry || !p.grounded || p.y!==BASE || collapsing(f)) return;
  const o=roomObjective(f);
  if(o && Math.abs(o.x-p.x)<=42) return o;
}
export function roomClock(f,dt,emit) {
  const v=f.exploration;
  if(!v?.timer || f.tutorial) return;
  v.timer=Math.max(0,v.timer-dt);
  if(!v.timer && ['relic','orbit'].includes(f.world.id)) {
    v.step=0;
    emit('note',f.world.id==='orbit'?'星軌錯開，請重新校準':'星盤熄滅，可以重新校準');
  }
}
// 依現場步驟重新查核。生鮮、居民、一般物資各自沿用原本的返艙與死亡規則。
export function roomAction(s,site,emit) {
  const o=roomTarget(s);
  if(!o || o.x!==site.x || o.step!==site.step) return;
  if(o.reason) return emit('note',o.reason);
  const {floor:f,hero:p}=s,v=f.exploration,id=f.world.id,d=f.disaster;
  const n=2+v.tier;
  let note='',items={},cost=0;
  if(!v.step) {
    if(id==='market') {items={food:3};note='找到倉庫鑰匙';}
    if(id==='warehouse') {v.timer=4;note='除霜中';}
    if(id==='twilight') note='商廊亮起 · 本層照明恢復';
    if(id==='outbreak') {
      const room=f.rooms[v.room];
      for(const [i,dx] of [-273,220,284].entries()) {
        room.enemies.push({...monster(room.center+dx),kind:'cub',alert:true,undead:true,infectedLook:['heavy','ordinary','frenzied'][i]});
      }
      note='屍潮來襲 · 清除追兵再接人';
    }
    if(id==='fallout') {d.dose=0;note='穿戴防輻射服 · 本層輻射減半';}
    if(id==='frost') {d.shield=45;d.dose=0;v.timer=5;note='暖爐點燃 · 戶外防護 45 秒';}
    if(id==='flood') {d.dose=0;note='供氧閥啟動 · 靠近左閥換氣';}
    if(id==='dunes') {d.dose=0;p.needs.drink=100;items={water:2};note='綠洲補水 · 取得祭壇泉水';}
    if(id==='harvest') {v.timer=6;note='溫床開始生長';}
    if(id==='orbit') {v.timer=8;note='鏡頭對準 · 8 秒內在另一端接收星圖';}
    if(id==='relic') {v.timer=12;note='星盤共鳴 · 12 秒內完成';}
  } else {
    if(id==='market') items={food:n+3,flour:2};
    if(id==='warehouse') items={fish:n,meat:2,milk:1};
    if(id==='twilight') {
      if(p.gear<2) return emit('note','帶 2 零件回來，商人會等你');
      if(p.gem>Number.MAX_SAFE_INTEGER-n-1 || p.herb>Number.MAX_SAFE_INTEGER-2) return emit('note','隨身物資已達上限');
      cost=2;
      items={gem:n+1,herb:2};note='交易完成 · 零件 −2';
    }
    if(id==='outbreak') {
      if(p.escort) return emit('note','先護送身邊的居民回艙');
      p.escort=true;note='倖存者同行 · 返回電梯安置';
    }
    if(id==='fallout') items={gem:n,herb:3};
    if(id==='frost') items={gem:n,gear:3};
    if(id==='flood') items={gear:n+2,fish:2};
    if(id==='dunes') items={gem:n,water:3};
    if(id==='harvest') items={carrot:n+3,egg:n,flour:n};
    if(id==='orbit') {
      if(!v.timer) return;
      v.timer=0;items={gear:n+4,gem:n+1};ensurePost(s.home).observed=true;
      note='星圖接收完成 · 家園解鎖流星夜空';
    }
    if(id==='relic') {
      if(v.step===1) note='雙星已對準 · 回到第一星盤取寶';
      else {v.timer=0;items={gem:2*n+4,gear:n+4};}
    }
  }
  if(cost) {
    p.gear-=cost;
    if(p.keep.gear>p.gear) p.keep.gear=p.gear;
  }
  v.step++;
  const lines=note?[note]:[];
  for(const [key,count] of Object.entries(items)) {
    const bag=Object.hasOwn(ingredients,key)?(p.finds??={}):p;
    const gain=Math.min(count,Number.MAX_SAFE_INTEGER-(bag[key]??0));
    bag[key]=(bag[key]??0)+gain;
    lines.push((ingredients[key]??MATERIALS[key])+' +'+gain);
  }
  emit('bank',lines.join(' · '));
}
