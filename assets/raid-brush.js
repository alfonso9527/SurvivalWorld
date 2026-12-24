import { rect, glow } from './paint.js';

// 插畫與動態部件共用局部座標，保留畫布的像素比例。
export function raidBrush(c) {
  const box=(x,y,w,h,color)=>rect(c,x,y,w,h,color);
  const light=(x,y,r,color,ratio=1)=>glow(c,x,y,r,color,ratio);
  function fill(color,edge,w) {
    if(color) {c.fillStyle=color;c.fill();}
    if(edge) {c.strokeStyle=edge;c.lineWidth=w;c.stroke();}
  }
  function disk(x,y,rx,ry,color,edge,w=1) {
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);fill(color,edge,w);
  }
  function shape(points,color,edge,w=1) {
    c.beginPath();
    for(let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    c.closePath();fill(color,edge,w);
  }
  function stroke(points,edge,w=1) {
    c.beginPath();
    for(let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    fill(null,edge,w);
  }
  function bend(x,y,a,b,u,v,X,Y,color,w=1) {
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(a,b,u,v,X,Y);fill(null,color,w);
  }
  function at(x,y,angle,paint,sx=1,sy=1) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(sx,sy);paint();c.restore();
  }
  function pair(paint) {
    for(const n of [-1,1]) at(0,0,0,()=>paint(n),n,1);
  }
  function jewel(x,y,w,h,base,shine,edge='#0b1026') {
    shape([x,y-h,x+w,y,x,y+h,x-w,y],base,edge,1.6);
    shape([x,y-h+1,x+w-1,y,x,y+1,x-w+1,y],shine);
    shape([x,y-h+2,x,y,x-w+1,y],'#ffffff9c');
    shape([x,y+1,x+w-1,y,x,y+h-2],'#11082d60');
  }
  function gradient(y,h,...colors) {
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));
    return g;
  }
  function star(x,y,r,color) {
    shape([x-r,y,x-r*.19,y-r*.18,x,y-r*1.38,x+r*.19,y-r*.18,x+r,y,x+r*.19,y+r*.18,x,y+r*1.38,x-r*.19,y+r*.18],color);
  }
  return {box,light,disk,shape,stroke,bend,at,pair,jewel,gradient,star};
}
