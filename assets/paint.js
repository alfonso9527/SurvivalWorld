// 原型使用整數畫素繪製，場景與角色共用基本筆刷。
export function rect(c,x,y,w,h,color) {
  c.fillStyle=color;
  c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
export function line(c,x,y,X,Y,color,width=1) {
  const n=Math.max(Math.abs(X-x),Math.abs(Y-y),1);
  for(let i=0;i<=n;i++) rect(c,x+(X-x)*i/n,y+(Y-y)*i/n,width,width,color);
}
export function poly(c,points,color) {
  c.fillStyle=color;
  c.beginPath();
  for(const [x,y] of points) c.lineTo(Math.round(x),Math.round(y));
  c.closePath();c.fill();
}
export function textAt(c,str,x,y,size,color,align='center') {
  c.font='900 '+size+'px "Microsoft JhengHei","Noto Sans TC","Noto Sans CJK TC",sans-serif';
  c.textAlign=align;
  c.textBaseline='middle';
  c.fillStyle=color;
  c.fillText(str,Math.round(x),Math.round(y));
}
export function glow(c,x,y,r,color,squash=1) {
  c.save(); c.translate(x,y); c.scale(1,squash);
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');
  rect(c,-r,-r,r*2,r*2,g);
  c.restore();
}
export function fade(c,x,y,w,h,a,b) {
  const g=c.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,a);g.addColorStop(1,b);
  rect(c,x,y,w,h,g);
}
export function seed(n) {
  return ()=>{ n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296; };
}
export function surface(w,h) {
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext('2d');
  c.imageSmoothingEnabled=false;
  return c;
}

// 同一種血條用於一般怪、感染者與獵場，蓄力亮邊與瀕死色同時可見。
export function foeMeter(c,m,x,y,w,ink) {
  const ratio=Math.max(0,Math.min(1,m.hp/m.max));
  const left=Math.round(x-w/2),fill=Math.ceil((w-2)*ratio);
  rect(c,left,y,w,5,m.wind?'#ff9b44':'#070e20');
  rect(c,left+1,y+1,w-2,3,'#38212e');
  if(!fill)return;
  rect(c,left+1,y+1,fill,3,ratio<.25?'#ff525e':ink);
  rect(c,left+1,y+1,fill,1,'#ffffff55');
  if(m.hurt)rect(c,left+fill,y+1,1,3,'#fffbd7');
}
