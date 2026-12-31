import { glow, line, poly, rect } from './paint.js';
import { bloodHeart } from './blood-moon.js';

// 飛濺採用固定軌跡。吸回的血滴沿弧線返回前手，命中與回血仍由戰鬥端決定。
export function bloodStream(c,v,q,p) {
  const u=1-v.left/.31,x=v.to,y=v.ty;
  const dest=p.x+p.dir*q.handX,dy=p.y-q.rise+q.handY;
  const bend=30+15*Math.sin(v.index*3.1+v.to);
  for(let j=0;j<9;j++) {
    const a=Math.max(0,u-j*.029),px=x+(dest-x)*a,py=y+(dy-y)*a-bend*4*a*(1-a);
    rect(c,px,py,j?2:3,j?2:3,j?'#fa0643bd':'#ffbf8c');
  }
  for(let j=0;j<7;j++) {
    const d=(15+j*4)*u,k=j*2.4+v.weapon;
    rect(c,x+Math.cos(k)*d,y+Math.sin(k)*d+34*u*u,1+j%2,2+j%3,j%2?'#ff4a50':'#9b0a35');
  }
}
export function bloodRend(c,v) {
  const f=v.left/.31;
  if(v.key!=='basic'){
    const d=26*(1-f);
    for(let i=0;i<5;i++){
      const a=i*2.4+v.index;
      const x=v.to+Math.cos(a)*d,y=v.ty+Math.sin(a)*d;
      poly(c,[[x-2,y],[x,y-7],[x+2,y],[x,y+2]],'#ff3c62');
    }
  }
  c.translate(v.to,v.ty);c.rotate((v.index%2?1:-1)*(.54+.28*f));
  for(const j of [-1,0,1]) {
    c.save();c.translate(j*4,j*8);
    const w=46-5*Math.abs(j),k=1-f;
    c.scale(.72+k*.6,f*.7+.55);
    poly(c,[[-w,12],[-20,0],[6,-7],[w,-9],[7,-3],[-21,6]],'#540828');
    poly(c,[[-w,11],[-18,-1],[7,-6],[w,-9],[2,-1]],'#ff0d42');
    line(c,-27,4,1,-4,'#ff844e',2);line(c,1,-4,w-3,-9,'#ffe8af');
    c.restore();
  }
}
export function bloodAura(c,q) {
  const t=q.t;
  if(q.crown && !q.moon) {
    for(let i=0;i<18;i++) {
      const a=t*2+i*2.4,d=(i*.23+t*.86)%1,r=(1-d)*36+10;
      rect(c,Math.cos(a)*r,11-d*91,1+i%2,2+i%3,i%4?'#fd174ac7':'#ffb370');
    }
  }
  if(q.release) {
    c.save();c.globalAlpha*=q.release;
    const r=(1-q.release)*89+25;
    for(let j=0;j<13;j++) {
      c.rotate(Math.PI*2/13);
      const a=Math.sin(j*17)*8;
      line(c,0,7,a,r*.62,'#fb0846',3);line(c,a,r*.62,-a,r,'#ff8b6e',2);
      line(c,0,7,a,r*.62,'#ffefab');
    }
    c.restore();
  }
}
export function bloodPulseHeart(c,q) {
  if(q.heart || q.release || q.mist) {
    bloodHeart(c,2,-16,.45+.09*Math.sin(q.t*9)+q.release*.64+q.mist*.43);
    for(let j=0;j<27*q.mist;j++) {
      const x=Math.sin(j*27.4)*29;
      rect(c,x,4-(q.t*75+j*17)%65,2+j%4,3+j%6,j%2?'#ff084599':'#8b073dbf');
    }
  }
}
export function bloodGate(c,x,y,t,n) {
  c.save();c.translate(x,y);c.rotate(.23*Math.sin(t*3+n));
  glow(c,0,0,28,'#ff0548b8');
  c.beginPath();c.ellipse(0,0,11,19,0,0,Math.PI*2);
  c.fillStyle='#1e0827df';c.fill();
  c.strokeStyle='#ff2954';c.lineWidth=2;c.stroke();
  for(let i=0;i<16;i++) {
    const a=i*Math.PI/8+t;
    rect(c,Math.cos(a)*13,Math.sin(a)*21,1+i%2,2,i%2?'#ec1849':'#ffe6a7');
  }
  c.restore();
}
