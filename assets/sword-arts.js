import { glow, rect, poly, line } from './paint.js';
import { readMotion, bladeCue } from '../src/sword-focus.js';

// 刀痕由兩端漸細的刃面、反光及斷續的碎光構成，出刀與消退分別取樣。
function cutTrail(c,x,y,angle,length,width,tint,phase) {
  if(phase<=0 || phase>=1) return;
  const u=Math.min(1,phase*4),r=length*.5;
  c.save();c.translate(x,y);c.rotate(angle);
  c.globalAlpha*=Math.min(1,2.3*(1-phase));
  const end=-r+length*u,mid=(end-r)*.5;
  poly(c,[[-r,0],[mid,-width],[end,0],[mid,width*.46]],tint+'92');
  line(c,-r,1,end,1,tint,2);line(c,mid-r*.46,0,end,0,'#f4ffff');
  for(let i=0;i<6;i++) {
    const at=(i+1)/7,dy=(i%2?1:-1)*(width+phase*(8+i*3));
    rect(c,-r+(end+r)*at,dy,1+i%3,1,i%3?tint:'#ffecb2');
  }
  c.restore();
}
function bladeStar(c,x,y,r,color) {
  glow(c,x,y,r*1.6,color+'87');
  poly(c,[[x-r,y],[x-2,y-2],[x,y-r*.8],[x+2,y-2],[x+r,y],[x+2,y+2],[x,y+r*.8],[x-2,y+2]],'#fff9df');
}
export function bladeField(c,p,t) {
  const a=p.swordplay,m=readMotion(a),buff=a.buff;
  c.save();c.translate(p.x,p.y-20);c.scale(p.dir,1);
  if(a.stance || buff?.starArray || buff?.edgeDomain || a.focus>=75) {
    const tone=buff?.edgeDomain?'#ffc66a':a.stance==='flyingForm'?'#fdd89a':'#7fdcff';
    for(let i=0;i<9;i++) {
      const u=(t*1.3+i*.37)%1;
      rect(c,Math.sin(i*14.3+u)*24,17-u*44,1+i%2,2+(i%3),tone);
    }
    if(a.focus===100 || buff?.edgeDomain) glow(c,6,4,27,tone+'55');
  }
  if(a.chain===3 && p.swing && a.sp?.tripleStar) {
    const r=a.sp.heavenStar?156:108;
    for(let i=-1;i<=1;i++) cutTrail(c,0,0,i*.13,r*2,5,'#9defff',1-p.swing/.35);
  }
  if(m?.dodge) for(let i=0;i<5;i++) line(c,-10-i*5,i*5-8,22,i*5-10,'#a4fff4',2);
  if(m?.hold || m?.draw) {
    const ready=['追斬','放開'].includes(bladeCue(a));
    if(m.hold) {
      const u=Math.min(1,m.hold.age/.35);
      for(let j=0;j<10;j++) {
        const angle=t*3+.628*j,r=31-23*u;
        rect(c,9+Math.cos(angle)*r,5+Math.sin(angle)*r,2,2,ready?'#ffd767':'#91efff');
      }
    }
    if(ready) bladeStar(c,9,5,14+Math.sin(22*t)*3,'#ffb629');
  }
  c.restore();
}
export function advancedBladeEffect(c,spec,f) {
  const {style,color,range=44}=spec,u=1-(1-f)**3;
  if(spec.dash) return;
  const span=spec.radial?range*1.92:range,cx=spec.radial?0:range*.5;
  if(['flurry','rake','cross'].includes(style)) {
    const count=spec.strikes||3;
    for(let i=0;i<count;i++) {
      const angle=(i%2?-1:1)*(.19+i*.065);
      cutTrail(c,cx+Math.sin(i*5)*span*.14,12*Math.cos(i*4),angle,span*.78,6,color,(f-.085*i)*1.55);
    }
  } else if(['pierce','draw'].includes(style)) {
    const angle=style==='draw'?-.14:.03;
    cutTrail(c,cx,0,angle,span,10,color,f);
    cutTrail(c,cx,-6,angle*.72,span*.96,3,'#a9eeff',f-.075);
    bladeStar(c,u*range,Math.sin(angle)*cx,8,color);
  } else if(['ring','crescent','release'].includes(style)) {
    for(let j=-1;j<=1;j++) {
      for(let i=0;i<32;i++) {
        const angle=u*4+i*.141+j*1.8;
        const r=range*(.45+.55*u)*(1-Math.abs(j)*.1);
        line(c,Math.cos(angle)*r,Math.sin(angle)*23+j*9,Math.cos(angle+.15)*r,Math.sin(angle+.15)*23+j*9,i>27?'#ffffff':color,1+i/13);
      }
    }
  } else {
    for(let i=0;i<7;i++) {
      const angle=i*Math.PI/3.5;
      cutTrail(c,6,0,angle,54+u*25,4,color,f);
    }
    bladeStar(c,6,0,14,color);
  }
}

// 使用角色本人的紙娃娃重繪殘影，服裝與手中武器一併保留。
export function bladeAfterimages(c,p,t,drawActor) {
  const m=readMotion(p.swordplay);
  if(!m?.trace) return;
  const final=m.finale>0,span=m.to-m.from,dir=m.dir;
  const fade=m.trace/(final?.78:.36),age=1-fade;
  c.save();
  if(final) {
    c.globalAlpha=.42*Math.min(1,fade*4,age*12);
    rect(c,p.x-1600,p.y-850,3200,1700,'#070f26');
    c.globalAlpha=1;
  }
  const count=Math.abs(span)>46?4:2;
  for(let i=0;i<count;i++) {
    const u=i/count;
    c.save();c.globalAlpha=fade*(.13+u*.31);
    const x=m.from+span*u-dir*(!span?(i+1)*14:0);
    drawActor(c,{...p,x,dir,y:m.y,hurt:0,swing:.31-.24*u,attackPhase:.08+.74*u},t-.04*i,false,1,.9);
    c.restore();
  }
  if(span) {
    for(let i=-1;i<=1;i++) cutTrail(c,m.from+span*.5,m.y-18+i*6,i*.05,Math.abs(span)+31,6,'#7adfff',age);
  }
  for(const x of m.marks) {
    const total=final?12:3;
    for(let i=0;i<total;i++) {
      const v=final?(age-i*.042)*1.47:(age-i*.11)*1.25;
      cutTrail(c,x+14*Math.cos(i*4.7),m.y-24+12*Math.sin(i*2.6),i*2.4+.34,final?114:69,final?5:3,
        i%3===2?'#e0fcff':final?'#63bfff':m.tone,v);
    }
    if(final && age>.73) bladeStar(c,x,m.y-22,10+fade*66,'#b8ecff');
  }
  c.restore();
}
