import { drawGait } from './enemy-strides.js';
import { glow, rect, poly, textAt } from './paint.js';
import { foe } from './actors.js';

// 警戒、蓄力、出招三個獨立姿勢。裁框使用原圖座標，腳底對齊地面。
const hunterFrames={
  boar:[.159,[14,60,408,338],[430,74,810,335],[826,66,1254,324]],
  toad:[.145,[32,474,394,756],[440,458,808,758],[844,444,1210,756]],
  mantis:[.153,[22,842,378,1204],[424,812,798,1204],[814,878,1248,1192]]
};
let hunterSheet;
export function hunterTexture() {
  if(typeof Image==='undefined') return null;
  if(!hunterSheet) {
    hunterSheet=new Image();
    hunterSheet.src='assets/enemies/hunters.webp?v=150';
  }
  return hunterSheet;
}
function dangerLane(c,m,type,progress) {
  const rush=m.kind==='boar',len=rush?type.rush*type.dash+type.reach:type.reach;
  const {color,height}=type;
  rect(c,0,-height,len,height,color+'28');
  rect(c,0,-3,len,3,'#1a1525');
  rect(c,0,-3,len*progress,3,color);
  rect(c,len-2,-height,2,height,color);
  if(rush) {
    for(let x=33;x<len-4;x+=20) {
      const y=-12;
      poly(c,[[x-8,y-6],[x,y],[x-8,y+6],[x-4,y],[x-8,y-6]],color);
    }
  } else {
    for(const y of [-height,-4]) rect(c,len-13,y,13,2,color);
    rect(c,0,-height,len,1,color+'aa');
  }
}
function acidArc(c,m,type) {
  const x=(m.aimX-m.x)*m.dir,r=type.radius;
  glow(c,x,-2,r*1.5,'#98ff4d99',.37);
  c.beginPath();c.ellipse(x,-3,r,8,0,0,Math.PI*2);
  c.fillStyle='#426e2290';c.fill();
  c.strokeStyle='#ddff72';c.lineWidth=2;c.stroke();
  for(const side of [-1,1]) rect(c,x+side*r-1,-13,2,11,'#edff8e');
  if(m.burst) {
    const t=1-m.burst/.24;
    for(let i=-4;i<=4;i++) {
      const h=(1-t)*(1-Math.abs(i)/6)*type.height;
      const dx=x+i*r*.22;
      poly(c,[[dx-6,0],[dx+i*t*2,-h],[dx+6,0]],i%2?'#91e934':'#dafa64');
      rect(c,dx+i*t*2,-h-7,3,4,'#e9ff9f');
    }
  } else {
    const u=Math.max(0,1-m.wind/type.flight);
    for(let i=4;i>=0;i--) {
      const t=Math.max(0,u-i*.042),dx=20+(x-20)*t,y=-29*(1-t)-4*t*(1-t)*64;
      if(!i) glow(c,dx,y,17,'#b9ff48e0');
      rect(c,dx-5+i,y-5+i,11-2*i,11-2*i,i?'#aaff468e':'#a6e536');
      if(!i) rect(c,dx-3,y-3,5,4,'#fffdd9');
    }
  }
}
function moonCut(c,t) {
  c.globalAlpha=1-t*.92;
  for(const sign of [-1,1]) {
    c.save();c.translate(19+8*t,-40);c.scale(1,sign);
    c.beginPath();c.moveTo(0,-40);c.quadraticCurveTo(87,-12,46,38);
    c.quadraticCurveTo(69,0,0,-40);c.fillStyle='#9256ff';c.fill();
    c.beginPath();c.moveTo(5,-38);c.quadraticCurveTo(84,-12,46,38);
    c.strokeStyle='#a7f6ff';c.lineWidth=2;c.stroke();c.restore();
  }
}
export function drawHunter(c,m,type,t,frame=-1) {
  const img=hunterTexture(),loaded=img?.complete && img.naturalWidth;
  const pose=m.dash || m.burst || (m.kind==='toad' && m.wind && m.wind<=type.flight)?2:m.wind?1:0;
  const [scale,...frames]=hunterFrames[m.kind];
  const [l,top,r,b]=frames[pose],w=(r-l)*scale,h=(b-top)*scale;
  const hop=m.ice || pose?0:Math.sin(t*4)*.8;
  if(!loaded) foe(c,m,t);
  c.save();c.translate(Math.round(m.x),Math.round(m.y));c.scale(m.dir,1);
  if(m.wind && m.kind!=='toad') dangerLane(c,m,type,1-m.wind/type.wind);
  if(m.dash) {
    for(let i=0;i<5;i++) {
      const x=-21-i*4-9*Math.sin(t*32+i);
      rect(c,x-23,-4-i*6,32,2,i%2?'#fff5b8':'#ff7b3e');
    }
  }
  if(loaded) {
    c.save();
    c.imageSmoothingEnabled=true;
    if(m.hurt) c.filter='brightness(2.6)';
    if(!drawGait(c,m.kind,frame)) c.drawImage(img,l/2,top/2,(r-l)/2,(b-top)/2,-w/2,-h-hop,w,h);
    c.restore();
  }
  if(m.kind==='toad' && (m.wind || m.burst)) acidArc(c,m,type);
  if(m.kind==='mantis' && m.burst) moonCut(c,1-m.burst/.24);
  if(m.wind) glow(c,11,-21,23,type.color+'77');
  c.restore();
  const y=m.y-(m.kind==='mantis'?72:m.kind==='toad'?68:59);
  rect(c,m.x-27,y-7,54,15,'#0d1125ec');
  textAt(c,(m.wind?'! ':'')+type.name,m.x,y,10,type.color);
  rect(c,m.x-23,y+7,46,4,'#21192a');
  rect(c,m.x-22,y+8,44*m.hp/m.max,2,type.color);
}
