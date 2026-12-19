import { spiritImpact } from './spirit-atlas.js';
import { rect, line, poly, glow } from './paint.js';
import { maneColors } from './spirit-forms.js';

const flashWhite='#fffced';
function shardStar(c,x,y,r,col) {
  poly(c,[[x,y-r],[x+1,y-1],[x+r*.68,y],[x+1,y+1],[x,y+r],[x-1,y+1],[x-r*.68,y],[x-1,y-1]],col);
}
function spiritRing(c,x,y,rx,ry,color,width=2) {
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function spiritArc(c,points,color,w) {
  c.beginPath();
  for(const [x,y] of points) c.lineTo(x,y);
  c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
function arcThunder(c,x,y,dx,dy,col,phase) {
  const points=[[x,y]];
  for(let k=1;k<6;k++) {
    const offset=(k%2?1:-1)*(3+Math.cos(k*5+Math.floor(phase*6))*2);
    points.push([x+dx*k/6+(dy?offset:0),y+dy*k/6+(dx?offset:0)]);
  }
  points.push([x+dx,y+dy]);
  spiritArc(c,points,col,5);spiritArc(c,points,flashWhite,1.8);
}
function spiritFeather(c,fire,scale) {
  c.save();c.scale(scale,scale);
  poly(c,[[-21,4],[-15,-3],[-9,-4],[-11,-1],[-4,-5],[4,-4],[9,0],[-2,4],[-7,4],[-4,1],[-14,4]],
    fire?'#ff6130':'#91e3ef');
  poly(c,[[-17,2],[-5,-2],[5,-3],[9,0],[-3,2]],fire?'#ffcb43':flashWhite);
  line(c,-18,3,7,-1,fire?flashWhite:'#fbba56');
  c.restore();
}
// 投射物沿出手點與命中點的連線移動。尾跡只保留半段，避免遮住角色。
function spiritMissile(c,shape,phase,special,x,y,col) {
  const fire=shape==='phoenix',bird=fire||shape==='crane';
  const span=Math.hypot(x,y);
  if(span<5 || phase>.83) return;
  const t=Math.min(1,phase*1.9),tip=span*(1-(1-t)**2);
  c.save();c.translate(x,y);c.rotate(Math.atan2(-y,-x));c.translate(tip,0);
  c.globalAlpha*=Math.min(1,(.83-phase)*3);
  const tail=Math.min(40,tip);
  poly(c,[[-tail,0],[-3,-4],[2,0],[-3,4]],col+'b0');
  glow(c,0,0,special?19:12,col+'d0');
  if(bird) {
    for(const i of special?[-1,1,0]:[0]) {
      c.save();c.translate(-Math.abs(i)*7,i*Math.sin(t*Math.PI)*14);c.rotate(i*(.35-t*.65));
      spiritFeather(c,fire,(i || !special) ? .65 : 1);c.restore();
    }
  } else {
    const r=special?6:4;
    spiritRing(c,0,0,r,r,col,3);shardStar(c,0,0,r+2,flashWhite);
  }
  c.restore();
}
function coilingBonds(c,t) {
  for(let j=0;j<3;j++) {
    const r=22-7*Math.sin(t*Math.PI)+j%2*2,y=j*10-10;
    c.save();c.translate(0,y);c.rotate(j%2?.23:-.24);
    spiritRing(c,0,0,r,7,'#0d5147',6);
    spiritRing(c,0,-1,r,7,'#55eb9e',3);
    for(let k=0;k<4;k++) {
      const a=t*5+k*Math.PI/2;
      rect(c,Math.cos(a)*r-1,Math.sin(a)*7-2,3,2,'#edffb7');
    }
    c.restore();
  }
}
function rainbowStomp(c,t) {
  for(const [i,col] of maneColors.entries()) {
    c.beginPath();c.arc(0,12,16+i*2+5*t,Math.PI+t*.2,2*Math.PI-t*.25);
    c.lineWidth=2.2;c.strokeStyle=col;c.stroke();
    shardStar(c,(i-3)*(6+t*4),12-Math.sin(i*3+t*2)*5,4,col);
  }
  spiritRing(c,0,15,18+15*t,5,flashWhite);
}
function rippingClaws(c,t) {
  for(let i=-1;i<=1;i++) {
    c.save();c.translate(i*8+7*t-3,i*4-3);
    poly(c,[[-18,-23],[-1,-7],[11,8],[14,24],[5,12],[-8,-3]],'#b2224b');
    poly(c,[[-18,-23],[-2,-7],[10,8],[14,24],[2,3]],'#ff9432');
    poly(c,[[-14,-18],[-3,-7],[10,10],[3,4]],flashWhite);
    c.restore();
  }
}
function lunarHalo(c,t) {
  c.save();c.rotate(-.7+t*1.6);
  spiritRing(c,0,0,24,24,'#87feda',1);
  c.beginPath();c.arc(0,0,20,.97,Math.PI*2-.97);
  c.arc(10,0,16.5,-Math.PI/2,Math.PI/2,true);c.fillStyle='#fff4b4';c.fill();
  for(let i=0;i<4;i++) {c.rotate(Math.PI/2);shardStar(c,24,0,6,flashWhite);}
  c.restore();
}
function rockSpire(c,t) {
  for(const i of [-1,1,0]) {
    const h=(i?31:48)*Math.min(1,t*5+.2)*(1-t*.3),x=i*13,y=18;
    poly(c,[[x-9,y],[x-5,y-h*.7],[x+i*8,y-h],[x+9,y-7],[x+7,y]],'#8a4937');
    poly(c,[[x-8,y-3],[x-5,y-h*.7],[x+i*8,y-h],[x+1,y-4]],'#e0964f');
    poly(c,[[x-6,y-h*.65],[x+i*8,y-h],[x+5,y-h*.46],[x,y-h*.58]],'#ffe7a3');
    rect(c,x*1.6-3,y-h-4,5,5,'#e5a253');
  }
}
function flamingPlumes(c,t) {
  for(let i=-2;i<=2;i++) {
    const x=i*7,h=30-5*Math.abs(i)+Math.sin(t*10+i)*6;
    poly(c,[[0,15],[x-9,3],[x,-h],[x+2,-10],[x+8,-h*.8],[x+6,6]],'#fb483e');
    poly(c,[[0,15],[x-5,1],[x,-h*.7],[x+2,-2],[x+5,-6],[x+3,8]],'#ffae27');
  }
  poly(c,[[-9,8],[-3,-4],[0,0],[4,-13],[9,5],[0,13]],'#fff6a0');
}
function spiritSpecial(c,shape,t,col) {
  switch(shape) {
    case 'crane':
      for(let j=0;j<4;j++) {
        c.save();c.rotate(j*Math.PI/2+t*2);c.translate(0,-12-t*10);spiritFeather(c,false,.72);c.restore();
      }
      break;
    case 'python':coilingBonds(c,t);break;
    case 'horse':rainbowStomp(c,t);break;
    case 'tiger':rippingClaws(c,t);break;
    case 'rabbit':lunarHalo(c,t);break;
    case 'bull':
      for(const dir of [-1,1]) arcThunder(c,0,8,(23+14*t)*dir,0,col,t);
      for(let j=0;j<2;j++) spiritRing(c,0,11-j*10,12+t*24+j*6,5+j,col);
      break;
    case 'ram':rockSpire(c,t);break;
    case 'phoenix':flamingPlumes(c,t);break;
    case 'dragon':
      arcThunder(c,4,-72,-4,79,col,t);
      arcThunder(c,-17,-45,17,38,'#ff9d34',t);
      spiritRing(c,0,10,15+18*t,6,col);
      break;
  }
}
// 獸爪、牙痕與蹄印只在普攻時短暫出現，避免與大招的輪廓混淆。
function beastImpact(c,shape,t,col) {
  if(shape==='python') {
    for(const x of [-5,5]) {
      const y=-11+t*8;
      poly(c,[[x-4,y],[x+3,y],[x+1,y+12]],col);
      line(c,x-2,y,x+1,y+9,flashWhite);
    }
  } else if(shape==='horse'||shape==='bull') {
    spiritRing(c,0,6,7+t*10,4,col);
    for(const x of [-5,5]) line(c,x,-10,x+1,1,col,2);
  } else {
    for(const i of [-1,1]) {
      c.save();c.translate(0,i*3);c.rotate(shape==='ram'?i*.75:-.7+t*.9);
      poly(c,[[-12,8],[-6,-3],[10,-11],[0,-1],[5,-3],[-4,6]],col);
      c.restore();
    }
  }
}
export function spiritAttackEffect(c,s,x,y,sourceX,sourceY,dir,phase,special) {
  const col=s.color,shape=s.shape;
  const ranged=['crane','phoenix','dragon','rabbit'].includes(shape);
  c.save();c.translate(x,y);c.scale(dir,1);
  c.globalAlpha*=Math.min(1,(1-phase)*2.8);
  glow(c,0,0,special?33:16,col+'ca');
  if(ranged) spiritMissile(c,shape,phase,special,(sourceX-x)*dir,sourceY-y,col);
  if(special) {
    if(!spiritImpact(c,shape,phase)) spiritSpecial(c,shape,phase,col);
    else if(shape==='dragon' && phase>.16) {
      c.save();c.globalAlpha*=.58;
      arcThunder(c,1,-92,-2,41,col,phase);
      c.restore();
    }
  }
  else if(!ranged) beastImpact(c,shape,phase,col);
  if(!special) spiritImpact(c,'spark',phase);
  shardStar(c,0,0,(special?8:6)*(1-phase*.55),flashWhite);
  for(let j=0;j<(special?9:4);j++) {
    const a=j*2.4,r=(special?15:6)+phase*(12+j%3*6);
    shardStar(c,Math.cos(a)*r,Math.sin(a)*r*.8,2+j%3,j%2?col:flashWhite);
  }
  c.restore();
}
