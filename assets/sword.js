import { edgeRibbon } from './attack-motion.js';
import { rect, line, poly, glow } from './paint.js';
import { BASE } from '../src/data.js';
import { readMotion } from '../src/sword-focus.js';
import { bladeShape } from '../src/sword-combat.js';
import { advancedBladeEffect, bladeField } from './sword-arts.js';

// 練習劍只佔用空的武器外觀。刃紋、護手與劍穗隨手腕一起旋轉。
export function practiceBlade(c) {
  const edge='#17223b';
  rect(c,-6,-2,16,5,edge);rect(c,-5,-1,13,3,'#337378');
  for(let x=-4;x<5;x+=3) line(c,x,1,x+2,-1,'#a2f3db');
  poly(c,[[6,-3],[33,-3],[41,-1],[34,3],[6,4]],edge);
  poly(c,[[8,-2],[33,-2],[39,-1],[34,2],[8,3]],'#74c3da');
  rect(c,10,-2,23,1,'#eaffff');line(c,10,2,37,0,'#ffffff');rect(c,11,0,19,1,'#3989ad');
  rect(c,4,-7,4,15,edge);rect(c,5,-6,2,13,'#e2943d');
  rect(c,6,-5,1,10,'#ffed9a');rect(c,4,-1,5,3,'#ffde74');rect(c,5,-1,2,2,'#439592');
  rect(c,-7,-2,3,5,'#fbc760');line(c,-7,1,-11,6,'#df4847',2);rect(c,-13,6,4,3,'#ff7754');
}
function bladeArc(c,x,y,rx,ry,from,sweep,width,color) {
  for(let i=0;i<=82;i++) {
    const f=i/82,a=from+sweep*f,u=Math.cos(a),v=Math.sin(a),w=Math.sin(f*Math.PI)*width;
    const X=x+u*rx,Y=y+v*ry;
    line(c,X,Y,X-u*w,Y-v*w,color,2);
    rect(c,X,Y,2,2,'#f2ffff');
    if(i%11===4) rect(c,X+u*6,Y+v*6,3,2,'#fff6b7');
  }
}
// 收劍停在腰側，抬手與下劈交替，第三段沿水平方向掃過。
export function swordAngle(p,phase) {
  const n=p.swordplay.chain,up=n===2 || p.career.fx==='moonCut' && p.career.flash>0;
  const ease=q=>q*q*(3-2*q);
  const cut=ease(Math.min(1,Math.max(0,(phase-.09)/.38)));
  const recover=ease(Math.min(1,Math.max(0,(phase-.57)/.43)));
  const angle=n===3?-.87+1.28*cut:up?.72-2.56*cut:-2.19+2.85*cut;
  return angle+(-.75-angle)*recover;
}
export function swordCombo(c,a,phase,p) {
  const finish=a.chain===3;
  if(p && phase<=.09)return;
  c.save();
  if(p && phase>.09){
    c.translate(2,-17);
    edgeRibbon(c,f=>{
      const v=swordAngle(p,Math.max(0,phase-(1-f)*.26)),x=Math.cos(v),y=Math.sin(v);
      return [66*x,66*y,x,y];
    },finish?'#ffc660':'#70faff',finish?14:9);
    if(finish)bladeArc(c,0,0,78,20,-1.83+phase,2,7,'#ffd761');
    c.restore();return;
  }
  if(a.chain===2) c.scale(1,-1);
  const angle=-2.4+phase*1.65;
  bladeArc(c,0,a.chain===2?21:-21,71,finish?21:31,angle,1.8,finish?12:7,finish?'#ffc65f':'#55d5e5');
  if(finish) line(c,10,-13,76,-28,'#fff4bd',2);
  c.restore();
}
export function swordAura(c,p,t) {
  const a=p.swordplay;
  bladeField(c,p,t);
  if(!a.guard && !a.riposte) return;
  c.save();c.translate(p.x,p.y-21);c.scale(p.dir,1);
  if(a.guard) {
    glow(c,18,0,25,'#85f8ff80');
    bladeArc(c,4,0,26,28,-1.47,2.94,4,'#6df7ed');
    line(c,16,-9,26,9,'#fff6ac',2);line(c,16,9,26,-9,'#fff6ac',2);
  } else {
    glow(c,8,0,34,'#ffc03570');
    for(let i=0;i<8;i++) {
      const x=21*Math.cos(i*2.4+t*3),y=19-(t*42+i*11)%46;
      rect(c,x,y,2,5,'#ffcf56');rect(c,x-1,y+2,4,1,'#fff4a1');
    }
  }
  c.restore();
}
export function drawSwordArt(c,p,k,f) {
  k=readMotion(p.swordplay)?.auto?.current??k;
  const a=p.swordplay,spec=bladeShape(a,k),range=spec.range,u=1-(1-f)**3;
  if(spec.dash) {
    bladeArc(c,0,0,31,28,f*4-2.3,2,6,spec.color);
    return;
  }
  if(spec.style) return advancedBladeEffect(c,spec,f);
  if(k==='moonCut') {
    if(spec.radial) bladeArc(c,0,-2,range,42,1.1,3.9,8,'#a1dfff');
    bladeArc(c,3,6,range-5,57,.89-u*2.39,1.6,14,'#2ebcd7');
    bladeArc(c,5,5,range-16,46,1-u*2.39,1,4,'#98fff0');
  } else if(k==='drawCut') {
    const x=u*range;
    glow(c,x,0,31,'#89bfffaa');
    for(let j=-1;j<=1;j++) line(c,x*.32,j*8+5,x,j*5-5,j?'#91d9ff':'#ffffff',j?1:3);
    bladeArc(c,x-21,0,22,40,-1.39,2.78,9,'#5199fd');
  } else if(k==='windCut') {
    for(let i=0;i<3;i++) bladeArc(c,0,9-i*9,range*(.7+.3*u),19,i*2+f*6,2.7,7,'#43deae');
  } else if(k==='thousandCuts') {
    glow(c,0,0,76,'#ffbd6180');
    for(let i=0;i<9;i++) {
      const x=(i-4)*(range-30)/4,y=11*Math.sin(i*7);
      const dx=i%2?31:-31,v=Math.min(1,Math.max(0,(f-.035*((i*5)%9))*5));
      if(!v) continue;
      line(c,x-dx,y+40,x+dx*(2*v-1),y+40-80*v,'#ec8b45',5);
      line(c,x-dx+1,y+40,x+dx*(2*v-1)+1,y+40-80*v,'#fff5b8',2);
      rect(c,x-6,y,13,2,'#fffadc');rect(c,x,y-5,2,12,'#ffffff');
    }
  }
}
export function swordWarning(c,d) {
  const {left,right}=d.mark,w=right-left;
  rect(c,left,BASE-43,w,43,'#fe3c4a35');
  rect(c,left,BASE-5,w,5,'#5b2139');
  rect(c,left,BASE-5,w*(1-d.decision/d.duration),4,'#ffb37b');
  for(const x of [left,right]) {
    rect(c,x-1,BASE-43,2,43,'#fa5d64');
    rect(c,x-4,BASE-45,8,3,'#ffe893');
  }
}
