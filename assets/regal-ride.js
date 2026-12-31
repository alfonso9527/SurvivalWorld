import { throneColors } from './reaper-art.js';
import { courtSeat, courtStats, courtGem, courtRig } from '../src/sovereign.js';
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
function throneGems(c,p,m,t){
  const cast=m?.throne,age=cast?.seat===courtSeat(p)?m.t-cast.at:1;
  const power=Math.max(0,1-age/.34);
  const color=throneColors[power?cast.weapon:p.legion.weapon]||iceLight;
  for(const side of [-1,1]){
    const facing=side===p.dir?1:2;
    const flash=power && (!cast.sides || (cast.sides&facing))?power:0;
    const x=courtGem.x*side,y=courtGem.y;
    c.save();c.translate(x,y);c.scale(side,1);
    glow(c,0,0,8+flash*19,color+'bd');
    poly(c,[[0,-5],[3,0],[0,5],[-3,0]],color);
    if(flash){
      c.globalAlpha*=flash;
      line(c,0,0,11,0,color,3);
      sealRing(c,13,0,11+6*(1-flash),1,t*6,color);
      line(c,8,0,21,0,'#e8ffff',2);
    }
    c.restore();
  }
  if(m?.b.nrClone)for(let j=-1;j<=1;j++){
    const x=j*32,y=-68+Math.abs(j)*12+2*Math.sin(3*t+j);
    glow(c,x,y,12,color+'9a');sealRing(c,x,y,7,1,j+2*t,color);
  }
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
function carriers(c,t,stride){
  for(let i=0;i<4;i++){
    const x=i*24-36,step=Math.sin(t*13+i*2)*stride;
    c.save();c.translate(x,0);
    for(const side of [-1,1]){
      const dx=side*(4+step*5);
      line(c,side*3,-14,dx,-6,royalEdge,3);line(c,dx,-6,dx+1,-2-Math.max(0,side*step*4),'#b5dbff',3);
    }
    poly(c,[[-7,-28],[7,-28],[10,-9],[0,-14],[-9,-9]],enamel);
    for(let n=0;n<3;n++)line(c,-5,-24+n*4,5,-23+n*4,royalEdge,2);
    rect(c,-5,-38,13,10,'#c7edff');rect(c,-2,-31,8,6,royalEdge);
    rect(c,0,-35,8,4,voidPlate);rect(c,2,-34,5,2,iceLight);
    line(c,-5,-22,-8,-32,bronze,3);c.restore();
  }
  rect(c,-50,-31,100,4,bronze);rect(c,-48,-29,96,2,enamel);
}
function greatBlade(c,t,power){
  c.save();c.translate(-102+48*power,-65-18*power);c.rotate(-.71+2.82*power);
  const reach=108+power*45;
  glow(c,0,-45,26,'#229affab',2.3);
  poly(c,[[-8,-10],[-13,-32],[0,-reach],[13,-32],[8,-10]],iceLight);
  poly(c,[[-6,-14],[-10,-32],[0,-reach+8],[10,-32],[6,-14]],enamel);
  poly(c,[[0,-15],[0,-reach+9],[9,-31]],royalEdge);
  for(let i=0;i<4;i++)line(c,-3,-29-i*12,3,-35-i*12,iceLight,2);
  line(c,0,-14,0,21,bronze,5);
  poly(c,[[-24,-25],[0,-13],[24,-25],[15,-10],[0,-5],[-15,-10]],bronze);
  rect(c,-8,-4,16,15,voidPlate);
  for(let i=0;i<4;i++)rect(c,-7,-4+i*4,13,3,royalEdge);
  c.restore();
}
function armoredKing(c,t,v,power,kneel,reverse){
  const n=v.stage,x=-64,y=-135+28*kneel+Math.sin(t*2)*2;
  const tint=n>=7?'#cf86ff':n>=6?'#ffe18a':iceLight;
  glow(c,x,y,100,'#2259c495');
  if(n>=4)sealRing(c,x,y,69,1,t*.24,tint+'99');
  if(n>=6)sealRing(c,x,y,78,1,-t*.42,bronze);
  if(n>=5)for(const side of [-1,1])for(let i=0;i<3;i++){
    c.save();c.translate(x,y+21);c.scale(side,1);c.rotate(-.66+.54*i+.1*Math.sin(t*3+i));
    for(let j=0;j<5;j++){
      const d=130-j*8;
      poly(c,[[16,2],[d,-18+j*7],[d-28,2+j*7],[19,16]],j%2?enamel:'#29388a');
      line(c,d-28,2+j*7,d,-18+j*7,tint,1.6);
    }
    c.restore();
  }
  if(n>=8)for(let j=0;j<9;j++){
    const a=t*.5+j*Math.PI*2/9;
    glow(c,x+91*Math.cos(a),y+91*Math.sin(a),9,tint);
  }
  c.save();c.translate(x,y);
  for(let j=-3;j<=3;j++){
    const bottom=-y-11-9*Math.abs(j)+Math.sin(t*3+j)*6;
    const dx=10*Math.sin(t*2+j)-12;
    poly(c,[[j*9-10,19],[j*9+10,19],[j*16+dx,bottom]],j%2?voidPlate:enamel);
    line(c,j*9,26,j*16+dx,bottom,n>=2?royalEdge:iceLight,2);
  }
  if(n<2)c.globalAlpha*=n?.79:.53;
  for(let i=3;i>=0;i--){
    const h=28+i*12,w=34-i*3;
    poly(c,[[-w,h-10],[0,h],[w,h-10],[w-3,h+4],[0,h+17],[-w+3,h+4]],voidPlate);
    line(c,-w,h,0,h+13,royalEdge,2);line(c,0,h+13,w,h,n>=3?bronze:royalEdge,2);
  }
  maskedSovereign(c,t,power);
  poly(c,[[0,21],[10,37],[0,55],[-10,37]],bronze);
  poly(c,[[0,25],[7,37],[0,51],[-7,37]],tint);glow(c,0,36,20,tint+'7f');
  c.restore();
  line(c,-110,y+27,-102+48*power,-65-18*power,voidPlate,19);
  line(c,-110,y+27,-102+48*power,-65-18*power,royalEdge,6);
  if(reverse){
    c.save();c.translate(-204+96*power,0);c.scale(-1,1);greatBlade(c,t,power);c.restore();
  }else greatBlade(c,t,power);
  poly(c,[[-27,y+29],[-11,y+26],[9,-68],[-17,-57],[-33,-80]],enamel);
  line(c,-17,y+30,-6,-70,royalEdge,5);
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
  if(seat===1)carriers(c,t,stride);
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
    c.translate(0,65*(1-rise));c.scale(1,.65+rise*.35);
    armoredKing(c,t,v,power,kneel,power>0 && m.swordDir!==p.dir);c.restore();
    const palm=lift/k;
    if(rise<1)sealRing(c,-43,-168*rise,74,.19,t*3,bronze);
    poly(c,[[-27,-palm+4],[28,-palm+4],[13,-palm+20],[-14,-palm+26]],royalEdge);
    for(let i=0;i<5;i++){
      const x=-23+i*10;
      rect(c,x,-palm+3,9,13,voidPlate);rect(c,x+1,-palm+4,7,7,royalEdge);rect(c,x+2,-palm+4,5,2,iceLight);
    }
    if(m && m.t-m.impact<.2)glow(c,-39,-100,110,'#ff555577');
    c.scale(1/k,1/k);
    if(!preview){
      rect(c,-67,5,134,14,voidPlate);rect(c,-66,6,132*v.hp/v.max,12,'#2c659b');
      c.save();c.scale(p.dir,1);
      const hp=n=>n>=1e8?(n/1e8).toFixed(2)+'億':n>=1e5?(n/1e4).toFixed(1)+'萬':Math.ceil(n);
      textAt(c,'真身 '+hp(v.hp)+' / '+hp(v.max),0,12,9,'#edffff');c.restore();
    }
  }
  c.translate(0,-lift);boneChair(c);throneGems(c,p,m,t);c.restore();
  return {lift};
}
export function courtPreview(canvas,p,t){
  if(!canvas)return;
  const c=canvas.getContext('2d'),a=p.legion;
  const seat=a.court?.seat || (courtStats(a).load?4:3);
  const actor={...p,carry:null,legion:{...a,court:{seat}},dir:1,seated:true,grounded:true,
    x:seat===4?235:seat===2?142:178,y:seat===4?242:201};
  c.clearRect(0,0,356,256);
  actor.y-=regalRide(c,actor,t,.65,t*8,true).lift;
  hero(c,actor,t,false,0,0,null);
}
