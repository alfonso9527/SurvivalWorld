import { rect, poly, glow } from './paint.js';

// 外焰、內焰與刀鋒高光。色彩固定在施放的神兵，換面具不會重染舊軌跡。
export const godFire={
  wukong:['#f3541a','#ffbd31','#fff5ad'],yang:['#2464ef','#41dfff','#dcfcff'],
  nezha:['#ed1540','#ff6832','#fff08b'],guan:['#008c88','#2cf6a3','#e2ffe4'],xing:['#be2421','#ff8127','#fff1ae']
};
export const godClamp=v=>Math.max(0,Math.min(1,v));
export const godOut=v=>1-(1-godClamp(v))**3;
export function inkStroke(c,pts,col,w=1) {
  c.beginPath();c.moveTo(...pts[0]);
  for(let j=1;j<pts.length;j++) c.lineTo(...pts[j]);
  c.lineWidth=w;c.lineJoin='round';c.strokeStyle=col;c.stroke();
}
// 曲線的每一節沿法線逐步收尖，光帶有明暗兩道鋒面。
export function inkRibbon(c,pts,width,colors,tail=.12) {
  const [rim,body,edge]=colors,top=[],bottom=[],mid=[];
  for(let j=0;j<pts.length;j++) {
    const [x,y]=pts[j],a=pts[Math.max(0,j-1)],b=pts[Math.min(j+1,pts.length-1)];
    const k=j/(pts.length-1),v=width*(tail+(1-tail)*Math.sin(Math.PI*k)**.72);
    const factor=v/(Math.hypot(b[0]-a[0],b[1]-a[1])||1);
    const dx=(a[1]-b[1])*factor,dy=(b[0]-a[0])*factor;
    top.push([x+dx,y+dy]);bottom.push([x-dx,y-dy]);mid.push([x+dx*.44,y+dy*.44]);
  }
  poly(c,top.concat(bottom.reverse()),rim);
  poly(c,top.concat(mid.reverse()),body);
  inkStroke(c,top,edge,Math.min(1.5,width*.52));
}
export function inkSweep(c,x,y,r,begin,span,width,colors,tilt=0,squash=1) {
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(1,squash);
  const pts=Array.from({length:27},(_,i)=>{
    const k=i/26,a=begin+span*k,d=r*(.67+.33*k);
    return [Math.cos(a)*d,Math.sin(a)*d];
  });
  c.save();c.globalAlpha*=.24;inkStroke(c,pts,colors[1],width*2.7);c.restore();
  inkRibbon(c,pts,width,colors,.015);
  for(const scale of [.8,1.06]) {
    c.scale(scale,scale);inkStroke(c,pts.slice(5,25),colors[2],1);c.scale(1/scale,1/scale);
  }
  c.restore();
}
export function inkStar(c,x,y,size,col,angle=0) {
  c.save();c.translate(x,y);c.rotate(angle);
  poly(c,[[0,-size],[size*.11,-size*.13],[size*.65,0],[size*.12,size*.13],[0,size],[-size*.11,size*.13],[-size*.65,0],[-size*.1,-size*.1]],col);
  c.restore();
}
export function inkBeam(c,x,y,xx,yy,width,colors) {
  const [rim,hot,edge]=colors,l=Math.hypot(xx-x,yy-y);
  c.save();c.translate(x,y);c.rotate(Math.atan2(yy-y,xx-x));
  for(const [k,shade] of [[1.7,rim+'75'],[1,hot],[.5,edge]]) {
    const h=k*width;
    poly(c,[[0,0],[l*.61,-h],[l,0],[l*.28,h*.86]],shade);
  }
  c.restore();
}
// 每一片火星走固定拋物線，暫停或重繪時不重新取亂數。
export function inkBurst(c,x,y,age,colors,size=1,n=12) {
  if(age<0 || age>=1) return;
  c.save();c.translate(x,y);c.globalAlpha*=1-age**1.6;
  const d=godOut(age);
  glow(c,0,0,(38-20*age)*size,colors[1]+'95');
  if(age<.55) {
    inkStar(c,0,0,(42-76*age)*size,colors[2],.6);
    inkStar(c,0,0,(22-39*age)*size,'#ffffff',-.34);
  }
  for(let i=0;i<n;i++) {
    const a=i*2.4+.17,r=(25+(17*i)%39)*size;
    const dx=Math.cos(a)*r,dy=Math.sin(a)*r;
    const u=d*(.55+age*.45),h=18*age**2;
    inkStroke(c,[[dx*u,h+dy*u],[dx*d,h+dy*d]],colors[i%3],1+(1-age)*size);
    rect(c,dx*d,h+dy*d,1.4,1.4,colors[2]);
  }
  c.restore();
}
export function inkCrater(c,x,y,k,colors,size=1) {
  if(k<0 || k>=1) return;
  c.save();c.translate(x,y);c.scale(size,size);c.globalAlpha*=1-k*k;
  const d=godOut(k*2);
  glow(c,0,0,130*d+1,colors[1]+'ac',.19);
  for(const sign of [-1,1]) {
    c.save();c.scale(sign,1);
    for(let i=0;i<9;i++) {
      const u=12+i*14*d,v=Math.sin(k*Math.PI)*(12+(i*23)%45)*(1-i*.08);
      const w=5+i%4;
      poly(c,[[u-w,1],[u-1,-v*.58],[u+w,-v],[u+w,0]],'#160f23');
      poly(c,[[u-w,0],[u,-v*.71],[u+w,-v],[u,-v*.35]],colors[i%2]);
      rect(c,u+3,-v*1.31,3,3,colors[2]);
    }
    inkBeam(c,0,0,148*d,-2,3,colors);
    c.restore();
  }
  c.restore();
}
