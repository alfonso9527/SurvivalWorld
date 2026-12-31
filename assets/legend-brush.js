import { glow, poly, rect } from './paint.js';

export const legendAtlas='assets/royal/signs.webp?v=1000';
let legendSheet;
export const artLimit=q=>Math.max(0,Math.min(1,q));
export function artEase(q){
  const f=artLimit(q);
  return f*f*(3-2*f);
}
// 主圖各佔一格。僅在相關試演或實戰出現時載入。
export function warmLegend(){
  if(typeof Image==='undefined')return false;
  if(!legendSheet){
    legendSheet=new Image();legendSheet.src=legendAtlas;
  }
  return true;
}
export function legendSprite(c,i,x,y,size){
  if(!warmLegend() || !legendSheet.naturalWidth || !legendSheet.complete)return false;
  const u=i%2*480,v=i<2?0:480,r=size/2;
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(legendSheet,u,v,480,480,x-r,y-r,size,size);
  c.restore();return true;
}
export function legendRing(c,r,ink,width=1,from=0,span=Math.PI*2){
  c.beginPath();c.arc(0,0,r,from,from+span);c.strokeStyle=ink;c.lineWidth=width;c.stroke();
}
export function legendSpire(c,x,y,a,d,w,ink){
  c.save();c.translate(x,y);c.rotate(a);
  poly(c,[[0,0],[d*.23,-w],[d,0],[d*.18,w]],ink);
  poly(c,[[0,0],[d*.28,-w*.4],[d*.84,0]],'#fffbe7');
  c.restore();
}
export function legendDial(c,x,y,r,t,n,col,flat=1){
  c.save();c.translate(x,y);c.scale(1,flat);c.rotate(t);
  legendRing(c,r,col,1.3);legendRing(c,r*.91,col+'9a');
  for(let i=0;i<n;i++){
    c.rotate(Math.PI*2/n);
    legendRing(c,r*.84,col+'b5',2,0,3.9/n);
    poly(c,[[r*.83,0],[r,-3],[r*1.13,0],[r,3]],col);
    rect(c,r-1,-1,2,2,'#fffbd1');
  }
  c.restore();
}
export function legendBurst(c,x,y,progress,r,col,tilt=1){
  if(progress<0 || progress>=1)return;
  const f=1-(1-progress)**3;
  c.save();c.translate(x,y);c.scale(1,tilt);c.globalAlpha*=1-progress;
  glow(c,0,0,r*.8,col+'b0');
  legendRing(c,r*f,col,1+4*(1-f));legendRing(c,r*f*.84,'#fff9ce',1);
  for(let j=0;j<18;j++){
    const a=j*2.39996,v=r*(.18+.72*f)*(j%4+5)/8;
    legendSpire(c,v*Math.cos(a),v*Math.sin(a),a,r*(.36-.21*f),j%3+1,col);
  }
  c.restore();
}
