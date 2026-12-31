import { edgeRibbon } from './attack-motion.js';
import { line, poly, rect, glow } from './paint.js';

export function bloodMantle(c,q,stride) {
  const sway=Math.sin(q.t*4),flow=Math.sin(q.t*5)*3,trail=10*stride*(1-q.sit);
  // 內襯、兩側衣襬和金繡線分開擺動，落座時衣襬順著扶手垂下。
  for(const side of [-1,1]) {
    c.save();c.scale(side,1);
    const x=18+sway*side*3-(side<0?-trail:0),y=6+flow*side-q.sit*4;
    poly(c,[[0,-23],[13,-24],[16,-12],[x+3,y-4],[x-2,y-5],[x,y+2],[10,y-2],[4,2],[0,-16]],'#240f29');
    poly(c,[[0,-21],[12,-22],[14,-13],[x+1,y-6],[x-5,y-7],[x-2,y-1],[11,y-4],[6,0]],'#a4113c');
    poly(c,[[7,-18],[12,-15],[x-5,y-6],[9,y-7]],'#5c1134');
    line(c,12,-20,x,y-6,'#fc535a');line(c,x-4,y-5,10,y-3,'#ffb150');
    c.restore();
  }
}
export function bloodLegs(c,q,shoe,front) {
  const u=q.sit;
  if(front && u<=0) return;
  function leg(side,up) {
    c.save();
    const x=side*(4-u*2)+u*(up?9:-4),y=-6+q.hover*1.6+u*(up?-1:2);
    c.translate(x,y);c.rotate(up?.31*q.hover*(1-u)-.97*u:.31*q.hover*side);
    if(up) {
      const length=Math.round(6+9*u);
      rect(c,-5,-length,10,length,'#121022');rect(c,-3,1-length,6,length-4,'#414362');
      rect(c,1,1-length,2,length-6,'#767096');
    }
    shoe(0,0);c.restore();
  }
  if(front) leg(1,true);
  else {leg(-1,false);if(!u) leg(1,false);}
}
export function bloodArms(c,q,hand) {
  const {chin,sit,raise,snap,cast,handX:x,handY:y,t}=q;
  function sleeve(a,b,u,v) {
    line(c,a-3,b-3,u-3,v-3,'#150e24',7);
    line(c,a-2,b-2,u-2,v-2,'#6b1238',5);
    line(c,a-1,b-2,u-1,v-2,'#eb4860',2);
    rect(c,u-3,v,6,2,'#f7b353');
  }
  if(sit || q.moon || !q.royal) {
    const elbow=-10-sit*8,px=-10-chin*4,py=-11-chin*13;
    sleeve(-8,-16,elbow,-10);sleeve(elbow,-10,px,py+2);hand(px,py);
  }
  const bend=11+raise*10+sit*2;
  sleeve(7,-17,bend,-12);sleeve(bend,-12,x-2,y+2);
  hand(x,y);
  if(cast>.01){
    c.save();c.globalAlpha*=cast;
    for(let j=-1;j<=1;j++)edgeRibbon(c,f=>{
      const v=-1.13+2.4*q.phase-(1-f)*1.2+j*.21;
      const r=24+5*j,u=Math.cos(v),w=Math.sin(v);
      return [x+u*r,y+w*r,u,w];
    },j?'#ff254d':'#ffae73',4);
    c.restore();
  }
  const pointing=raise || cast || q.royal;
  if(!pointing) return;
  const fx=x+5+snap*2-raise*3,fy=y-2-raise*6+snap*5-cast*3;
  line(c,x+1,y-2,fx-1,fy-1,'#23132d',3);line(c,x+2,y-1,fx,fy,'#ffdda9');
  if(raise>.65 && !snap) {
    line(c,x+3,y-1,x+6,y-5,'#160d25',3);line(c,x+4,y,x+7,y-4,'#fdb791');
  }
  const r=2+Math.sin(t*5)*.5+cast*1.5;
  glow(c,fx,fy,10+cast*8,'#ff0546dc');
  if(!raise) {
    const h=fy-5+Math.sin(t*4);
    poly(c,[[fx,h-r-2],[fx+r,h],[fx+1,h+r],[fx-1,h+r],[fx-r,h]],'#ed1045');
    rect(c,fx-1,h-1,2,2,'#fff2c5');
  }
  if(snap) {
    c.save();c.translate(fx,fy);c.globalAlpha*=snap;
    glow(c,0,0,33,'#ffc271');
    for(let i=0;i<8;i++) {
      poly(c,[[-2,0],[0,-(i%2?11:24)*(2-snap)],[2,0]],'#fff6d6');c.rotate(Math.PI/4);
    }
    c.restore();
  }
}
