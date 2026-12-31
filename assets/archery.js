import { solarCrest } from './legend-arts.js';
import { mirrorTrail, huntReticle, huntImpact } from './bow-hunt.js';
import { BASE } from '../src/data.js';
import { rect, line, poly, glow } from './paint.js';
import { readBow, bowPerfect } from '../src/bow-state.js';
import { sunArc } from '../src/bow-sun.js';

// 弓臂上下對稱，拉弦時弦扣跟著後手收回；放箭後短暫震動。
function wingBow(c,pull,gold) {
  const edge=gold?'#fff3ac':'#acffe2',mid=gold?'#ffb638':'#30cabb',shade=gold?'#af4813':'#176798';
  for(const sign of [-1,1]) {
    c.save();c.scale(1,sign);
    line(c,-5,19,-5-pull,0,gold?'#fff0ad':'#d2feff');
    poly(c,[[-6,20],[-1,16],[3,10],[3,5],[1,1],[-3,1],[-1,9],[-3,14],[-8,17]],'#30213a');
    poly(c,[[-6,19],[-1,15],[2,9],[1,4],[-1,2],[0,9],[-2,14],[-7,17]],mid);
    line(c,1,6,1,11,edge);line(c,0,11,-4,16,shade);
    poly(c,[[0,7],[7,11],[4,6],[1,4]],shade);
    poly(c,[[1,5],[8,11],[4,5],[1,3]],edge);
    line(c,-6,18,-4,19,'#ffce69');rect(c,-6,18,1,1,'#fffad6');
    c.restore();
  }
  rect(c,-2,-4,4,9,'#421e41');rect(c,-1,-3,2,7,'#ffc763');
  poly(c,[[1,0],[5,-3],[9,0],[5,3]],'#93542c');
  poly(c,[[2,0],[5,-2],[8,0],[5,2]],edge);rect(c,4,-1,2,2,'#fff');
}
function featherArrow(c,len,color) {
  rect(c,-len,-1,len-3,2,color);
  rect(c,-len,0,len-4,1,'#fff8db');
  poly(c,[[3,0],[-7,-4],[-5,0],[-7,4]],color);
  poly(c,[[2,0],[-5,-2],[-4,0],[-5,2]],'#fff');
  for(const k of [-1,1]) poly(c,[[-len+6,0],[-len+1,k*3],[-len-4,k*3],[-len,0]],color);
}
export function drawHandBow(c,p,t,hand) {
  const m=readBow(p.bow),held=m?.hold?.age||0,perfect=bowPerfect(held);
  const solar=m?.sun,age=solar?.age||0;
  const draw=solar?Math.min(1,age/sunArc.draw)*Math.min(1,Math.max(0,(2.65-age)*3)):0;
  const volley=solar && age>=sunArc.draw && age<sunArc.draw+sunArc.count*sunArc.interval;
  const pullBack=volley?((age-sunArc.draw)/sunArc.interval)%1:draw*Math.max(0,1-(age-sunArc.draw-sunArc.count*sunArc.interval)*4);
  const q=Math.max(0,1-p.swing/.13),kick=volley?Math.sin(pullBack*Math.PI):Math.sin(q*Math.PI);
  const pull=solar?3+11*pullBack:held?Math.min(14,held*24):p.swing?3+10*(1-q)**5-3*Math.sin(q*11)*kick:3;
  c.save();c.translate(3,-17);c.rotate(solar?-.6*draw+.34*kick:p.swing || held?m?.angle||0:.4+.06*Math.sin(t*3));
  line(c,0,0,12,0,'#191b32',5);line(c,0,0,12,0,'#49b7a4',3);
  c.translate(12-2*kick,0);wingBow(c,pull,perfect || solar);
  if(p.swing && !held){
    c.save();c.globalAlpha*=1-q;
    for(const s of [-1,1]){
      const x=9+q*32;
      poly(c,[[x,0],[x-9,s*6],[x-15,s*16],[x-8,s*13],[x+4,0]],'#6bfedd');
      line(c,x-9,s*10,x+2,0,'#f4ffff');
    }
    c.restore();
  }
  if(perfect) glow(c,4,0,21,'#ffbf29da');
  if(held || solar && pullBack>.2 || p.swing && q<.23) {
    c.save();c.translate(21-pull,0);featherArrow(c,26,perfect || solar?'#ffa121':'#92edff');c.restore();
  }
  hand(-5-pull-9*kick,-3*kick);hand(0,1);c.restore();
}
function haloDisc(c,x,y,r,time) {
  c.save();c.translate(x,y);c.scale(r/8,r/8);
  glow(c,0,0,19,'#ff831acc');
  c.rotate(time);
  for(let j=0;j<8;j++) {
    c.rotate(Math.PI/4);
    poly(c,[[5,-2],[j%2?10:12,0],[5,2]],'#ffae34');
  }
  for(const [radius,color] of [[7,'#ff6a1c'],[6,'#ffd356'],[4,'#fff9ba']]) {
    c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fillStyle=color;c.fill();
  }
  c.restore();
}
function sunPoint(point,index) {
  const theta=index*2*Math.PI/sunArc.count-Math.PI/2;
  const large=point.target.big,r=large?57:38;
  return {x:point.x+r*Math.cos(theta),y:point.y-(large?82:58)+r*Math.sin(theta)};
}
function solarBow(c,p,s,t,visible) {
  const {age}=s,origin=p.x-p.dir*24,high=p.y-78;
  const {draw,flight,count,interval}=sunArc;
  c.save();
  c.globalAlpha=Math.min(1,age*6,Math.max(0,(2.65-age)*3));
  c.translate(origin,high);c.scale(p.dir,1);
  glow(c,0,0,130,'#ffc13a80');
  for(let i=0;i<3;i++) {
    c.beginPath();c.arc(0,0,48+i*9,t*(i+1),t*(i+1)+Math.PI*1.52);
    c.strokeStyle=['#fb831c','#fff3a3','#ffb63c'][i];c.lineWidth=1.2;c.stroke();
  }
  for(let j=0;j<20;j++) {
    const theta=j*.314+t;
    rect(c,Math.cos(theta)*59,Math.sin(theta)*59,2,2,'#fffab1');
  }
  c.scale(4.3,4.3);
  wingBow(c,Math.min(12,age*18)*Math.max(0,1-(Math.max(0,age-draw))*.8),true);
  c.restore();
  for(const pt of s.points) {
    if(!visible(pt)) continue;
    for(let j=0;j<count;j++) {
      const {x,y}=sunPoint(pt,j),f=(age-draw-j*interval)/flight;
      if(f<1) haloDisc(c,x,y,Math.min(1,age*4)*(pt.target.big?10:6),t+j);
      else if(f<2.15) {
        const k=(f-1)/1.15;
        c.save();c.globalAlpha=1-k;
        glow(c,x,y,42+63*k,'#ffc31cc7');
        for(let ray=0;ray<9;ray++) {
          const a=ray*.698+j;
          const x0=x+Math.cos(a)*52*k,y0=y+Math.sin(a)*52*k;
          rect(c,x0,y0,3,3,'#fff4b6');
        }
        c.beginPath();c.arc(x,y,8+sunArc.radius*k,0,Math.PI*2);
        c.lineWidth=2;c.strokeStyle='#ffb84c';c.stroke();c.restore();
      }
    }
  }
}
export function archeryBack(c,p,t,hero,visible,cam=p.x-320,w=640) {
  const m=readBow(p.bow);
  if(!m) return;
  if(m.sun){solarCrest(c,p,m.sun,cam,w);solarBow(c,p,m.sun,t,visible);}
  if(m.buff.ghost) {
    c.save();c.globalAlpha=.48;hero(c,{...p,x:m.ghostX},t,false);c.restore();
  }
  for(let j=0;j<m.clones;j++) {
    const a=j*2*Math.PI/m.clones+m.seconds*.32;
    const swapped=m.buff.swap && j===m.swapIndex;
    const x=swapped?m.swapX:p.x+Math.cos(a)*82,y=swapped?p.y:p.y-73+Math.sin(a)*37;
    c.save();c.translate(x,y);c.scale(.74,.74);
    glow(c,0,-20,46,'#5a92ffad');
    c.globalAlpha=m.sun?.24:.56;
    const firing=m.twelve && m.huntShot && m.seconds-m.huntShot.at<.16;
    const dir=firing?Math.sign(m.huntShot.x-x)||p.dir:p.dir;
    hero(c,{...p,x:0,y:0,dir,swing:firing?.16-(m.seconds-m.huntShot.at):p.swing,grounded:false,hurt:0},t,false);
    c.globalCompositeOperation='lighter';
    glow(c,0,-21,28,'#51a6eeab');c.restore();
    if(m.twelve) mirrorTrail(c,m,j,x,y-16,featherArrow);
    else if(m.lock?.hp && p.swing>.06 && !m.sun) {
      c.beginPath();c.moveTo(x,y-16);c.lineTo(m.lock.x,m.lock.y-25);
      c.strokeStyle='#7bcbff6e';c.lineWidth=.8;c.stroke();
    }
  }
  if(m.buff.domain || m.buff.gate) {
    const n=m.buff.domain?6:3;
    for(let j=0;j<n;j++) {
      const x=p.x+(j-(n-1)/2)*64,y=p.y-137+Math.sin(t*3+j)*9;
      glow(c,x,y,34,'#9877ffad');haloDisc(c,x,y,4,t);
    }
  }
}
export function archeryFront(c,p,t,visible) {
  const m=readBow(p.bow);
  if(!m) return;
  const o=m.lock;
  if(o?.hp>0 && visible(o)) {
    const x=o.x,y=o.y-(o.big?83:50),n=m.targets.get(o)?.stuck||0;
    c.save();c.translate(x,y);
    const color=m.pinned===o?'#ffbd54':'#75ffdf';
    for(let j=0;j<4;j++) {
      c.rotate(Math.PI/2);
      rect(c,6,10,6,2,color);rect(c,10,6,2,5,color);
    }
    if(n && !huntReticle(c,m,o,t)) {
      c.fillStyle='#09172bde';c.fillRect(-26,-26,52,13);
      c.fillStyle=color;c.font='bold 10px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('留矢 '+n,0,-19);
    }
    c.restore();
  }
  if(m.shield) {
    c.beginPath();c.arc(p.x,p.y-25,29,0,Math.PI*2);c.lineWidth=1;c.strokeStyle='#67e8fa';c.stroke();
  }
  if(m.buff.orbit) for(let j=0;j<4;j++) haloDisc(c,p.x+Math.cos(t*4+j*1.57)*38,p.y-24+Math.sin(t*4+j*1.57)*17,3,t);
  for(const a of m.arrows) {
    const k=Math.min(1,(.26-a.life)*6.5),gold=a.kind==='pierce',star=a.kind==='star';
    const n=Math.min(a.n,4);
    for(let j=0;j<n;j++) {
      const angle=j*Math.PI/2;
      const x=a.kind==='cross'?a.toX+90*Math.cos(angle):a.kind==='domain'?a.toX+100*Math.cos(angle+t):a.x;
      const y=a.kind==='cross'?a.toY+80*Math.sin(angle):a.kind==='domain'?(j%2?280:22):a.y;
      const arc=(j-(n-1)/2)*12;
      c.save();c.globalAlpha=Math.min(1,a.life*10);
      c.translate(x+(a.toX-x)*k,y+(a.toY-y)*k+arc*Math.sin(Math.PI*k));
      c.rotate(Math.atan2(a.toY-y+arc*Math.PI*Math.cos(Math.PI*k),a.toX-x));
      if(j===0 && !m.sun && k<1){
        const len=gold?61:29;
        poly(c,[[-len-12,0],[-7,-3],[0,0],[-7,3]],gold?'#ffb534a5':star?'#aa6bffaf':'#53ffc47d');
      }
      c.scale(gold?1.4:.77,gold?1.1:.7);
      featherArrow(c,27,gold?'#ffb335':star?'#c78fff':a.kind==='back'?'#ff8c94':'#6df7da');
      c.restore();
    }
  }
  if(m.sun) for(const point of m.sun.points) {
    for(let j=0;j<sunArc.count;j++) {
      const k=(m.sun.age-sunArc.draw-j*sunArc.interval)/sunArc.flight;
      if(k<0 || k>1) continue;
      const {x,y}=sunPoint(point,j);
      const x0=p.x-p.dir*24,y0=p.y-78;
      c.save();c.translate(x0+(x-x0)*k,y0+(y-y0)*k-48*Math.sin(k*Math.PI));
      c.rotate(Math.atan2(y-y0-48*Math.PI*Math.cos(k*Math.PI),x-x0));
      c.scale(2.5,1.85);glow(c,-12,0,33,'#ffa018c2',.28);featherArrow(c,34,'#ffbc28');c.restore();
    }
  }
  huntImpact(c,p,m,visible,featherArrow);
  const burns=new Set(m.burns.map(b=>b.target));
  for(const b of burns) if(b.hp>0 && visible(b)) {
    const y=b.y??BASE;glow(c,b.x,y-18,34,'#ff622296');
    for(let j=0;j<7;j++) {
      const f=(t*2+j*.29)%1;
      rect(c,b.x-15+j*5,y-4-f*28,2,6-f*4,j%2?'#ff711a':'#ffdb56');
    }
  }
}
