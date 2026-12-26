import { rect, line, glow, fade, textAt, poly } from './paint.js';

export function orbitSky(c,span) {
  fade(c,0,0,span,264,'#080c2c','#4c4699');
  for(let i=0;i<480;i++) {
    const x=i*167%span,y=(i*i*13+7*i)%223;
    rect(c,x,y,1,i%7===0?2:1,i%3?'#a9c1ff':'#ffedb6');
  }
  for(let x=-30;x<span+50;x+=416) {
    const mid=x+180;
    glow(c,mid,91,119,'#67e9ff55');
    for(let y=-52;y<=52;y++) {
      const r=Math.round(Math.sqrt(52*52-y*y));
      rect(c,mid-r,91+y,2*r,1,y<-28?'#a4f5fc':y<-19?'#60d8fe':y<-8?'#55a4df':y<14?'#4c7dcb':y<33?'#484da1':'#373372');
    }
    for(let i=0;i<=180;i++) {
      const a=Math.PI*i/180,X=99*Math.cos(a),Y=13*Math.sin(a);
      rect(c,mid+X,90+Y-X*.28,3,4,'#eec591');
      rect(c,mid+X,88+Y-X*.28,3,2,'#fff5c3');
    }
    for(let j=0;j<3;j++) {
      const px=x+j*138;
      rect(c,px,0,11,257,'#172447');
      rect(c,px+1,0,2,250,'#3b5687');
      for(const d of [-1,1]) line(c,px+4,48,px+4+d*51,0,'#162442',6);
    }
  }
  rect(c,0,210,span,54,'#131936');rect(c,0,210,span,3,'#5daccc');
  for(let i=0;i<span;i+=19) rect(c,i,230,12,25,'#293455');
}
export function orbitLens(c,first,active,t) {
  c.save();
  const col=active?'#80ffe3':'#8a94dc';
  if(first) {
    for(const d of [-1,1]) line(c,0,-39,21*d,-4,'#809eca',5);
    line(c,0,-38,0,-4,'#cdd2ee',3);
    c.translate(0,-43);c.rotate(-.47);
    for(const [x,w,h,k] of [[-27,17,9,'#f9ad76'],[-16,41,19,'#637fae'],[-15,39,5,'#c6eeff'],[17,9,24,'#ffc584'],[26,3,20,col]]) {
      rect(c,x,-h/2-(h===5?6:0),w,h,k);
    }
    if(active) glow(c,29,0,29,'#5dfff0b0');
  } else {
    rect(c,-24,-40,48,39,'#121730');rect(c,-19,-36,38,27,'#536997');
    rect(c,-16,-31,32,19,'#152957');
    for(let j=0;j<7;j++) rect(c,-13+j*4,-16,3,-4-Math.sin(t*6+j)*4,col);
    for(let j=0;j<3;j++) rect(c,-26+j*3,-41-j*3,52-j*6,3,j===2?col:'#394b82');
    const y=-65+Math.round(Math.sin(t*3)*3);
    glow(c,0,y,36,col+'aa');
    poly(c,[[0,y-13],[-11,y],[0,y+13],[11,y]],col);
    poly(c,[[0,y-13],[0,y+13],[11,y]],'#6573dc');
  }
  c.restore();
}
export function orbitWind(c,f,cam,w,t) {
  const dir=Math.floor(f.elapsed/6)%2?-1:1;
  for(let i=0;i<30;i++) {
    const y=68+i*53%183,x=cam+(i*89+dir*(t*96%w)+w)%w;
    line(c,x,y,x+dir*17,y-3,'#a5dfff78');
    rect(c,x+dir*18,y-3,3,1,'#d2ffff');
  }
  const x=cam+w/2;
  rect(c,x-60,40,120,18,'#07152ed9');
  textAt(c,(dir>0?'星流 → ':'← 星流 ')+Math.ceil(6-f.elapsed%6)+' 秒後逆轉',x,49,10,'#b1fcff');
}
