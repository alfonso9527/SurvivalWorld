import { drawAdamSprite } from './adam-sprites.js';
import { glow, rect, line, poly, textAt } from './paint.js';
import { adamPhase, adamFury, adamZones, adamMoves } from '../src/adam-data.js';

const adamInk='#0a0b1c';
const adamPalette=['#462035','#8f3047','#db4350','#ff795a','#ffe7a6','#ff334f'];
const adamShade=['#121333','#1d3483','#265ff5','#50c7ff','#c7ffff','#3a94ff'];
// 逐節繪製脊刺、骨甲、胸腔和多關節前臂，活體與契約體共用骨架。
function adamLimb(c,p,t,side,phase,strike) {
  const raised=side===1?strike:.45*strike;
  c.save();c.scale(side,1);c.translate(23,-73);
  c.rotate(-.43-raised*1.62+Math.sin(t*3+side)*.07);
  poly(c,[[-12,-10],[2,-15],[15,-6],[14,24],[5,36],[-7,28]],adamInk);
  for(let j=0;j<4;j++) {
    const y=j*6;
    poly(c,[[-7,y],[9,y-6],[12,y-1],[7,y+7],[-5,y+10]],j%2?p[1]:p[0]);
    line(c,1,y+6,9,y,p[2],2);
  }
  c.translate(5,25);c.rotate(.72+raised*1.3);
  poly(c,[[-12,10],[-4,-5],[10,-4],[18,9],[9,33],[-9,33]],adamInk);
  for(let j=0;j<3;j++) {
    const y=j*8;
    poly(c,[[-8,y+6],[1,y],[15,y-4],[11,y+9],[2,y+14]],j===0?'#62647c':'#333149');
    line(c,-5,y+6,11,y-2,j===0?'#cbc2b5':p[3],2);
    line(c,-4,y+8,7,y+3,adamInk,2);
  }
  for(let k=0;k<4;k++) {
    const x=-8+k*5,y=27+(k%2)*3,h=14+phase*3+(k%3)*3;
    poly(c,[[x,y],[x+6,y-1],[x+7,y+h*.56],[x-2,y+h+4],[x+1,y+h*.42]],adamInk);
    line(c,x+3,y+2,x+4,y+h*.5,p[3],2);
    line(c,x+4,y+h*.5,x-1,y+h,p[4]);
  }
  c.restore();
}
function adamTendril(c,p,t,j,side,phase,attack) {
  const reach=45+phase*7+j*5+attack*19;
  let x=side*11,y=-64;
  for(let k=1;k<=15;k++) {
    const q=k/15,X=side*(14+reach*q+9*Math.sin(t*2+j+q*6)),
      Y=-61-(24+j*19)*Math.sin(q*2.65)+13*Math.sin(q*6.5+t*2+side+j*2)+(1-j)*14*q;
    const w=9-Math.round(q*6);
    line(c,x-w/2,y-w/2,X-w/2,Y-w/2,adamInk,w+2);
    line(c,x-w/2+1,y-w/2+1,X-w/2+1,Y-w/2+1,k%3===1?p[1]:p[0],w-1);
    line(c,x,y-2,X,Y-2,p[2],1);
    if(k%4===1) poly(c,[[X-3,Y],[X+3,Y],[X+side*3,Y-9]],p[3]);
    x=X;y=Y;
  }
  poly(c,[[x-5,y],[x+4,y-5],[x+side*12,y+14],[x,y+5]],p[2]);
  line(c,x,y-2,x+side*11,y+13,p[4],2);
}
export function paintAdam(c,x,y,dir,hp,t,cast,impact,spirit=false,walk=false,kneel=0) {
  if(drawAdamSprite(c,x,y,dir,hp,t,cast,impact,spirit,walk,kneel))return;
  // 圖集載入前或失敗時保留原版骨架。
  const p=spirit?adamShade:adamPalette,phase=adamPhase(hp),rage=adamFury(hp);
  const beat=t*(rage?6:3),swell=1+phase*.066+(phase>=3?.13:0);
  const swing=impact?Math.max(0,impact.left/.42):cast?Math.min(.58,1-cast.left/cast.wind):0;
  const inhale=Math.sin(beat)*1.8;
  c.save();c.translate(Math.round(x),Math.round(y));c.scale((dir||1)*swell,swell);
  glow(c,0,0,77,'#030515ed',.14);
  glow(c,0,-58,83,p[5]+(rage?'aa':'58'));
  if(phase===4 || spirit) {
    for(let j=0;j<28;j++) {
      const a=j*.2244+t*.24;
      const n=51+3*Math.sin(j*13);
      line(c,Math.cos(a)*n,Math.sin(a)*n-79,Math.cos(a)*(n+6),Math.sin(a)*(n+6)-79,p[2]+'ba',2);
    }
  }
  for(const side of [-1,1]) {
    for(let j=0;j<1+Math.min(phase,3);j++) adamTendril(c,p,t,j,side,phase,swing);
    c.save();c.scale(side,1);c.translate(9+side*(walk?Math.sin(t*9)*6:0),walk?Math.min(0,side*Math.sin(t*9)*7):0);
    poly(c,[[-9,-45],[13,-44],[15,-29],[10,-23],[12,-7],[18,-2],[18,0],[-4,0],[-6,-18],[-8,-23]],adamInk);
    poly(c,[[-6,-41],[8,-39],[12,-33],[8,-21],[-2,-26]],p[1]);
    for(let j=0;j<3;j++) {
      rect(c,-3+j,-22+j*6,13,4,'#3b3b55');rect(c,-2+j,-22+j*6,9,1,'#928e98');
    }
    rect(c,2,-6,9,2,p[3]);rect(c,9,-3,6,1,'#ac9b95');c.restore();
  }
  c.translate(kneel*10,kneel*20+inhale);
  adamLimb(c,p,t,-1,phase,swing);
  poly(c,[[-28,-80],[-10,-91],[23,-86],[30,-70],[16,-49],[16,-32],[-12,-32],[-14,-48],[-30,-62]],adamInk);
  poly(c,[[-21,-77],[13,-83],[23,-69],[8,-37],[-9,-42]],p[0]);
  for(const side of [-1,1]) {
    c.save();c.scale(side,1);
    for(let j=0;j<5;j++) {
      const x=21-j*2,y=-78+j*8;
      poly(c,[[x,y],[x+2,y+4],[4,y+10],[1,y+7]],j%2?'#63566b':'#9a7880');
      line(c,4,y+7,x,y,j<3?'#f6d6b9':p[2],1);
      line(c,5,y+10,x-1,y+5,p[1],2);
    }
    poly(c,[[13,-81],[18,-92],[31,-95],[43,-85],[44,-68],[30,-62],[19,-76]],adamInk);
    for(let j=0;j<3;j++) {
      const x=20+j*7,y=-83+j*4;
      poly(c,[[x-5,y+1],[x+7,y-17-phase*3],[x+7,y+6],[x,y+10]],'#453952');
      line(c,x-4,y+2,x+6,y-15-phase*3,'#c3a4a8',2);
      rect(c,x-1,y,5,4,p[3]);rect(c,x,y,2,2,p[4]);
    }
    c.restore();
  }
  glow(c,3,-65,23+4*Math.sin(beat*2),p[5]);
  poly(c,[[-4,-69],[2,-74],[10,-70],[7,-57],[3,-54],[-3,-61]],p[2]);
  line(c,2,-71,4,-59,p[4],3);rect(c,-2,-66,12,2,p[4]);
  adamLimb(c,p,t,1,phase,swing);
  c.translate(5+swing*6,-93+kneel*9);
  c.rotate(kneel*.42);
  poly(c,[[-18,-6],[-10,-21],[7,-20],[16,-11],[13,1],[10,10],[-4,12],[-15,4]],adamInk);
  for(let i=0;i<6;i++) {
    const d=-14+i*4,h=15+(i%3)*3;
    poly(c,[[d,-1],[d-6,-h],[d+2,-h+5],[d+7,-6]],'#353044');
    line(c,d-5,-h+2,d,-7,'#89818e',1);
  }
  poly(c,[[-9,-8],[3,-14],[13,-9],[13,-1],[7,7],[-1,6],[-8,1]],'#a7a0a2');
  poly(c,[[-5,-3],[2,0],[13,-4],[10,4],[1,6]],adamInk);
  line(c,-6,-5,3,-2,p[3],2);line(c,6,-2,14,-6,p[4],2);
  rect(c,-1,4,11,5,'#32142b');
  for(let i=0;i<4;i++) rect(c,i*3,4,1,2+i%2,'#fadaae');
  glow(c,7,-4,15,p[5]+'ae');rect(c,7,-5,5,2,p[4]);
  if(rage) line(c,-23,-2,33,-6,p[4]);
  c.restore();
}
export function adamWarning(c,cast,z,flash=false,spirit=false) {
  const tint=spirit?'#37b8ff':'#ff544d',m=adamMoves[cast.index];
  const f=flash?1:1-cast.left/cast.wind;
  for(const [low,high,h] of adamZones(cast,z.left,z.right)) {
    const x=Math.max(low,z.left),w=Math.min(high,z.right)-x;
    if(w<=0) continue;
    const top=264-Math.min(h,flash?158:67);
    rect(c,x,top,w,264-top,tint+(flash?'79':'33'));
    rect(c,x,259,w,5,adamInk);rect(c,x,260,w*f,3,tint);
    for(let j=0;j<w-8;j+=14) line(c,x+j,255,x+j+6,249,tint,2);
    for(const edge of [x,x+w-2]) rect(c,edge,top,2,262-top,tint);
    if(flash) for(let j=1;j<6;j++) {
      const cx=x+w*j/6;poly(c,[[cx-10,264],[cx,top+j%2*45],[cx+9,264]],tint+'be');line(c,cx,top+j%2*45,cx+3,264,'#ffecca',2);
    }
  }
  if(m.shape==='zero' && !flash) {
    rect(c,cast.safe-61,98,122,166,'#26d6ed44');textAt(c,spirit?'我方歸零':'避難區',cast.safe,191,13,'#a9fbff');
  }
}
