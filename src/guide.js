import { firstTrip } from './progression.js';
import { fieldCargo } from './building.js';
import { inside, near, sealed } from './physics.js';
import { canDoor, gateBlocked, nearestItem, placement } from './game.js';
import { departureReason, stayReady, stayRemaining } from './elevator.js';
import { portal, siteName } from './expedition.js';
import { collapsing } from './world.js';
import { GOODS, BASE } from './data.js';

// 依角色交貨狀態和當下場景推算。換人、讀檔、改用背包或自由建造都不需要另存步驟。
export function firstTripGuide(s) {
  const p=s.hero,f=s.floor;
  if(!firstTrip(p) || s.dead || s.travel || collapsing(f) || !s.elevator.door) return null;
  const home=inside(p),loaded=p.career.stage==='loaded',hand=p.carry;
  const guide=(step,text,action=null,control=null,target=null)=>({
    step,text,action:p.grounded?action:null,control:control??(p.grounded?action?.[1]:null)??null,target
  });
  const open=['E','door','開啟電梯門'];
  const pack=['B','inventory','打開背包'];
  const attack=['J','attack','攻擊'];
  const place=hand && ['F','moveItem','放下'+GOODS[hand.type].name];
  // 支線沿用完整的房間互動和出口導引，回主街後接續首趟任務。
  if(f.room>=0) return null;
  const site=portal(s);
  if(hand) {
    if(!home) {
      if(!f.open && canDoor(s)) return guide(3,'先開門，再把家具搬回艙內',open);
      return guide(3,'← 搬回電梯，進門後再放下',null,'left');
    }
    const valid=fieldCargo(hand);
    if(!placement(s)) return guide(3,valid?'背包選「收進電梯」也能交貨':'背包可收納手中家具',pack);
    return guide(3,valid?'放下交貨，也可用背包收納':loaded?'先放下手中的家具':'原有家具不算交貨，請搬門外家具',place);
  }
  if(home && f.enemies.some(inside)) return guide(loaded?4:2,'怪物已入艙，按住攻擊自衛',attack);
  if(loaded) {
    if(!home) {
      if(!f.open && canDoor(s)) return guide(4,'搬運完成，先開門回電梯',open);
      return guide(4,'← 已交貨，回到電梯內',null,'left');
    }
    if(gateBlocked(s)) return guide(4,'門縫有怪物，擊退後再關門',attack);
    if(f.open) return guide(4,'已交貨，關門擋住怪物',['E','door','關閉電梯門']);
    if(f.aperture>0) return guide(4,'正在關門…');
    if(!departureReason(s,home)) return guide(5,'換樓後自選職業，再選分支',['R','next','前往下一層']);
    const left=stayRemaining(f);
    const tip=left>f.stay.required*2/3?'留在艙內即可':left>f.stay.required/3?'選單會暫停計時':'抵達下層選職業';
    return guide(5,'再等 '+Math.ceil(left)+' 秒 · '+tip);
  }
  if(home && !f.open) {
    if(f.aperture>0) return guide(1,'尚未交貨，正在關門…');
    return guide(1,stayReady(f)?'還沒交貨，空手換樓不開放職業':'開門，找一件門外的家具',open);
  }
  if(home && sealed(s)) return guide(1,'開門中，準備往右走');
  if(home && p.y<=BASE-125) return guide(2,'按住向下，回到底層出門',null,'down');
  const item=nearestItem(s);
  if(fieldCargo(item)) {
    if(p.swing) return guide(2,'先停止攻擊，再搬家具');
    return guide(2,'搬起'+GOODS[item.type].name+'，不必先打怪',['F','moveItem','搬起'+GOODS[item.type].name],null,item);
  }
  if(!home && !f.open && canDoor(s)) return guide(2,'開門後才能帶家具回電梯',open);
  if(!home && f.enemies.some(m=>near(m,p,64))) return guide(2,'按住攻擊自衛，停手後可搬運',attack);
  let target=null;
  for(const o of f.objects) {
    if(fieldCargo(o) && (!target || Math.abs(o.x-p.x)<Math.abs(target.x-p.x))) target=o;
  }
  if(!target) return guide(2,'進支線找家具，或回艙換樓再找',site?['E','door',siteName(f,site)]:null);
  if(near(target,p,38) && p.y<BASE-13) return guide(2,'按住向下，落地後再搬起',null,'down',target);
  if(f.blocks.some(b=>b.hp>0 && (b.x-p.x)*(b.x-target.x)<0 && near(p,b,64)))
    return guide(2,'按住攻擊，打通前方路障',attack);
  const left=target.x<p.x;
  return guide(2,(left?'← 向左':'向右 →')+' 靠近'+GOODS[target.type].name,
    site?.type==='enter'?['E','door',siteName(f,site)]:null,left?'left':'right',target);
}
