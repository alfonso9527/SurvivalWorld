import { glow, rect, poly, line } from './paint.js';

// 細長的劍影用兩面刃色、金色護手與一道尾光描繪，方向與揮劍者一致。
function echoBlade(c,x,y,angle,size,color) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  poly(c,[[-35,0],[-6,-3],[13,0],[-6,3]],color+'80');
  poly(c,[[-6,-2],[9,-2],[16,0],[9,2],[-6,2]],color);
  rect(c,-6,-1,18,1,'#fffefa');rect(c,-8,-5,2,10,'#ffcc70');rect(c,-13,-1,6,2,'#fff8da');
  c.restore();
}
export function bladeField(c,p,t) {
  const {stance,buff,chain,sp}=p.swordplay;
  if(!stance && !buff?.starArray && !buff?.edgeDomain && !(chain===3 && sp?.tripleStar)) return;
  c.save();c.translate(p.x,p.y-20);c.scale(p.dir,1);
  if(stance==='swiftForm') {
    for(let j=0;j<3;j++) rect(c,-17-(t*54+j*7)%21,j*5,10,1,'#86fff3');
  } else if(stance==='flyingForm') {
    for(let j=0;j<2;j++) echoBlade(c,-22-j*7,-13+Math.sin(t*4+j)*4+j*12,-.87,.66,'#ffda71');
  }
  if(buff?.starArray || buff?.edgeDomain) {
    const domain=buff.edgeDomain,tint=domain?'#ffa8d8':'#a0c2ff',n=domain?10:7;
    for(let i=0;i<n;i++) {
      const theta=t*1.4+i*2*Math.PI/n;
      echoBlade(c,Math.cos(theta)*53,Math.sin(theta)*14+(domain?-12:8),theta+.6,.53,tint);
    }
  }
  if(p.swing && chain===3 && sp?.tripleStar) {
    const r=sp.heavenStar?146:96;
    for(let i=0;i<5;i++) {
      const f=t*8+i*1.257;
      echoBlade(c,Math.cos(f)*r,Math.sin(f)*18,f+1.57,.76,sp.heavenStar?'#fff390':'#9fcfff');
    }
  }
  c.restore();
}
export function advancedBladeEffect(c,spec,f) {
  const {style,color:tint,range=40}=spec,u=1-(1-f)**3,x=u*range;
  const spark=(x,y)=>{rect(c,x-4,y,10,2,tint);rect(c,x,y-5,2,11,'#fffbd7');};
  if(style==='rift') {
    const y=32-u*66;
    glow(c,x,y,30,tint+'99');
    poly(c,[[5,17],[x*.5,y*.5-9],[x,y],[x*.5,y*.5+7]],'#312153');
    for(let i=-1;i<=1;i++) line(c,4,18+i*2,x,y+i*10,i?tint:'#ffffff',2);
    for(let i=1;i<12;i++) spark(x*i/12,17+(y-17)*i/12+Math.sin(i*3.7)*24*f);
  } else if(style==='rain'||style==='split') {
    const n=style==='rain'?13:spec.radial?7:3;
    for(let i=0;i<n;i++) {
      const dx=range*(spec.radial?2*i/(n-1)-1:(i+1)/n);
      const v=Math.min(1,Math.max(0,(f-.055*(i%5))*3));
      if(!v) continue;
      echoBlade(c,dx,-98+108*v,1.6,style==='split'?2:1,tint);
      if(v===1) spark(dx,18);
    }
  } else if(['pierce','beam','bolt','flying'].includes(style)) {
    glow(c,x,-5,24,tint+'9a');
    const n=style==='beam'?3:1;
    for(let i=0;i<n;i++) {
      const y=(i-(n-1)/2)*11;
      line(c,x*.18,y+2,x,y-5,tint+'b8',2);
      echoBlade(c,x-9,y-5,-.07,1.3,tint);
    }
    if(style==='bolt') for(let i=0;i<10;i++) line(c,x*i/10,i%2?8:-12,x*(i+1)/10,i%2?-12:8,'#e0faff',2);
  } else if(style==='cross') {
    for(const dir of [-1,1]) line(c,8,dir*30,x,-dir*30,tint,4);
    spark(x/2,0);
  } else {
    const n=style==='array'?7:style==='lotus'?8:style==='domain'?12:5;
    const r=style==='store'?range-x:x;
    for(let i=0;i<n;i++) {
      const a=i*2*Math.PI/n+f*2.4,dx=r*Math.cos(a),dy=r*Math.sin(a)*(style==='lotus'?.55:.2);
      echoBlade(c,dx,dy,style==='lotus'?a:a+1.6,1,tint);
      if(style==='crescent'||style==='ring') {
        c.beginPath();c.ellipse(0,0,r,19,0,a,a+.92);c.strokeStyle=tint;c.lineWidth=4;c.stroke();
      }
    }
  }
}
