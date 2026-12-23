import { gridPower } from './grid.js';
import { isSupplyCase } from './supplies.js';
import { practiceTarget } from './practice.js';
import { firstTrip } from './progression.js';
import { fieldCargo } from './building.js';
import { inside, near, sealed } from './physics.js';
import { canDoor, gateBlocked, nearestItem, placement } from './game.js';
import { departureReason, meetsStay, stayReady, stayRemaining } from './elevator.js';
import { portal, passageClosed, recallReason } from './expedition.js';
import { collapsing } from './world.js';
import { area } from './regions.js';
import { GOODS, BASE } from './data.js';

// 與實際出發共用停留判定，舊存檔在首趟倒數中也可直接出發。
export function manualDepartureTip(s,touch=false) {
  if(!gridPower(s.elevator)) return '停電 · 點停電提示手搖復電';
  if(!meetsStay(s)) {
    const seconds=Math.ceil(stayRemaining(s.floor));
    return '再等 '+seconds+(touch?' 秒，換樓鍵會亮起':' 秒可按 R 自行換樓');
  }
  if(firstTrip(s.hero)) return touch?'點右下「換樓」前往下一層':'按 R 或點頭頂提示自行換樓';
  return touch?'點「換樓」出發，或點「開門」繼續探索':'按 R 自行換樓，或按 E 繼續探索';
}

// 依角色交貨狀態和當下場景推算。讀檔或換人時不需另存步驟。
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
  // 崩塌、破門、支線另由撤回指引處理。
  if(f.room>=0) return null;

  if(hand) {
    if(!home) {
      if(!f.open && canDoor(s)) return guide(3,'先開門，再把家具搬回艙內',open);
      return guide(3,'← 搬回電梯，進門後再放下',null,'left');
    }
    const valid=fieldCargo(hand);
    if(!placement(s)) return guide(3,'空間不足，打開背包收納',pack);
    return guide(3,valid?'在艙內放下家具交貨':loaded?'先放下手中的家具':'原有家具不算交貨，請搬門外家具',place);
  }
  if(home && p.y<BASE-13) return guide(2,'按住 S 或 ▼ 回到底層',null,'down');
  if(practiceTarget(f)) return guide(4,'按住 J 或攻擊鍵，擊倒練習怪',['J','attack','攻擊練習怪']);
  if(home && f.enemies.some(inside)) return guide(loaded?5:2,'怪物已入艙，按住攻擊自衛',attack);
  const eligible=o=>fieldCargo(o) && !isSupplyCase(o);
  const empty=!f.objects.some(eligible);
  if((loaded || empty) && f.started) {
    if(!home) {
      if(!f.open && canDoor(s)) return guide(5,'先開門回電梯',open);
      return guide(5,'← 回到電梯內',null,'left');
    }
    if(gateBlocked(s)) return guide(5,'門縫有怪物，擊退後再關門',attack);
    if(f.open) return guide(5,loaded?'關閉電梯門，準備換樓':'本層無家具，關門準備換樓',['E','door','關閉電梯門']);
    if(f.aperture>0) return guide(5,'正在關門…');
    if(!departureReason(s,home)) return guide(6,loaded?manualDepartureTip(s):'按 R 自行換樓，繼續搬運',['R','next','前往下一層']);
    if(!gridPower(s.elevator)) return guide(6,'請點停電提示手搖復電');
    // 舊樓層沒有可搬家具且未交貨時，仍須等最低停留結束再去下一層搬運。
    const seconds=Math.ceil(stayRemaining(f));
    return {...guide(6,manualDepartureTip(s)),
      preview:['R','next','換樓鎖定 · '+seconds+' 秒']};
  }
  if(home && !f.open) {
    if(f.aperture>0) return guide(1,'尚未交貨，正在關門…');
    return guide(1,stayReady(f)?'請開門搬運，不能空手換樓':'開門，找一件門外的家具',open);
  }
  if(home && sealed(s)) return guide(1,'開門中，準備往右走');
  if(empty) return guide(2,'本層無家具，先回電梯',null,'left');
  const item=nearestItem(s);
  if(fieldCargo(item)) {
    if(p.swing) return guide(2,'先停止攻擊，再搬家具');
    return guide(2,'按 F 或點提示搬起'+GOODS[item.type].name,['F','moveItem','搬起'+GOODS[item.type].name],null,item);
  }
  if(!home && !f.open && canDoor(s)) return guide(2,'開門後才能帶家具回電梯',open);
  if(!home && p.y<BASE-13) return guide(2,'按住 S 或 ▼ 落地再搬起',null,'down');
  if(!home && f.enemies.some(m=>near(m,p,64))) return guide(2,'按住攻擊自衛，停手後可搬運',attack);
  let target=null;
  for(const o of f.objects) {
    if(eligible(o) && (!target || Math.abs(o.x-p.x)<Math.abs(target.x-p.x))) target=o;
  }
  if(f.blocks.some(b=>b.hp>0 && (b.x-p.x)*(b.x-target.x)<0 && near(p,b,64)))
    return {...guide(2,'按住攻擊，打通前方路障',attack),face:Math.sign(target.x-p.x)};
  const left=target.x<p.x;
  return guide(2,(left?'← 向左':'向右 →')+' 靠近'+GOODS[target.type].name,
    null,left?'left':'right',target);
}

// 舊檔可能在支線、路障另一側或破門後。危險解除前只開放撤回所需的動作。
export function openingGuide(s) {
  const p=s.hero,f=s.floor;
  if(!firstTrip(p) || s.dead || s.travel) return null;
  // 舊檔可能停在尚未打通的路障後方。搬運時無法攻擊，先在安全距離放下。
  if(f.room<0 && !inside(p) && p.grounded && p.y===BASE &&
      f.blocks.some(b=>b.hp>0 && b.x<p.x && near(p,b,64))) {
    if(!p.carry) return {step:0,control:'attack',text:'打通返回電梯的路障',action:['J','attack','攻擊'],face:-1};
    if(placement(s)) return {step:0,control:'moveItem',text:'先放下家具，再打通路障',action:['F','moveItem','暫時放下']};
    return {step:0,control:'right',text:'向右退開，找空位放下家具'};
  }
  const normal=firstTripGuide(s);
  if(normal) return normal;
  const emergency=(text,control=null,action=null)=>({step:0,text,control,action});
  const room=area(f),exit=room.sites.find(o=>o.type==='exit');
  if(f.room>=0 && (!exit || passageClosed(f,exit))) {
    return recallReason(s)?emergency('出口已崩塌，沒有可用信標'):
      emergency('出口已封閉，使用回程信標','inventory',['B','inventory','使用回程信標']);
  }
  if(p.y<BASE-13) return emergency('按住 S 或 ▼ 回到地面','down');
  if(!p.grounded) return emergency('落地後繼續撤回');
  if(f.room>=0 && portal(s)?.type==='exit') return emergency('回到主街','door',['E','door','返回主街']);
  const aboard=f.room<0 && inside(p);
  if(aboard && p.carry) return emergency('先收納手中的家具','inventory',['B','inventory','收進電梯']);
  if(!p.carry && room.enemies.some(m=>!m.practice && near(p,m,64) && (!sealed(s) || inside(p)===inside(m))))
    return emergency('按住攻擊，擊退攔路的怪物','attack',['J','attack','攻擊']);
  if(f.room>=0) return emergency('沿指示回中央出口',p.x>exit.x?'left':'right');
  if(!aboard) {
    if(canDoor(s) && !f.open) return emergency('開門撤回電梯','door',['E','door','開啟電梯門']);
    return emergency('← 立即撤回電梯','left');
  }
  if(!s.elevator.door && f.repair) return emergency('等候修門 '+Math.ceil(f.repair)+' 秒');
  if(f.open && gateBlocked(s)) return emergency('先清除門口的怪物','attack',['J','attack','攻擊']);
  if(f.open) return emergency('關好電梯門','door',['E','door',s.elevator.door?'關閉電梯門':'修復電梯門']);
  if(p.career.stage==='loaded' && !departureReason(s,true))
    return emergency('已交貨，撤離這一層','next',['R','next','前往下一層']);
  return emergency('留在艙內等候自動撤離');
}

// 每個物理步驟只傳入當前目標的操作，阻擋連按、組合鍵及上一個步驟殘留的輸入。
export function guidedInput(guide,input) {
  if(!guide) return input;
  const key=guide.control;
  if(key==='left' || key==='right') return {axis:input.axis===(key==='left'?-1:1)?input.axis:0};
  if(key==='attack') return {attack:!!input.attack,attackStart:!!input.attackStart,face:guide.face};
  return key && input[key]?{[key]:true}:{};
}
export function guideCommand(s,guide) {
  if(guide?.control!=='inventory') return null;
  return s.floor.room>=0?'recall':'pack';
}
export function guideMenu(guide,name) {
  return !guide || name==='pause' || (name==='inventory' && guide.control==='inventory');
}
