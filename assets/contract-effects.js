import { hunterType } from '../src/enemy-types.js';
import { glow, line, poly, rect, textAt } from './paint.js';

// 只讀取遊戲的計時與印記。暫停、重繪及換區不會重新造成傷害。
export function drawContractField(c,p,t,foes) {
  const a=p.pack;
  if(!a) return;
  const b=a.buff,x=p.x,y=p.y,unit=id=>a.units[id]?.out;
  const rain=unit(10)&&b.storm,storm=unit(7)&&b.thunder;
  c.save();
  if(a.barrier||a.shield||b.sanctum||b.purify||a.rally) {
    const tone=b.sanctum?'#ffdd84':a.rally?'#ff9aca':'#72f1ff';
    const size=b.sanctum?182:a.rally?116:46;
    glow(c,x,y,size*1.25,tone+'56',.15);
    c.save();c.translate(x,y);c.scale(1,.16);c.rotate(t*.5);
    for(const r of [size,size*.9]) {
      c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.lineWidth=2;c.strokeStyle=tone+'99';c.stroke();
    }
    for(let j=0;j<16;j++) {
      c.rotate(Math.PI/8);poly(c,[[0,size+7],[3,size*.95],[0,size*.8],[-3,size*.95]],tone);
    }
    c.restore();
    if(a.barrier||a.shield) {
      c.beginPath();c.arc(x,y-25,38,0,2*Math.PI);c.strokeStyle=tone+'99';c.stroke();
    }
  }
  if(rain||storm) {
    for(let i=0;i<48;i++) {
      const u=x-240+(i*139)%480,v=y-(i*31+220-(t*195)%220)%220;
      line(c,u,v,u-3,v+7,'#9fdfff8c');
    }
    if(t%1<.18) {
      const target=foes.find(m=>m.charge&&Math.abs(m.x-x)<240);
      if(target) {
        const m=target.x,n=target.y;
        poly(c,[[m+28,n-208],[m-11,n-106],[m+3,n-108],[m,n-21],[m+15,n-118],[m+1,n-115]],'#d8faffc9');
      }
    }
  }
  if(unit(9)&&b.flame||unit(3)&&b.fog) {
    for(let i=0;i<36;i++) {
      const v=(t*25+i*13)%33,u=x-215+i*12+Math.sin(t*5+i)*5;
      const col=unit(9)&&b.flame&&i%3?'#ff8037':'#92ef87';
      glow(c,u,y-v,16,col+'44');rect(c,u,y-v,2,3,col+'ce');
    }
  }
  const egg=a.units[9]?.egg;
  if(egg) {
    glow(c,x-40,y-14,28,'#ff8350');
    c.beginPath();c.ellipse(x-40,y-12,9,12,0,0,2*Math.PI);c.fillStyle='#ffe397';c.fill();
    textAt(c,Math.ceil(egg),x-40,y-12,10,'#a34316');
  }
  if(unit(2)) for(let j=0;j<a.units[2].stack;j++) {
    const r=j*Math.PI/3+1.6*t,u=x+a.units[2].dx+Math.cos(r)*33,v=y-66+Math.sin(r)*18;
    poly(c,[[u-2,v],[u,v-12],[u+2,v],[u,v+4]],'#edfcff');
  }
  c.restore();
}
export function drawSeal(c,m,p) {
  const a=p.pack;
  if(!a) return;
  const x=m.x,y=m.y-(m.kind==='king'?126:m.kind==='bat'?95:hunterType(m)?88:m.big?96:69),marked=m.marked&&a.focus;
  if(marked) poly(c,[[x-6,y-12],[x,y-4],[x+6,y-12],[x,y-10]],'#ffc477');
  if(m.seal&&a.sp.inscribe) {
    rect(c,x-11,y,22,4,'#15112c');
    rect(c,x-10,y+1,20*m.seal/(4+a.sp.inscribe*2),2,'#faafff');
  }
  if(m.fire||m.venom||m.bleed) glow(c,x,m.y-6,24,m.fire?'#ff992d99':m.venom?'#a4ff5680':'#ff4a5b80',.5);
}
