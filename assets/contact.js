import { rect, line, glow, fade } from './paint.js';

// 命中火花與落地粉塵有固定上限；多段攻擊不堆疊畫面停頓，也不改變戰鬥時鐘。
export function makeContact() {
  const effects=[];
  let previous=null,flash=0;
  function clear() {effects.length=0;previous=null;flash=0;}
  function add(type,x,y,dir=1) {
    if(!Number.isFinite(x) || !Number.isFinite(y)) return;
    if(type==='hurt') flash=.18;
    const last=effects.at(-1);
    if(last && !last.life && last.x===x && last.y===y && last.type===type) return;
    effects.push({type,x,y,dir,life:0});
    if(effects.length>16) effects.shift();
  }
  function draw(c,p,cam,w,lift,dt) {
    if(previous && Math.abs(previous.x-p.x)<40) {
      if(p.grounded && !previous.ground && previous.v>100) add('land',p.x,p.y);
      if(p.grounded && previous.ground && Math.abs(previous.run)>55 && previous.run*p.vx<0) add('skid',p.x,p.y,Math.sign(previous.run));
    }
    previous={x:p.x,v:p.vy,run:p.vx,ground:p.grounded};
    for(let i=effects.length-1;i>=0;i--) {
      const e=effects[i],{x,y,type,dir}=e;
      e.life+=dt;
      const f=e.life/(type==='land'||type==='skid'?.21:.145);
      if(f>=1) {effects.splice(i,1);continue;}
      c.save();c.globalAlpha=1-f;
      if(type==='land' || type==='skid') {
        for(let j=0;j<9;j++) {
          const d=type==='skid'?dir:j%2?-1:1;
          rect(c,x+d*(6+(j*4+7)*f),y-3-f*(2+j%4*4),6-j%4,2+j%2,j%2?'#dce5eb':'#90bbcd');
        }
      } else {
        const critical=type==='critical',ink=type==='hurt'?'#ff6656':critical?'#ffca44':'#8df7ff';
        glow(c,x,y,critical?36:24,ink+'b0');
        for(let j=0;j<8;j++) {
          const angle=j*Math.PI/4+.34,dx=Math.cos(angle),dy=Math.sin(angle);
          const end=(critical?38:26)*(j%2?.48:1),start=end*f;
          line(c,x+dx*start,y+dy*start,x+dx*(start+(end-start)*.65),y+dy*(start+(end-start)*.65),j%2?ink:'#fff9df',j%2?1:2);
        }
      }
      c.restore();
    }
    if(flash>0) {
      c.save();c.globalAlpha=flash/.18;
      fade(c,cam,-lift,w,75,'#ff504488','#ff4f4700');fade(c,cam,265-lift,w,95,'#ff4f4700','#ff504488');
      c.restore();flash=Math.max(0,flash-dt);
    }
  }
  return {clear,add,draw};
}
