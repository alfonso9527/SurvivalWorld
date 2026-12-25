import { BASE, STEP } from './data.js';
import { bound } from './physics.js';
import { bindingInputs } from './skill-bar.js';
import { clockBounds, clockCenter, clockPhase } from './raid-data.js';
import { raidRooms, towerRules } from './raid-rooms.js';

// 全部機關只在副本分身上運行。落點與倒數存在戰鬥狀態，畫面只讀取這些值。
const roomNear=(a,b,r)=>Math.abs(a-b)<=r;
const roomSign=x=>x<clockCenter?-1:1;
const roomRange=(x,r)=>[Math.max(clockBounds[0],x-r),Math.min(clockBounds[1],x+r)];
const roomInside=(x,[a,b])=>x>=a && x<=b;
const roomDecay=x=>Math.max(0,x-STEP);
export const keysAt=[clockCenter-108,clockCenter,clockCenter+108];
export const bufferAt=[clockCenter-155,clockCenter+155];
export const valveAt=[clockCenter-130,clockCenter+130];
export const doorAt=[clockCenter-108,clockCenter+108];
export const fieldAt=[clockCenter-105,clockCenter+105];
export function roomState(tier) {
  const common={turn:0,chain:0,wait:0,root:0,force:0};
  const data=[
    {},{rush:null,plates:3},{water:12,air:100,bubble:clockCenter+86},
    {confusion:0,reverse:0,lock:0,mirrors:null},{heat:38,valve:0,cool:0},
    {noise:0,hidden:false},{pole:1,shield:1,dragon:1,swap:12},
    {notes:[],score:0},{log:[],play:null,pool:null},
    {world:0,sealed:[],laws:[],limit:274,lift:0,cycle:0,pair:0}
  ];
  return {...common,...data[tier]};
}
function roomBreak(d,seconds,emit,text) {
  d.open=Math.max(d.open,seconds);
  emit('note',text+' · 反擊 '+seconds+' 秒');
}
function changeMask(r,m,offset) {
  const last=r.mirrors?.index??1;
  const index=(last+offset)%3;
  r.mirrors={index};
  m.x=keysAt[index];
}
function setRoomLaws(d,phase) {
  const r=d.room;
  r.laws=phase===3?[0,1,2,3].filter(n=>!r.sealed.includes(n)):
    phase===2?[r.turn%4].filter(n=>!r.sealed.includes(n)):[];
  if(!r.laws.includes(0)) {r.cycle=0;r.lift=0;}
  else if(phase===2) r.cycle=4;
  if(!r.laws.includes(2)) r.limit=274;
}
// 雙門只在管理者階段提供。錯過一組會再出現，已經封印的組別不再出現。
function doorChoice(r) {
  for(let n=0;n<2;n++) {
    const i=(r.pair++%2)*2;
    if(!r.sealed.some(v=>v===i || v===i+1)) return [i,i+1];
  }
  return null;
}
export function windRoom(d,m,p,emit=()=>{}) {
  const info=raidRooms[d.tier],r=d.room,phase=clockPhase(m);
  if(phase!==d.phase) {
    d.phase=phase;d.pattern=0;r.chain=0;
    if(d.tier===1) r.plates=Math.min(r.plates,4-phase);
    emit('note',info.name+' · '+info.phases[phase-1]);
  }
  const seq=info.patterns[phase-1],follow=r.chain>0;
  let key=follow?d.mark.key:seq[d.pattern++%seq.length];
  if(follow) r.chain--;
  else {
    r.turn++;
    r.chain=key==='express'?2:key==='bolt'?phase:key==='fan'||key==='fangs'||key==='bass'&&phase===3?1:0;
  }
  if(d.tier===9) {
    if(key==='shift' || key==='tear') r.world=(r.world+1)%3;
    setRoomLaws(d,phase);
    if(key==='seal' && r.sealed.length>=2) key='doors';
  }
  const move=info.moves[key],side=roomSign(p.x);
  m.dir=side;
  const a=d.mark={key,shape:move.shape,side,zones:[],safe:false,done:false};
  const [lo,hi]=clockBounds;
  let wind=move.wind-(phase-1)*.09;
  switch(a.shape) {
    case 'rail':
      a.pad=bufferAt[side<0?0:1];
      a.zones=[side<0?[lo,clockCenter+18]:[clockCenter-18,hi]];
      wind=follow?1.5:wind-.14*(phase-1);
      break;
    case 'jump':a.zones=[[lo,hi]];if(follow) wind=1.25;break;
    case 'aim':
      a.zones=[roomRange(p.x,key==='bolt'?45:key==='book'?72:57)];
      if(follow) wind=1.35;
      break;
    case 'close':a.zones=[roomRange(m.x,89)];if(follow) wind=1.15;break;
    case 'side':a.zones=[side<0?[lo,m.x+7]:[m.x-7,hi]];break;
    case 'gaps':
      for(let x=clockCenter-320+(r.turn%3)*31;x<hi+26;x+=113)
        if(x+24>=lo) a.zones.push(roomRange(x,24));
      break;
    case 'gap':
      a.safe=true;a.zones=[roomRange(clockCenter-side*(key==='tear'?83:57),44)];break;
    case 'bubble':
      a.safe=true;a.zones=[roomRange(r.bubble,39)];r.water=Math.min(264,r.water+36);break;
    case 'mask':changeMask(r,m,r.turn%2+1);break;
    case 'quiet':r.hidden=true;break;
    case 'beat':{
      const patterns=[[0,1,2],[2,1,0],[1,0,1],[1,2,1]];
      r.notes=patterns[(r.turn-1)%patterns.length];r.score=0;
      a.beat=0;
      a.safe=true;a.zones=[roomRange(keysAt[r.notes[0]],39)];
      break;
    }
    case 'choice':
      a.choices=doorChoice(r);
      a.blocked=doorAt.some(x=>roomNear(x,p.x,34));
      break;
    case 'trace':{
      // 每段取過去約兩秒的腳步與出招。凍結副本後，回放不會改寫原記錄。
      a.tracks=[];
      for(let i=0;i<(phase===3?2:1);i++) {
        const end=r.log.length-i*21;
        if(end<=0) break;
        const track=r.log.slice(Math.max(0,end-21),end);
        a.tracks.push(key==='reverse'?track.reverse():track);
      }
      break;
    }
  }
  if(key==='stalk') r.hidden=true;
  if(d.tier===9 && r.laws.includes(1)) wind*=r.turn%2 ? .8 : 1.4;
  d.wind=d.duration=wind;
}
export function roomInput(d,p,input) {
  const r=d.room;
  if(!r || d.result) return input;
  const acting=bindingInputs.some(k=>input[k]);
  if(d.tier===5) r.noise=acting || input.jump?100:input.axis && !p.assassin?.sp.hush?70:Math.max(0,r.noise-STEP*98);
  if(d.tier===8) {
    // 每六幀取樣一次，期間短按的技能也會留下痕跡。
    r.acted=acting || p.swing>0 || !!r.acted;
    if(d.ticks%6===1) {
      r.log.push({x:p.x,y:p.y,attack:r.acted,dir:p.dir});
      if(r.log.length>42) r.log.shift();
      r.acted=false;
    }
  }
  if(r.root>0) return {...input,axis:0,jump:false};
  if(r.reverse>0) return {...input,axis:-(input.axis||0)};
  if(r.lift>0) return {...input,jump:false};
  return input;
}
// 只由角色本人觸發。誤擊幻象以出招間隔去重，避免按住一幀就累積多次。
export function inspectMask(d,m,p,input,emit) {
  const r=d.room;
  if(!r?.mirrors || !input.attack || r.lock>0 || d.mark.key==='swap' && !d.mark.swapped) return;
  const index=keysAt.findIndex(x=>roomNear(x,p.x,49));
  if(index<0) return;
  r.lock=.45;
  if(index===r.mirrors.index) {
    d.mark.done=true;r.mirrors=null;r.confusion=0;
    roomBreak(d,7,emit,'真身現形');
  } else if(++r.confusion>=3) {
    r.confusion=0;r.reverse=3;
    emit('note','幻惑 · 左右反轉 3 秒');
  } else emit('note','幻象！尋找腳下黑影');
}
export function roomPower(d) {
  const r=d.room;
  if(!r) return 1;
  if(r.mirrors) return 0;
  if(r.shield) return .76;
  if(r.plates && !d.open) return 1-.055*r.plates;
  return 1;
}
function processOxygen(d,p,emit,hurt) {
  const r=d.room;
  r.water=Math.min(BASE,Math.max(r.water,[0,12,111,264][d.phase])+STEP*1.4);
  if(p.y-42>BASE-r.water) r.air=Math.max(0,r.air-STEP*(5+d.phase));
  else r.air=Math.min(100,r.air+STEP*17);
  const flood=d.wind && d.mark.key==='flood';
  if(roomNear(p.x,r.bubble,flood?39:33) && (flood?!d.mark.refilled:r.air<85)) {
    if(r.air<50) roomBreak(d,6,emit,'氣泡共鳴');
    else emit('note','補滿氧氣');
    r.air=100;
    // 海洋吞噬的氣泡也是安全區，落招前不移位。
    if(flood) d.mark.refilled=true;
    else r.bubble=clockCenter-roomSign(r.bubble)*86;
  }
  if(!r.air && !r.wait) {hurt(4);r.wait=2.5;emit('note','缺氧！靠近氣泡');}
}
function coolFurnace(d,p,emit,hurt) {
  const r=d.room,a=d.wind && d.mark;
  r.heat=Math.min(100,r.heat+STEP*(a?.key==='overload'?14:2+d.phase*.65));
  r.cool=roomDecay(r.cool);
  if(!r.cool && p.grounded && valveAt.some(x=>roomNear(x,p.x,34))) {
    r.valve+=STEP;
    if(r.valve>=.32) {
      if(r.heat>=70) roomBreak(d,11,emit,'赤甲碎裂');
      else emit('note','冷卻閥已開啟');
      if(a?.key==='overload') a.done=true;
      r.cool=1.6;r.heat=6;r.valve=0;
    }
  } else r.valve=0;
  if(r.heat>=100 && !r.wait && p.grounded) {r.wait=2.6;hurt(4);emit('note','地板過熱，走向藍閥');}
}
function chargeDragon(d,p,emit) {
  const r=d.room;
  r.swap=roomDecay(r.swap);
  // 神域裁決預警期間鎖住原本的極性，避免最後一瞬換盾。
  if(!d.open && !r.swap && !(d.wind && d.mark.key==='verdict')) {
    r.dragon*=-1;r.shield=r.dragon;r.swap=14-d.phase*2;
    emit('note','龍盾換極，取得'+(r.shield>0?'負':'正')+'極');
  }
  if(p.grounded) {
    const i=fieldAt.findIndex(x=>roomNear(p.x,x,29));
    if(i>=0) r.pole=i?1:-1;
  }
  if(!r.shield) return;
  const opposite=r.shield!==r.pole;
  if(opposite && roomNear(p.x,clockCenter,37)) {
    r.shield=0;r.swap=11-d.phase;
    roomBreak(d,7,emit,'龍盾瓦解');return;
  }
  // 電極只施加水平牽引，仍可走出。不可越過競技場邊界。
  const force=roomSign(p.x)*(opposite?-1:1)*(20+d.phase*4);
  p.x=bound(p.x+force*STEP,clockBounds[0]+22,clockBounds[1]-9);
}
function worldLaws(d,p,emit,hurt) {
  const r=d.room,a=d.wind && d.mark;
  if(a?.choices && !a.done && p.grounded) {
    const i=doorAt.findIndex(x=>roomNear(x,p.x,34));
    if(i<0) a.blocked=false;
    if(i>=0 && !a.blocked) {
      const rule=a.choices[i];
      r.sealed.push(rule);r.laws=r.laws.filter(n=>n!==rule);a.done=true;
      roomBreak(d,8,emit,'已封印'+towerRules[rule]);
    }
  }
  if(r.laws.includes(0)) {
    r.cycle=(r.cycle+STEP)%8;
    r.lift=r.cycle>6.7?8-r.cycle:0;
    if(r.lift) {
      p.grounded=false;
      p.y=Math.max(118,p.y-STEP*220);p.vy=0;
    }
  } else r.lift=r.cycle=0;
  r.limit=r.laws.includes(2)?Math.max(157,r.limit-STEP*7):274;
  if(r.laws.includes(2) && Math.abs(p.x-clockCenter)>r.limit && p.grounded && !r.wait) {
    r.wait=2;hurt(5);p.x=clockCenter+roomSign(p.x)*(r.limit-26);
    emit('note','地板崩塌！回到中央');
  }
}
export function ghostAreas(track,index) {
  return track.map(path=>{
    const ghost=path[Math.min(index,path.length-1)];
    const reach=ghost.attack?60:22;
    const x=ghost.x+(ghost.attack?ghost.dir*24:0);
    return {...ghost,zone:roomRange(x,reach)};
  });
}
function moveRoom(d,m,p,emit,hurt) {
  const r=d.room,a=d.wind && d.mark;
  r.wait=roomDecay(r.wait);r.root=roomDecay(r.root);
  if(r.force) {
    p.x=bound(p.x+r.force*STEP,clockBounds[0]+22,clockBounds[1]-9);
    r.force*=.95;if(Math.abs(r.force)<1) r.force=0;
  }
  if(r.pool) {
    r.pool.life-=STEP;
    if(r.pool.life<=0) r.pool=null;
    else if(!r.wait && p.grounded && roomInside(p.x,r.pool.zone)) {hurt(4);r.wait=2.2;}
  }
  switch(d.tier) {
    case 1:
      if(a?.shape==='rail' && !a.armed && roomNear(p.x,a.pad,39)) {
        a.armed=true;emit('note','車擋就緒！跳過衝撞');
      }
      if(r.rush) {
        r.rush.age+=STEP;
        const t=r.rush.age,hold=r.rush.hold;
        m.x=clockCenter+r.rush.offset*bound(Math.min(t/.32,(hold+.55-t)/.55),0,1);
        if(t>hold+.55) r.rush=null;
      }
      break;
    case 2:processOxygen(d,p,emit,hurt);break;
    case 3:
      r.reverse=roomDecay(r.reverse);r.lock=roomDecay(r.lock);
      if(r.mirrors && a?.key==='swap' && !a.swapped && d.wind<d.duration*.63) {
        changeMask(r,m,1);a.swapped=true;emit('note','鏡面換位，重新找黑影');
      }
      break;
    case 4:coolFurnace(d,p,emit,hurt);break;
    case 6:chargeDragon(d,p,emit);break;
    case 9:worldLaws(d,p,emit,hurt);break;
  }
}
// 技能預警、命中及測試都讀同一份鎖定區間。
export function roomContact(d,p) {
  const a=d.mark,r=d.room;
  if(a.done) return false;
  switch(a.shape) {
    case 'mask':case 'choice':case 'vent':return true;
    case 'beat':if(!p.grounded) return true;break;
    case 'pole':return !!r.shield;
    case 'quiet':return r.noise>0;
    case 'jump':case 'rail':if(p.y<=BASE-32) return false;break;
  }
  const inside=a.zones.some(zone=>roomInside(p.x,zone));
  return a.safe?!inside:inside;
}
function resolveRoom(d,m,p,emit,hurt) {
  const a=d.mark,r=d.room,move=raidRooms[d.tier].moves[a.key];
  d.flash=.34;d.rest=r.chain ? .52 : [0,3.55,3,2.45][d.phase];
  if(a.shape==='trace') {
    r.play={tracks:a.tracks,frame:0,hit:false,damage:move.hit};d.rest=3.8;return;
  }
  const hit=roomContact(d,p);
  if(hit) {
    hurt(move.hit,a.shape==='jump');
    if(a.key==='current') r.force=a.side*380;
    if(a.key==='bind') r.root=.8;
  } else d.dodges++;
  if(a.key==='flood' && a.refilled) r.bubble=clockCenter-roomSign(r.bubble)*86;
  if(a.key==='spill' || a.key==='punch') r.pool={zone:a.zones[0],life:a.key==='spill'?6:3};
  if(a.key==='stalk' || a.key==='hush') r.hidden=false;
  if(a.shape==='rail') {
    r.rush={age:0,hold:a.armed?2.65:.65,offset:a.side*(a.armed?155:90)};
    if(a.armed) {
      r.plates=Math.max(0,r.plates-1);r.chain=0;d.rest=4.25;
      roomBreak(d,7,emit,'撞上車擋，裝甲破裂');
    }
  }
  if(a.shape==='mask') {r.mirrors=null;m.x=clockCenter;}
  if(!hit && (a.key==='hush' || a.key==='flood' || a.key==='tear')) roomBreak(d,6,emit,'抓到破綻');
  if(a.shape==='beat') {
    if(!hit) {r.score++;emit(['lowKey','midKey','highKey'][r.notes[a.beat]]);}
    if(a.beat<2) {
      a.beat++;a.zones=[roomRange(keysAt[r.notes[a.beat]],39)];
      d.flash=0;d.wind=d.duration;
    } else if(r.score===3) roomBreak(d,8,emit,'演奏中斷');
  }
}
export function stepRoom(d,m,p,emit,damage) {
  const r=d.room;
  const hurt=(amount,wave=false)=>{d.hits++;damage(amount,wave);};
  d.flash=roomDecay(d.flash);d.open=roomDecay(d.open);
  m.hurt=roomDecay(m.hurt);m.ice=roomDecay(m.ice);
  moveRoom(d,m,p,emit,hurt);
  if(r.play) {
    const play=r.play,ghosts=ghostAreas(play.tracks,Math.floor(play.frame/6));
    if(!play.hit && ghosts.some(g=>roomInside(p.x,g.zone) && Math.abs(p.y-g.y)<48)) {hurt(play.damage);play.hit=true;}
    if(++play.frame>=126) {
      if(!play.hit) {d.dodges++;roomBreak(d,7,emit,'逃出墨影');}
      r.play=null;
    }
  }
  if(!d.wind) {
    d.rest-=STEP;
    if(d.rest<=0) windRoom(d,m,p,emit);
    return;
  }
  d.wind=roomDecay(d.wind);
  if(!d.wind) resolveRoom(d,m,p,emit,hurt);
}
