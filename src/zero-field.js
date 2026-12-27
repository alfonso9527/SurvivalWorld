import { zeroJobs, zeroTier } from './zero-data.js';
import { zeroReady, zeroTrust } from './zero.js';
import { monster } from './data.js';

// 井道以分身進入。玩家的本體、技能冷卻與主街狀態不會被試探或撤回覆蓋。
export const zeroGround=190;
export const zeroWidth=1190;
export function zeroStart(s) {
  if(!zeroReady(s)) return null;
  const z=s.elevator.zero,index=z.log.length,j=zeroJobs[index],level=zeroTier(z);
  const trust=zeroTrust(z),kind=z.kind,allied=trust>=2;
  const max=4+(kind==='leaf'?level+1:0)+Number(allied);
  const enemies=j.mobs.concat(trust<0?[190]:[]).map((x,i)=>{
    const boss=index===5 && x===1012,hp=boss?7:2+Number(index>=3);
    return {...monster(x,boss),y:zeroGround,origin:x,kind:boss?'king':i%2?'runner':'cub',hp,max:hp,rest:0};
  });
  return {index,kind,level,allied,bent:z.bent,x:69,y:zeroGround,dir:1,vy:0,step:0,
    hearts:max,max,age:0,walk:0,noise:0,immune:0,pulse:0,drone:0,ray:null,started:false,
    lost:'',note:'',ttl:0,enemies,walking:false};
}
export const hotRail=(r,x)=>!r.bent && (r.index!==4 || (r.age+x/256)%2.4<1.4);
export const zeroTarget=r=>zeroJobs[r.index].stops[r.step];
export function zeroPrompt(r) {
  const target=zeroTarget(r);
  if(r.lost || !target) return r.lost || '訊號已接通';
  if(r.ttl>0) return r.note;
  if(r.index===5 && r.step===2 && r.enemies.length) return '先清除 '+r.enemies.length+' 隻殘影 '+(r.enemies[0].x<r.x?'←':'→');
  const dx=target[0]-r.x;
  return Math.abs(dx)<=42?'E · '+target[1]:(dx<0?'← 左行':'右行 →')+'　'+target[1]+'　'+Math.ceil(Math.abs(dx)/10)+' m';
}
function zeroShock(r,msg) {
  if(r.immune>0) return;
  r.immune=1.45;r.hearts--;r.ttl=.83;r.note=msg+' · 護盾 −1';
  if(!r.hearts) r.lost='分身護盾耗盡';
}
function zeroPulse(r,m,damage) {
  m.hp=Math.max(0,m.hp-damage);m.hurt=.21;
  m.x+=m.x>r.x?10:-10;
}
export function zeroStep(r,input,dt) {
  if(r.lost || !zeroTarget(r)) return;
  const direction=Number(!!input.right)-Number(!!input.left);
  const j=zeroJobs[r.index],swift=r.kind==='fold',rune=r.kind==='rune';
  if(!r.started && !direction && !input.jump && !input.hit && !input.use) return;
  r.started=true;r.age+=dt;
  for(const k of ['immune','ttl','pulse','drone']) r[k]=Math.max(0,r[k]-dt);
  if(r.ray && (r.ray.life-=dt)<=0) r.ray=null;
  if(r.index===3 && !r.bent && r.age>=35) {r.lost='洪水漫過月台';return;}
  if(direction) r.dir=direction;
  if(input.jump && r.y===zeroGround) r.vy=swift?-415:-371;
  r.vy+=1000*dt;r.y+=r.vy*dt;
  if(r.y>=zeroGround) {r.y=zeroGround;r.vy=0;}
  r.walking=!!direction;
  const speed=156+(swift?30+10*r.level:0);
  if(direction) r.walk+=dt*13;
  r.x=Math.min(zeroWidth-27,Math.max(23,r.x+dt*(direction*speed-(r.index===2 && !r.bent && !r.vy?38:0))));
  if(!r.bent) {
    for(const x of j.waves) if(hotRail(r,x) && Math.abs(r.x-x)<22 && r.y>zeroGround-13) zeroShock(r,'電弧');
    if(r.index===1) {
      r.noise=direction && !r.vy?r.noise+dt:0;
      if(r.noise>=1.5) {zeroShock(r,'聲音暴露');r.noise=0;}
    }
  }
  if(r.lost) return;
  if(input.hit && !r.pulse) {
    r.pulse=.33;
    for(const m of r.enemies) if(Math.abs(m.x-r.x)<(rune?155:111)) zeroPulse(r,m,rune?1+r.level:1);
  }
  if(!r.drone && (r.kind==='forge' || r.allied)) {
    const m=r.enemies.find(e=>e.hp && Math.abs(e.x-r.x)<208);
    if(m) {
      r.drone=r.kind==='forge'?.85-.13*r.level:1.1;
      r.ray={x:m.x,life:.15};zeroPulse(r,m,1);
    }
  }
  for(const m of r.enemies) {
    if(!m.hp) continue;
    const dx=r.x-m.x;
    m.hurt=Math.max(0,m.hurt-dt);
    m.dir=Math.sign(dx)||m.dir;
    m.vx=(Math.abs(dx)<200 || r.index===5 && r.step===2) && Math.abs(dx)>16 && !m.hurt?m.dir*(m.big?60:78):0;
    m.x+=m.vx*dt;
    if(Math.abs(dx)<(m.big?34:22) && r.y>zeroGround-(m.big?55:32) && !m.hurt) zeroShock(r,'殘影碰撞');
  }
  r.enemies=r.enemies.filter(m=>m.hp);
  const target=zeroTarget(r);
  if(!r.lost && input.use && Math.abs(target[0]-r.x)<=42 &&
    !(r.index===5 && r.step===2 && r.enemies.length)) {
    r.step++;r.ttl=0;
    r.hearts=Math.min(r.max,r.hearts+1);
  }
}
