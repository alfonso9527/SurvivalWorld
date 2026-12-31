import { flyingRegalia } from './royal-arsenal.js';
import { seatSprite } from './court-sheet.js';
import { courtSeat, courtStats, courtRig } from '../src/sovereign.js';
import { readReaper } from '../src/legion-battle.js';
import { rect, poly, glow, line, textAt } from './paint.js';
import { maskedSovereign } from './reaper-regalia.js';
import { hero } from './actors.js';
import { drawSpiritFrame } from './spirit-atlas.js';

const enamel='#121e49',royalEdge='#629ddc',iceLight='#81f9ff',bronze='#e4b366',voidPlate='#060c22';
function sealRing(c,x,y,r,tilt,t,tint){
  c.save();c.translate(x,y);c.scale(1,tilt);c.rotate(t);
  c.strokeStyle=tint;c.lineWidth=1.5;
  for(const n of [r,r*.84]){c.beginPath();c.arc(0,0,n,0,Math.PI*2);c.stroke();}
  for(let j=0;j<16;j++){
    c.rotate(Math.PI/8);
    poly(c,[[0,r-1],[3,r*.91],[0,r*.8],[-3,r*.91]],j%4?tint:bronze);
    if(j%4===0)line(c,0,r*.84,0,r*.67,tint,2);
  }
  c.restore();
}
function boneChair(c){
  poly(c,[[-23,4],[-25,-52],[-13,-41],[0,-61],[14,-41],[25,-52],[23,4]],bronze);
  poly(c,[[-21,3],[-23,-47],[-13,-38],[0,-57],[14,-38],[23,-47],[21,3]],enamel);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    poly(c,[[16,3],[18,-34],[31,-48],[26,-24],[30,-28],[23,1]],voidPlate);
    line(c,19,-30,29,-44,royalEdge,2);line(c,19,-19,26,-28,iceLight);
    rect(c,15,-18,10,20,royalEdge);rect(c,16,-15,8,16,enamel);
    poly(c,[[14,-18],[20,-26],[26,-18],[20,-13]],bronze);
    poly(c,[[17,-19],[20,-24],[23,-19],[20,-15]],iceLight);
    c.restore();
  }
  rect(c,-27,0,54,6,voidPlate);rect(c,-27,0,54,2,bronze);
  poly(c,[[-18,5],[18,5],[0,13]],royalEdge);poly(c,[[-11,5],[11,5],[0,11]],enamel);
}
function soulTorch(c,x,y,t){
  c.save();c.translate(x,y);
  const dx=Math.sin(t*6)*3;
  glow(c,0,-4,19,'#00bbffc9');
  poly(c,[[0,4],[-5,-1],[-2,-10],[0,-6],[dx,-19],[5,-4],[4,2]],'#147bed');
  poly(c,[[0,3],[-3,-1],[dx,-12],[4,-2]],iceLight);
  poly(c,[[-2,1],[1,-6],[2,1]],'#ffffff');c.restore();
}
function carriers(c,t,stride,rail){
  const ivory='#ffefcf',shade='#8983a3';
  for(let i=0;i<4;i++){
    const phase=t*13+i*Math.PI,step=Math.sin(phase)*stride;
    c.save();c.translate((i-1.5)*34,0);
    for(const side of [-1,1]){
      const foot=side*(4+step*6),knee=side*4+Math.max(0,side*Math.cos(phase))*stride*5;
      const heel=-3-Math.max(0,Math.cos(phase)*side)*stride*5;
      for(const [col,w] of [[voidPlate,5],[shade,3],[ivory,1]]){
        line(c,side*3-w/2,-16,knee-w/2,-10,col,w);
        line(c,knee-w/2,-10,foot-w/2,heel,col,w);
      }
      rect(c,foot-2,heel,7,3,voidPlate);rect(c,foot-1,heel,5,1,bronze);
    }
    c.translate(0,rail);
    poly(c,[[-8,8],[7,6],[10,24],[0,20],[-10,25]],voidPlate);
    for(let j=0;j<3;j++){
      line(c,-5,10+3*j,0,12+3*j,ivory);line(c,0,12+3*j,5,10+3*j,shade);
    }
    rect(c,-7,18,14,3,bronze);rect(c,-2,18,4,3,iceLight);
    for(const s of [-1,1]){
      line(c,s*7,10,s*11,14,shade,3);line(c,s*11,14,s*12,0,ivory,2);
      poly(c,[[s*4,6],[s*9,5],[s*13,11],[s*6,13]],bronze);
      poly(c,[[s*5,7],[s*9,6],[s*11,10],[s*6,12]],enamel);
      rect(c,s*12-2,-1,5,5,ivory);
    }
    const skull=[[-8,-2],[-5,-7],[4,-7],[8,-3],[8,4],[5,6],[5,10],[-3,10],[-4,6],[-8,4]];
    c.save();c.scale(1.2,1.2);poly(c,skull,voidPlate);c.restore();poly(c,skull,shade);
    poly(c,[[-6,-3],[-3,-6],[5,-6],[7,-2],[7,4],[4,5],[4,9],[-2,9],[-3,5],[-6,3]],ivory);
    for(const x of [-4,3]){
      rect(c,x,0,4,4,voidPlate);rect(c,x+1,1,3,2,iceLight);glow(c,x+2,1,5,'#00ddffbb');
    }
    rect(c,1,4,2,2,voidPlate);
    for(let j=0;j<3;j++)rect(c,j*2,7,1,3,voidPlate);
    c.restore();
  }
  rect(c,-70,rail-11,140,6,voidPlate);rect(c,-70,rail-10,140,2,bronze);
  for(const s of [-1,1]){
    for(const u of [0,1,2]){
      const x=s*(26+u*12);
      poly(c,[[x-6,rail-8],[x+6,rail-8],[x,rail]],u===1?bronze:enamel);
    }
    rect(c,s*67-3,rail-16,6,14,bronze);
    rect(c,s*67-5,rail-19,10,5,enamel);
    soulTorch(c,s*67,rail-19,t+s);
  }
}
function courtPlumes(c,t,length,tint){
  for(let j=0;j<8;j++){
    const l=length*(1-j*.054);
    c.save();c.rotate(-.9+j*.178+.04*Math.sin(t*2-j*.4));
    poly(c,[[0,0],[l*.57,-14],[l,-18],[l-13,1],[l*.56,7],[4,9]],voidPlate);
    poly(c,[[7,1],[l*.53,-11],[l-2,-16],[l-15,-2],[l*.54,4]],j%2?'#1b367c':'#3147a0');
    poly(c,[[15,0],[l*.65,-4],[l-2,-16],[l*.72,-3]],tint);
    c.restore();
  }
}
function courtChair(c,t,seat){
  const floating=seat===3,small=seat===2 || seat===4;
  const w=small?78:floating?123:98,h=small?90:126,top=small?-69:seat===1?-106:-97;
  if(floating){
    glow(c,0,-47,99,'#3763e9ac');
    sealRing(c,0,-45,61,1,t*.23,'#56d3ff91');
    for(const s of [-1,1]){
      c.save();c.scale(s,1);c.translate(22,-18);
      c.rotate(.09*Math.sin(2*t));courtPlumes(c,t,69,'#56caff');c.restore();
    }
  }
  if(!seatSprite(c,seat===1?0:1,0,top,w,h)){boneChair(c);return;}
  if(seat===1){
    for(const s of [-1,1]){
      glow(c,s*6,-78,8,'#00efffca');
      glow(c,s*31,-22,7,'#52ffffd6');
    }
  }else{
    glow(c,0,top+h*.08,11+3*Math.sin(4*t),'#59ffffb6');
    glow(c,0,top+h*.89,16,'#16d9ffff');
  }
}
function regentGauntlet(c,x,y,theta){
  c.save();c.translate(x,y);c.rotate(theta);
  for(let i=-2;i<=1;i++){
    const k=i*5;
    poly(c,[[-11,k],[-6,k-3],[10,k-1],[12,k+4],[-6,k+6],[-11,k+4]],voidPlate);
    poly(c,[[-9,k],[-6,k-1],[8,k],[9,k+3],[-6,k+4]],i===-2?bronze:royalEdge);
    rect(c,-4,k,10,3,enamel);
  }
  c.restore();
}
function armoredKing(c,t,v,power,kneel,reverse,palm){
  const n=v.stage,x=-98+power*8,y=-158+18*kneel+Math.sin(t*2)*2;
  const tint=n>=7?'#cf86ff':n>=6?'#ffe18a':iceLight;
  glow(c,x,y,117,'#2259c4ca');
  if(n>=4)sealRing(c,x,y,79,1,t*.24,tint+'99');
  if(n>=6)sealRing(c,x,y,85,1,-t*.42,bronze);
  if(n>=5)for(const side of [-1,1])for(let i=0;i<3;i++){
    c.save();c.translate(x,y+38);c.scale(side,1);c.rotate(-.38+.63*i);
    courtPlumes(c,t+i,146-21*i,tint);c.restore();
  }
  if(n>=8)for(let j=0;j<9;j++){
    const a=t*.5+j*Math.PI*2/9;
    glow(c,x+91*Math.cos(a),y+91*Math.sin(a),9,tint);
  }
  c.save();c.translate(x,y);
  poly(c,[[-54,44],[59,44],[62,-y-29],[13,-y-15],[-34,-y-11],[-92,-y-25]],'#140b37');
  for(let j=-4;j<=4;j++){
    const bottom=-y-7-4*Math.abs(j)+Math.sin(t*3+j)*6;
    const dx=10*Math.sin(t*2+j)-12;
    poly(c,[[j*14-19,47],[j*14+17,49],[j*19+dx+12,bottom-11],[j*19+dx,bottom]],j%2?'#341c6d':'#120f38');
    poly(c,[[j*14,65],[j*19+dx+2,bottom-11],[j*19+dx,bottom]],n>=3?'#8957a2':'#2849a1');
  }
  if(n<2)c.globalAlpha*=n?.91:.78;
  if(!seatSprite(c,2,0,-53,160,170))maskedSovereign(c,t,power);
  glow(c,0,35,17+5*power,tint+'a5');
  for(const s of [-1,1]){
    glow(c,6*s,-6,8,'#54ffffd6');
    if(n>=2)soulTorch(c,s*66,19,t+s);
  }
  c.restore();
  const hx=-163+62*power,hy=-70-29*power;
  for(const [sx,ex,ey] of [[x-58,hx,hy],[x+53,-17,-palm+20]]){
    const sy=y+36;
    c.save();c.translate(sx,sy);c.rotate(Math.atan2(ey-sy,ex-sx));
    const d=Math.hypot(ey-sy,ex-sx);
    for(const i of [0,1,2]){
      const a=d*.31*i,b=a+d*.42;
      poly(c,[[a,-11],[b,-16],[b-2,14],[a,11]],i===2?bronze:royalEdge);
      poly(c,[[a,-9],[b-2,-14],[b-4,12],[a,9]],voidPlate);
      poly(c,[[a,-8],[b-3,-12],[b-7,1],[a,4]],enamel);
    }
    c.restore();
  }
  c.save();c.translate(hx,hy);if(reverse)c.scale(-1,1);
  c.rotate(-.29+2.17*power);
  if(power>.18){
    c.beginPath();c.arc(0,0,142,-3,-1.56);c.arc(0,0,129,-1.56,-3,true);
    c.fillStyle='#79faff80';c.fill();
  }
  glow(c,0,-76,31,'#23c7ffaa',2.6);
  if(!seatSprite(c,3,0,-142,78,164))poly(c,[[-10,-20],[0,-139],[10,-20]],iceLight);
  regentGauntlet(c,0,2,0);c.restore();
}
function royalDebris(c,t,age){
  for(let i=0;i<34;i++){
    const x=(i*53%169-84)*(age+1)-38,y=-(i*17%145)-80*age+180*age*age;
    if(y>0)continue;
    c.save();c.translate(x,y);c.rotate(t*5+i);c.globalAlpha=1-age;
    glow(c,0,0,13,'#387fffcf');rect(c,-2,-6,4,12,i%3?iceLight:bronze);c.restore();
  }
}
export function regalRide(c,p,t,stride,gait,preview=false){
  const seat=courtSeat(p),m=preview?null:readReaper(p);
  const broken=m && m.t-m.shattered;
  if(!seat && !(m && broken<1))return;
  c.save();c.translate(p.x,p.y);c.scale(p.dir,1);
  if(m && broken<1)royalDebris(c,t,broken);
  if(!seat){c.restore();return;}
  const clock=m?.t??t,bob=Math.sin(clock*3)*2;
  const rig=courtRig(p,m,clock,stride),lift=rig.lift;
  if(seat===1)carriers(c,clock,stride,30-lift);
  else if(seat===2){
    for(let i=0;i<4;i++){
      c.save();c.translate(38+38*(i%2)+11*Math.floor(i/2),i<2?-10:0);
      c.globalAlpha=i<2?.64:.96;
      c.filter='grayscale(1) sepia(1) hue-rotate(154deg) saturate(4) brightness(.88)';
      drawSpiritFrame(c,'horse',t,1,stride>.1?(Math.abs(gait/6.28)+i*.23)%1:null,iceLight);
      c.filter='none';
      glow(c,-1,-20,35,'#297fff99');line(c,14,-34,20,-35,iceLight,2);c.restore();
    }
    line(c,8,-20,84,-14,bronze,2);
    for(const x of [-18,14]){
      glow(c,x,-14,20,voidPlate);sealRing(c,x,-14,14,1,gait,iceLight);
    }
  }else if(seat===3){
    sealRing(c,0,-4,86,.14,t*.5,'#68bcffbd');
    for(let j=0;j<10;j++){
      const a=t*1.25+j*.628,x=Math.cos(a)*76,y=-24+Math.sin(a)*10;
      poly(c,[[x,y-7],[x+3,y],[x,y+5],[x-3,y]],j%2?bronze:iceLight);
    }
    glow(c,0,-17,56,'#467bffad',.35);
    sealRing(c,0,-18+bob,50,.26,t,iceLight);
    sealRing(c,0,-11+bob,34,.25,-t,royalEdge);
  }else{
    const {stats:v,rise,kneel,scale:k}=rig;
    c.scale(k,k);
    const swing=m?(m.t-m.sword)/.44:2;
    const power=swing>=0 && swing<1?Math.sin(Math.PI*swing):0;
    sealRing(c,-40,-6,76+11*kneel,.17,-t,iceLight);
    c.save();c.globalAlpha*=Math.min(1,rise*3);
    c.translate(0,58*(1-rise));
    armoredKing(c,t,v,power,kneel,power>0 && m.swordDir!==p.dir,lift/k+58*(1-rise));c.restore();
    const palm=lift/k;
    if(rise<1)sealRing(c,-43,-168*rise,74,.19,t*3,bronze);
    poly(c,[[-32,-palm+11],[33,-palm+11],[17,-palm+26],[-16,-palm+27]],bronze);
    for(let i=-2;i<=2;i++)regentGauntlet(c,i*11,-palm+17-Math.abs(i)*2,Math.PI/2+i*.17);
    if(m && m.t-m.impact<.2)glow(c,-39,-100,110,'#ff555577');
    c.scale(1/k,1/k);
    if(!preview){
      rect(c,-67,5,134,14,voidPlate);rect(c,-66,6,132*v.hp/v.max,12,'#2c659b');
      c.save();c.scale(p.dir,1);
      const hp=n=>n>=1e8?(n/1e8).toFixed(2)+'億':n>=1e5?(n/1e4).toFixed(1)+'萬':Math.ceil(n);
      textAt(c,'真身 '+hp(v.hp)+' / '+hp(v.max),0,12,9,'#edffff');c.restore();
    }
  }
  c.translate(0,-lift);courtChair(c,t,seat);
  if(m?.b.nrClone)for(let j=-1;j<=1;j++)sealRing(c,j*28,-62+2*Math.sin(3*t+j),7,1,j+2*t,iceLight);
  c.restore();
  flyingRegalia(c,p,t,seat,lift,m);
  return {lift};
}
export function courtPreview(canvas,p,t){
  if(!canvas)return;
  const c=canvas.getContext('2d'),a=p.legion;
  const seat=a.court?.seat || (courtStats(a).load?4:3);
  const actor={...p,carry:null,legion:{...a,court:{seat}},dir:1,seated:true,grounded:true,
    x:0,y:0};
  c.clearRect(0,0,356,256);
  const scale=seat===4?.83:1;
  c.save();c.translate(seat===4?213:178,239);c.scale(scale,scale);
  actor.y-=regalRide(c,actor,t,.65,t*8,true).lift;
  hero(c,actor,t,false,0,0,null);c.restore();
}
