import { rect, glow, fade, poly, line, seed, surface } from './paint.js';
import { BASE } from '../src/data.js';
import { clockBounds, clockCenter } from '../src/raid-data.js';

// 塔壁保留在離屏畫布，只有齒輪、守衛和落招範圍逐幀重繪。
function clockRing(c,x,y,r,color,width) {
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function cogs(c,x,y,r,a,ink,edge) {
  c.save();c.translate(x,y);c.rotate(a);
  clockRing(c,0,0,r*.86,ink,r*.21);
  clockRing(c,0,0,r*.76,edge,2);
  for(let i=0;i<24;i++) {
    c.rotate(Math.PI/12);
    rect(c,-r*.064,-r*1.05,r*.128,r*.19,ink);
    if(!(i%4)) rect(c,-r*.06,-r*.76,r*.12,r*.74,ink);
  }
  clockRing(c,0,0,r*.22,ink,r*.14);
  c.restore();
}
export function clockTower() {
  const c=surface(1440,360),rng=seed(140);
  fade(c,0,0,1440,270,'#100f26','#18465c');
  glow(c,710,128,356,'#33b1c099',.62);
  for(let i=0;i<430;i++) rect(c,rng()*1440,rng()*260,1,1,'#fff3b999');
  for(let x=0;x<1440;x+=19) {
    const y=150+Math.floor(70*rng());
    rect(c,x,y,18,264-y,'#102232');
    poly(c,[[x,y],[x+9,y-12-rng()*22],[x+18,y]],'#102232');
    for(let j=y+7;j<264;j+=10) if(rng()<.5) rect(c,x+7,j,3,5,'#ffbc6888');
  }
  for(let i=-5;i<=5;i++) {
    const x=clockCenter+150*i;
    clockRing(c,x,118,74,'#121727',13);
    clockRing(c,x,118,66,'#987454',2);
    for(let j=-2;j<=2;j++) rect(c,x+j*22,118-Math.sqrt(4356-(j*22)**2),3,220,'#101c3199');
    for(const offset of [108,180,220]) rect(c,x-68,offset,136,3,'#152330');
    rect(c,x+63,0,24,264,'#121528');rect(c,x+67,0,5,264,'#343050');
    for(const y of [48,104,225]) {
      rect(c,x+58,y,34,11,'#5c4146');rect(c,x+58,y,34,2,'#eabc6f');
      rect(c,x+60,y+9,30,2,'#2a1728');
    }
    for(let j=0;j<15;j++) {
      rect(c,x-52,j*9,5,7,'#151727');rect(c,x-51,j*9,1,7,'#735844');
    }
    glow(c,x-49,140,39,'#ffa2499c');rect(c,x-55,132,12,17,'#552c35');rect(c,x-53,135,8,11,'#ffd57a');
    rect(c,x-51,136,4,8,'#fff9ce');
    cogs(c,x,248,51,.4*i,'#101223','#3b3840');
  }
  for(const x of clockBounds) {
    rect(c,x-12,0,24,264,'#1f192a');rect(c,x-2,0,4,250,'#bc815a');
    for(let y=25;y<264;y+=38) poly(c,[[x-9,y],[x,y-15],[x+9,y],[x,y+15]],'#ffcc79');
  }
  fade(c,0,BASE,1440,98,'#2d2b47','#0b1021');
  for(let i=0;i<1440;i+=35) {
    rect(c,i,BASE,34,8,'#736579');rect(c,i,BASE,34,2,'#ffe0a4');
    rect(c,i+4,BASE+10,28,9,'#151727');rect(c,i+9,BASE+11,16,2,'#936450');
    rect(c,i+11,BASE+27,1,70,'#453449');
  }
  return c.canvas;
}
export function towerMotion(c,scene,t,d) {
  c.drawImage(scene,0,0);
  for(const sign of [-1,1]) {
    cogs(c,clockCenter+sign*263,110,73,sign*t*.14,'#252235','#674d49');
    cogs(c,clockCenter+sign*162,200,63,-sign*t*.18,'#272135','#755547');
  }
  glow(c,clockCenter,BASE-88,196,d.open?'#6cf5da99':d.phase===3?'#eb395e99':'#ffaf4255');
}
export function clockGuardian(c,m,d,t) {
  const power=d.wind?1-d.wind/d.duration:0,smash=d.flash/.32;
  const gold='#f5bd6e',brass='#ad6240',shadow='#1d1325',steel='#414460';
  const gem=d.open?'#65ffce':d.wind?'#ff624f':['#81edff','#d5a1ff','#ff9267'][d.phase-1];
  c.save();c.translate(m.x,BASE-87+Math.sin(t*2.7)*3+smash*7);
  cogs(c,0,0,75,t*(d.phase===2?-.21:.16),brass,gold);
  clockRing(c,0,0,60,shadow,12);
  clockRing(c,0,0,54,gold,2);
  for(let j=0;j<12;j++) {
    c.rotate(Math.PI/6);rect(c,-1,-64,3,7,j%3?gold:'#fff6d7');
  }
  for(const sign of [-1,1]) {
    c.save();c.scale(sign,1);
    // 表盤兩側的臂甲上提蓄力，指針和拳套共用同一個落點時刻。
    const lift=(d.mark?.key==='sweep' && sign!==m.dir?0:power*36);
    const y=13-lift+smash*28+Math.cos(t*3)*3;
    poly(c,[[7,6],[30,8],[47,64],[11,52],[0,72]],'#501c37');
    poly(c,[[9,19],[18,13],[38,57],[20,48]],'#a63946');
    poly(c,[[34,-29],[87,-50],[75,-21],[91,-18],[68,7],[42,2]],shadow);
    poly(c,[[40,-27],[82,-45],[60,-14],[43,-9]],gold);
    poly(c,[[43,-22],[70,-36],[58,-17],[43,-13]],brass);
    const swipe=d.mark?.key==='sweep' && sign===m.dir?smash:0;
    if(swipe) {
      poly(c,[[45,-10],[157,-35],[195,-3],[148,19],[61,19]],'#ffc07977');
      line(c,52,5,181,-5,'#ffdd92',3);
    }
    c.translate(69+swipe*52,y);
    poly(c,[[-19,-12],[-10,-23],[16,-21],[26,-5],[21,23],[0,31],[-20,18]],shadow);
    poly(c,[[-16,-12],[-8,-19],[14,-18],[21,-4],[17,17],[-1,23],[-16,14]],steel);
    rect(c,-16,-9,36,6,brass);rect(c,-16,-10,35,3,gold);
    for(let k=0;k<4;k++) {
      const x=k*9-16,v=k===0||k===3?2:6;
      rect(c,x,v,8,15,brass);rect(c,x,v,7,9,gold);rect(c,x,v,7,2,'#fff2c6');
    }
    glow(c,3,-8,24,gem+'88');
    poly(c,[[-3,-9],[3,-17],[9,-9],[3,-2]],gem);
    c.restore();
  }
  poly(c,[[0,-51],[40,-28],[30,19],[0,59],[-30,19],[-40,-28]],shadow);
  poly(c,[[0,-39],[35,-25],[24,18],[0,52],[-24,18],[-35,-25]],gold);
  poly(c,[[0,-37],[30,-23],[17,18],[0,46],[-17,18],[-30,-23]],steel);
  clockRing(c,0,11,18,shadow,11);clockRing(c,0,11,21,brass,4);clockRing(c,0,11,17,gold,2);
  glow(c,0,11,28,gem+'b0');
  c.save();c.translate(0,11);c.rotate(t*.6+power*5);rect(c,-1,-16,3,17,gem);rect(c,0,-1,11,3,'#fff2c8');c.restore();
  poly(c,[[-35,-58],[-13,-43],[0,-68],[13,-43],[35,-58],[25,-20],[0,-6],[-25,-20]],shadow);
  poly(c,[[-31,-50],[-11,-36],[0,-62],[11,-36],[31,-50],[22,-27],[0,-17],[-22,-27]],gold);
  poly(c,[[0,-53],[11,-32],[0,-18],[-11,-32]],brass);
  poly(c,[[0,-46],[5,-33],[0,-25],[-5,-33]],gem);
  for(const sign of [-1,1]) {
    c.save();c.scale(sign,1);
    line(c,5,-15,18,-21,gem,3);c.restore();
  }
  if(d.open || m.hurt>.095) glow(c,0,10,43,d.open?'#8affefb0':'#fff2be70');
  if(d.wind) {
    c.beginPath();c.arc(0,0,69,-Math.PI/2,Math.PI*(2*power-.5));c.strokeStyle='#fff9bd';c.lineWidth=4;c.stroke();
  }
  c.restore();
}
// 危險地面與安全光柱都依招式鎖定時的區間繪製。標線在前景，夥伴聚集也看得見。
export function clockWarning(c,d) {
  if(!d.wind && !d.flash) return;
  const {key,left,right}=d.mark,launch=!d.wind,w=right-left;
  const progress=launch?1:1-d.wind/d.duration;
  const safe=key==='refuge',color=safe?'#59ffbd':key==='wave'?'#ffbd65':'#ff594f';
  const h=key==='wave'?32:launch?172:85;
  c.save();
  if(launch) c.globalAlpha=d.flash/.32;
  const band=(a,b,ink)=>{
    fade(c,a,BASE-h,b-a,h,ink+'00',ink+(launch?'d0':'76'));
    rect(c,a,BASE-3,b-a,5,ink);
    rect(c,a,BASE-h,2,h,ink);rect(c,b-2,BASE-h,2,h,ink);
  };
  if(safe) {
    band(clockBounds[0],left,'#ff5346');band(right,clockBounds[1],'#ff5346');
    poly(c,[[(left+right)/2-10,BASE-88],[(left+right)/2+10,BASE-88],[(left+right)/2,BASE-76]],color);
  }
  band(left,right,color);
  rect(c,left,BASE+4,w,5,'#21172b');
  rect(c,left,BASE+4,w*progress,5,'#fff7bf');
  if(key==='wave') {
    for(let x=left+12;x<right;x+=35) {
      line(c,x-5,BASE-9,x,BASE-15,color,2);line(c,x,BASE-15,x+5,BASE-9,color,2);
    }
  }
  c.restore();
}
