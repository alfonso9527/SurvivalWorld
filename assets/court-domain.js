import { rect, poly, fade, glow, surface, seed } from './paint.js';

let netherSky;
function netherTowers(){
  if(netherSky)return netherSky;
  const c=surface(536,234),rnd=seed(718);
  fade(c,0,0,536,212,'#06153300','#3386d3');
  for(let row=0;row<2;row++){
    const tone=row?'#0b122f':'#1c3272';
    for(let x=0;x<540;x+=8+Math.floor(13*rnd())){
      const w=6+Math.floor(rnd()*8),h=26+Math.floor(rnd()*68)+(row?0:29)+Math.cos(x*.047)*23;
      const y=218-h;
      rect(c,x,y,w*2,h,tone);
      poly(c,[[x-3,y],[x+w,y-w*4],[x+w*2+3,y]],tone);
      poly(c,[[x-3,y],[x+w,y-w*4],[x,y]],'#5186cc');
      rect(c,x+w,y-w*4-10,1,11,tone);
      rect(c,x+w,y-w*4-10,1,2,'#85faff');
      for(let j=0;j<4;j++)for(let k=0;k<3;k++){
        if(rnd()<.4)rect(c,x+3+4*k,y+5+10*j,1,5,'#72daff');
      }
    }
  }
  fade(c,0,160,536,60,'#0e175600','#391871cb');
  fade(c,0,207,536,12,'#5bbdff00','#63ceeeae');
  netherSky=c.canvas;return netherSky;
}
export function courtDomain(c,p,m,t,left,width,base){
  const age=m?.throne?m.t-m.throne.at:5;
  const strength=Math.max(0,Math.min(1,(3-age)/1.4));
  c.save();c.globalAlpha*=.49+.39*strength;
  const x=p.x+151*p.dir,y=base-163;
  glow(c,x,y,136,'#1781ffd6');
  c.fillStyle='#b7ffff';c.beginPath();c.arc(x,y,54,0,Math.PI*2);c.fill();
  c.fillStyle='#121745';c.beginPath();c.arc(x-7,y-5,51,0,Math.PI*2);c.fill();
  const sky=netherTowers();
  for(let j=Math.floor(left/536);j*536<left+width;j++)c.drawImage(sky,j*536,base-218);
  for(let i=0;i<32;i++){
    const q=(t*.32+i*.31)%1;
    const dx=left+((i*.618)%1)*width+Math.sin(t+i)*11,dy=base-q*(30+i%7*12);
    glow(c,dx,dy,8,'#54afff90',1.6);rect(c,dx,dy,2,3,'#9cffff');
  }
  c.restore();
}
