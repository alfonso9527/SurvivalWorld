import { ARMOR, BASE, GATE, GOODS, LENGTH, drop, floorState, newHero } from './data.js';
import { bound, furniture, inside, near, sealed, obstacles, integrate } from './physics.js';

export function start(random=Math.random) {
  return { hero:newHero(1,random), floor:floorState(1,random),
    home:{food:0,gear:0,items:[],armor:0,door:100}, dead:false, travel:0 };
}
export function nearestItem(s) {
  const p=s.hero;
  if(p.y<BASE-13) return null;
  return furniture(s).filter(o=>near(p,o,38) && (o.x<GATE)===inside(p))
    .sort((a,b)=>Math.abs(p.x-a.x)-Math.abs(p.x-b.x))[0] || null;
}
export function placement(s) {
  const p=s.hero;
  if (!p.carry || !p.grounded || p.y<BASE-1) return null;
  const w=GOODS[p.carry.type].w;
  const min=inside(p)? 20+w/2 : GATE+14+w/2;
  const max=inside(p)? GATE-14-w/2 : LENGTH-10-w/2;
  const x=bound(Math.round(p.x),min,max);
  const item={type:p.carry.type,id:p.carry.id,x};
  if(furniture(s).some(o=>near(item,o,(GOODS[o.type].w+w)/2+2))) return null;
  if(s.floor.blocks.some(o=>o.hp>0 && near(item,o,(o.w+w)/2+2))) return null;
  return item;
}
function moveItem(s, emit) {
  const p=s.hero;
  if(!p.carry) {
    const item=nearestItem(s);
    if(!item) return emit('note','靠近家具底部再搬起');
    const list=inside(p)?s.home.items:s.floor.objects;
    list.splice(list.indexOf(item),1);
    p.carry=item;
    emit('pickup','搬起'+GOODS[item.type].name+'，放下後可攻擊');
  } else {
    const item=placement(s);
    if(!item) return emit('note','請回到地面空位再放下');
    (inside(p)?s.home.items:s.floor.objects).push(item);
    p.carry=null;
    emit('place',GOODS[item.type].name+(inside(p)?'已安置在電梯':'已放下'));
  }
}
export function canDoor(s) {
  return inside(s.hero) || s.hero.x<=GATE+44;
}
function toggleDoor(s,emit) {
  const f=s.floor;
  if(!canDoor(s)) return emit('note','回到電梯旁才能操作');
  if(!s.home.door) {
    if(f.repair>0) return emit('note','門板冷卻中，請稍候');
    s.home.door=100;
    emit('place','修復完成');
  }
  if(f.open && [s.hero,...f.enemies].some(o=>near(o,{x:GATE},11.99))) {
    return emit('note','門口有阻擋，先離開門縫');
  }
  f.open=!f.open;
  f.started=true;
  emit('gate',f.open?'':'電梯門已關閉');
}
function bank(s,emit) {
  const p=s.hero;
  if(!inside(p) || !(p.food+p.gear)) return;
  s.home.food+=p.food;
  s.home.gear+=p.gear;
  s.floor.banked+=p.food+p.gear;
  emit('bank','存入倉庫  +'+(p.food+p.gear));
  p.food=0;
  p.gear=0;
}
export function canUpgrade(s) {
  return !s.dead && !s.travel && inside(s.hero) && s.home.armor<ARMOR.max && s.home.gear>=ARMOR.cost;
}
export function reinforce(s) {
  if(!canUpgrade(s)) return false;
  s.home.gear-=ARMOR.cost;
  s.home.armor++;
  return true;
}
export function healing(s) {
  return s.home.items.some(o=>o.type==='fridge')?50:30;
}
function eat(s,emit) {
  const p=s.hero;
  if(p.hp>=p.max) return emit('note','生命已滿');
  const source=p.food?p:inside(p)?s.home:null;
  if(!source?.food) return emit('note',s.home.food?'回電梯使用庫存罐頭':'找不到罐頭');
  source.food--;
  const gain=Math.min(healing(s),p.max-p.hp);
  p.hp+=gain;
  emit('bank','生命 +'+gain);
}
function depart(s,emit) {
  if(!inside(s.hero)) return emit('note','先回到電梯內');
  if(s.hero.carry) return emit('note','請先放下家具');
  if(s.floor.open || s.floor.aperture>0) return emit('note','關好電梯門後再出發');
  bank(s,emit);
  s.travel=1.25;
  emit('leave');
}
function arrive(s, random, emit) {
  const f=s.floor;
  const intruders=f.enemies.filter(inside);
  s.floor=floorState(f.n+1,random);
  s.floor.enemies.push(...intruders);
  s.travel=0;
  s.hero.x=140;
  s.hero.y=BASE;
  s.hero.vy=s.hero.vx=0;
  s.hero.swing=0;
  emit('arrive',intruders.length?'警告！電梯內有怪物':'抵達 '+s.floor.n+' 樓');
}
function die(s, emit, cause) {
  if(s.dead) return;
  const p=s.hero;
  // 搬動家園內原有家具時陣亡，將它歸回原位。
  if(p.carry && p.carry.x<GATE) s.home.items.push(p.carry);
  p.carry=null;
  p.hp=p.food=p.gear=0;
  s.dead=cause;
  emit('dead');
}
export function successor(s,random=Math.random) {
  if(!s.dead) return;
  s.hero=newHero(s.hero.id+1,random);
  s.floor=floorState(s.floor.n+1,random);
  s.home.door=100;
  s.dead=false;
  s.travel=0;
}
function strike(s,emit) {
  const p=s.hero, f=s.floor;
  p.combo=1-p.combo;
  p.swing=.34;
  emit('swing');
  const inFront=o=>(o.x-p.x)*p.dir>=-13 && near(p,o,64);
  const walls=obstacles(s);
  const b=walls.find(o=>!o.door && inFront(o));
  if(b && p.y>BASE-b.h) {
    b.hp=Math.max(0,b.hp-(p.traits.includes(1)?2:1));
    emit('hit','',b.x,BASE-48);
    if(!b.hp) {
      f.loot.push(drop(b.x,BASE,'gear'));
      emit('break','路障已破壞',b.x,BASE-42);
    }
  }
  for(const m of f.enemies) {
    if(!inFront(m) || Math.abs(p.y-m.y)>(m.big?53:39)) continue;
    if(walls.some(w=>(w.x-m.x)*(w.x-p.x)<0)) continue;
    m.hp-=p.traits.includes(4)?2:1;
    m.hurt=.16;
    m.wind=0;
    m.rest=.16;
    m.alert=true;
    m.knock=p.dir*(m.big?53:130);
    emit('hit','',m.x,m.y-19);
    if(m.hp<=0) {
      p.kills++;
      if(p.traits.includes(5)) p.hp=Math.min(p.max,p.hp+10);
      f.loot.push(drop(m.x,BASE,m.big?'food':'gear'));
      emit('break','',m.x,m.y-22);
    }
  }
  f.enemies=f.enemies.filter(m=>m.hp>0);
}
function hunt(s,m,dt,walls,emit) {
  const f=s.floor,p=s.hero;
  const distance=Math.abs(p.x-m.x);
  m.hurt=Math.max(0,m.hurt-dt);
  m.rest=Math.max(0,m.rest-dt);
  if((f.started && distance<(m.big?350:189)) || inside(m)) m.alert=true;
  const wall=walls.find(b=>(b.x-p.x)*(b.x-m.x)<0);
  const reach=m.big?39:31;
  const close=distance<reach && p.y>BASE-(m.big?48:36);
  const atGate=m.big && wall?.door && near(m,wall,28);
  m.vx=0;
  if(m.wind>0) {
    m.wind=Math.max(0,m.wind-dt);
    if(!m.wind) {
      m.rest=m.big?.9:.72;
      if(m.target==='door' && atGate) {
        s.home.door=Math.max(0,s.home.door-(25-s.home.armor*ARMOR.reduction));
        emit('hurt','門板耐久 '+s.home.door+'%',GATE,BASE-44);
        if(!s.home.door) {
          f.open=true;
          f.repair=3;
          emit('break','電梯門被撞開了！',GATE,BASE-55);
        }
      } else if(m.target==='hero' && !wall && close && !p.hurt) {
        p.hp=Math.max(0,p.hp-(m.big?25:14));
        p.hurt=.72;
        emit('hurt','',p.x,p.y-26);
        if(!p.hp) die(s,emit,'遭怪物擊倒');
      }
    }
  } else if(m.alert && !m.hurt) {
    m.dir=p.x<m.x?-1:1;
    if((!wall && close) || atGate) {
      if(!m.rest) {
        m.wind=m.big?.57:.38;
        m.target=atGate?'door':'hero';
      }
    } else if(distance>8 && m.rest<.48) {
      m.vx=m.dir*(m.big?58:86);
    }
  }
  m.vx+=m.knock;
  m.knock*=Math.pow(.87,dt*60);
  integrate(s,m,dt,walls);
}
export function edge(f) {
  return LENGTH*Math.min(1,(f.limit-f.elapsed)/45);
}
export function step(s,i,dt,emit=()=>{},random=Math.random) {
  if(s.dead) return;
  if(s.travel>0) {
    s.travel-=dt;
    if(s.travel<=0) arrive(s,random,emit);
    return;
  }
  const p=s.hero, f=s.floor;
  f.aperture=bound(f.aperture+(f.open?1:-1)*dt*3.5,0,1);
  f.repair=Math.max(0,f.repair-dt);
  if(i.door) toggleDoor(s,emit);
  if(i.moveItem) {
    if(p.swing) emit('note','停止攻擊後再搬運');
    else moveItem(s,emit);
  }
  if(i.eat) eat(s,emit);
  if(i.next) {
    depart(s,emit);
    if(s.travel) return;
  }
  if(f.started) f.elapsed=Math.min(f.limit,f.elapsed+dt);
  p.hurt=Math.max(0,p.hurt-dt);
  p.swing=Math.max(0,p.swing-dt);
  if(p.grounded) p.grace=.1;
  else p.grace=Math.max(0,p.grace-dt);
  p.jumpBuffer=i.jump?.13:Math.max(0,p.jumpBuffer-dt);
  const burden=p.carry && !p.traits.includes(3);
  if(p.jumpBuffer && p.grace) {
    p.vy=burden?-337:-430;
    p.grace=p.jumpBuffer=0;
    p.grounded=false;
    emit('jump');
  }
  const axis=i.axis || 0;
  if(axis && p.swing<.18) p.dir=axis;
  const speed=(p.traits.includes(0)?215:182)*(burden?.65:1);
  const desired=axis*speed*(p.swing>.15?.57:1);
  p.vx+=bound(desired-p.vx,-dt*1770,dt*1770);
  integrate(s,p,dt,obstacles(s),true,i.down);
  if(!p.carry && !p.swing && i.attack) {
    if(!axis) {
      const closest=f.enemies.filter(m=>near(m,p,64) && (!sealed(s) || inside(m)===inside(p)))
        .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
      if(closest) p.dir=Math.sign(closest.x-p.x) || p.dir;
    }
    strike(s,emit);
  }
  if(i.attack && p.carry && i.attackStart) emit('note','放下家具才能攻擊');
  f.loot=f.loot.filter(o=>{
    if(!near(o,p,20) || Math.abs(o.y-p.y)>30 || (sealed(s) && (o.x-GATE)*(p.x-GATE)<0)) return true;
    p[o.type]++;
    emit('pickup',o.type==='food'?'罐頭 +1':'零件 +1',o.x,o.y-9);
    return false;
  });
  bank(s,emit);
  f.seen=Math.max(p.x,f.seen);
  if(!inside(p) && p.x>edge(f)) {
    die(s,emit,'被崩塌的樓層吞沒');
    return;
  }
  if(f.elapsed>=f.limit) {
    if(!inside(p)) return die(s,emit,'未能撤回電梯');
    if(p.carry) {
      const item=p.carry;
      if(placement(s)) moveItem(s,emit);
      else { if(item.x<GATE) s.home.items.push(item); p.carry=null; }
    }
    s.home.door=Math.max(1,s.home.door);
    arrive(s,random,emit);
    return;
  }
  const walls=obstacles(s);
  for(const m of f.enemies) {
    hunt(s,m,dt,walls,emit);
    if(s.dead) break;
  }
}
