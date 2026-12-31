import { lunarCrown } from './legend-arts.js';
import { glow, line, poly, rect, seed, surface } from './paint.js';
import { bloodEase } from './blood-motion.js';

// 月面細節只繪製一次。用固定種子生成火山口及金色熔岩帶，避免每幀閃動。
let lunarDisc;
function moonTexture() {
  if(lunarDisc) return lunarDisc;
  const c=surface(112,112),rng=seed(626);
  for(let j=-54;j<=54;j++) for(let i=-54;i<=54;i++) {
    const r=Math.hypot(i,j);
    if(r>54) continue;
    const shade=Math.floor(3+2*Math.sin(i*.13+j*.09)+Math.sin(j*.3-i*.06)+rng()*2-(i+j)*.022);
    const col=r>53?'#ffdb91':r>51?'#ff7150':shade<2?'#740930':shade<4?'#a00a39':shade<6?'#cb1639':'#ee303e';
    rect(c,i+56,j+56,1,1,col);
  }
  for(let i=0;i<58;i++) {
    const a=rng()*6.28,r=rng()*42,x=56+Math.cos(a)*r,y=56+Math.sin(a)*r,size=rng()*7;
    for(let j=-size;j<=size;j++) {
      const w=Math.sqrt(size*size-j*j);
      rect(c,x-w,y+j,2*w,1,'#3d002637');
      rect(c,x+w,y+j,1,1,'#ff835e62');
    }
  }
  for(let j=0;j<9;j++) {
    const a=j*2.4;
    let x=56,y=56;
    for(let n=1;n<=5;n++) {
      const dx=56+Math.cos(a)*n*10+rng()*6-3,dy=56+Math.sin(a)*n*10+rng()*6-3;
      line(c,x,y,dx,dy,'#61062b',2);line(c,x,y,dx,dy,'#ffad6e');x=dx;y=dy;
    }
  }
  lunarDisc=c.canvas;return lunarDisc;
}
export function bloodHeart(c,x,y,scale) {
  c.save();c.translate(x,y);c.scale(scale,scale);
  glow(c,0,0,30,'#ff385a');
  poly(c,[[-15,-4],[-12,-11],[-5,-12],[0,-7],[5,-12],[12,-11],[15,-4],[12,3],[0,15],[-12,3]],'#460425');
  poly(c,[[-12,-4],[-10,-9],[-5,-9],[0,-4],[6,-9],[11,-8],[12,-3],[9,2],[0,12],[-10,2]],'#ff1645');
  poly(c,[[-10,-1],[-4,3],[6,-1],[11,-6],[10,1],[0,12]],'#aa0b39');
  line(c,-10,-5,-7,-8,'#fff9d3',2);line(c,9,1,0,10,'#ff996b',2);
  line(c,-2,7,1,2,'#ffb185');line(c,1,2,0,-2,'#ffb185');
  c.restore();
}
function moonDial(c,r,n,beat) {
  c.save();
  for(const k of [5,9,12]) {
    c.beginPath();c.arc(0,0,r+k,0,Math.PI*2);
    c.strokeStyle=k===9?'#f44251':'#ffb97870';c.lineWidth=1;c.stroke();
  }
  for(let j=0;j<12;j++) {
    const lit=j<n,z=r+9;
    for(let i=1;i<=4;i++) {
      c.rotate(Math.PI/30);rect(c,0,-z,1,3,'#ffbf80');
    }
    c.rotate(Math.PI/30);
    if(lit) glow(c,0,-z,11,'#ff1e35');
    poly(c,[[0,-z-9],[5,-z],[0,-z+8],[-5,-z]],lit?'#ffbc6f':'#8c2139');
    poly(c,[[0,-z-6],[3,-z],[0,-z+5],[-3,-z]],lit?'#ff153b':'#270823');
    if(lit) rect(c,-1,-z-2,2,4,'#fffad9');
  }
  c.restore();
  bloodHeart(c,0,0,1+beat*.36);
}
// 把同一顆月面的扇形碎片各自向外拋出，保留碎片上的月紋。
function shatteredMoon(c,r,delta) {
  const random=seed(916),f=bloodEase(delta/.58);
  for(let j=0;j<24;j++) {
    const a=j*Math.PI/12,d=f*(90+random()*150);
    c.save();c.rotate(a);c.translate(d,0);c.rotate(f*(random()-.5)*4);
    c.beginPath();c.moveTo(0,0);c.lineTo(r*.6,-r*.14);c.lineTo(r,-r*.13);
    c.lineTo(r,r*.13);c.lineTo(r*.6,r*.027);c.closePath();c.clip();
    c.rotate(-a);c.drawImage(moonTexture(),-r,-r,r*2,r*2);
    c.rotate(a);line(c,0,0,r,-r*.13,'#fff3bf',2);
    c.restore();
  }
  glow(c,0,0,60+f*180,'#ffcb8b');
}
function scarletPillars(c,q,frame) {
  const random=seed(881),{width,left,floor,zoom}=frame;
  const count=Math.min(23,Math.ceil(width*zoom/51)+2);
  for(let i=0;i<count;i++) {
    const a=q.after-random()*.12;
    const x=left+width*((i+.6*random())/count),w=(8+random()*13)/zoom;
    if(a<=0) continue;
    const h=(floor-frame.top+45)*bloodEase(a/.19);
    c.save();c.translate(x,floor);c.globalAlpha*=1-bloodEase((a-.23)/.34);
    glow(c,0,0,w*4,'#ff104a',.26);
    poly(c,[[-w*2,0],[-w,-h*.2],[-w*1.4,-h*.55],[0,-h],[w,-h*.42],[w*.8,-h*.16],[w*2,0]],'#bf063ecf');
    poly(c,[[-w,0],[0,-h],[w,-h*.42],[w*.52,-h*.14],[w*1.5,0]],'#ff3044');
    poly(c,[[-w*.55,0],[0,-h*.74],[w*.26,-h*.12],[w*.6,0]],'#ffc087');
    for(let j=0;j<7;j++) {
      const y=((a*2.1+j*.39)%1)*h;
      rect(c,Math.sin(j*3.2+i)*w*1.7,-y,1+j%3,4+j*2,j%2?'#ffbe73':'#f90444');
    }
    c.restore();
  }
}
export function moonSky(c,m,q,frame) {
  const {left,top,width,zoom,mx,my}=frame;
  const delta=q.t-m.beatTime,hush=m.beat===12 && delta>.14;
  const beat=bloodEase(1-delta/.17),fade=bloodEase(q.age/.48)*(1-bloodEase((q.after-.26)/.39));
  const r=(frame.compact?43:60)*(.25+.75*bloodEase(q.age/.56))+beat*3;
  c.save();c.globalAlpha*=fade;
  c.globalCompositeOperation='saturation';
  rect(c,left,top,width,362/zoom,'#777');
  c.globalCompositeOperation='source-over';
  rect(c,left,top,width,362/zoom,hush?'#070314ef':'#17041bca');
  if(q.burst) {
    rect(c,left,top,width,362/zoom,q.after<.09?'#ff82688f':'#d40539ad');
    scarletPillars(c,q,frame);
  }
  c.translate(mx,my);c.scale(1/zoom,1/zoom);
  glow(c,0,0,r*3,hush?'#8b0c34':'#f70a4ea9');
  lunarCrown(c,m,q,frame,r);
  if(q.burst) shatteredMoon(c,r,q.after);
  else {
    c.drawImage(moonTexture(),-r,-r,r*2,r*2);
    moonDial(c,r,m.beat,beat);
  }
  if(!hush) for(let j=0;j<60;j++) {
    const angle=q.age*.4+j*2.4,d=r+11+(q.age*72+j*13)%160;
    rect(c,Math.cos(angle)*d,Math.sin(angle)*d,1+j%2,2,'#ffac70ce');
  }
  c.restore();
}
