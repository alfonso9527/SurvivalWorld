import { swordAura, drawSwordArt } from './sword.js';
import { swordArts } from '../src/sword-data.js';
import { paintInterior } from './interior.js';
import { bayKey } from '../src/farm-bays.js';
import { drawFarmBay } from './farm-scene.js';
import { pactColor } from './pact-cast.js';
import { drawJobCast } from './job-cast.js';
import { ART } from '../src/careers.js';
import { DECK, BAY } from '../src/building.js';
import { BASE, GATE } from '../src/data.js';
import { rect, glow, fade, textAt, line } from './paint.js';
import { stripe } from './city.js';

export function upstairs(c,h,cam,width,lift,scene,lit=true,hatch) {
  // 只畫進入鏡頭的樓層和艙房。
  const first=Math.max(0,Math.floor((BASE+lift-530)/DECK));
  const last=Math.min(h.decks.length,Math.ceil((BASE+lift)/DECK)+1);
  for(let j=Math.max(first,1);j<=last;j++) {
    const y=BASE-DECK*j;
    const from=Math.max(0,Math.ceil((10-cam-width)/BAY));
    const to=Math.min(h.decks[j-1]-1,Math.floor((211-cam)/BAY));
    for(let i=from;i<=to;i++) {
      const x=16-i*BAY;
      rect(c,x-6,y-167,201,170,'#0a1524');
      fade(c,x,y-150,187,150,'#295469','#132533');
      for(let k=0;k<5;k++) {
        const a=x+k*36;
        rect(c,a,y-136,34,130,'#06213688');
        rect(c,a,y-136,2,130,'#466278');
        for(const b of [-132,-14]) rect(c,a+5,y+b,24,2,'#0d1f32');
      }
      rect(c,x+6,y-49,174,6,'#081524');rect(c,x+6,y-48,174,1,'#5688a2');
      if(lit) {rect(c,x+28,y-142,119,3,'#a1f8ff');glow(c,x+86,y-140,80,'#64e2ff52');}
      const labelY=y-(h.interior?.wall?140:114);
      rect(c,x+49,labelY-8,78,16,'#0c1725');
      textAt(c,(j+1)+' 層　'+(i+1)+' 號',x+88,labelY,10,'#b4effd');
      rect(c,x,y,192,6,'#233749');stripe(c,x,y,192,4,'#78b3be');
    }
    if(h.interior) for(let i=from;i<=to;i++) paintInterior(c,h.interior,23-i*BAY,y);
    if(hatch)for(let i=from;i<=to;i++) hatch(j,i,y);
    if(scene) for(let i=from;i<=to;i++) drawFarmBay(c,scene,j,i,y,h.items);
    rect(c,GATE-7,y-162,7,167,'#243c51');
  }
  if(h.decks.length) {
    for(let j=first;j<=last && j<h.decks.length;j++) {
      const y=BASE-DECK*j-(scene?.layout[bayKey(j,0)]?65:18);
      for(let k=0;k<3;k++) {
        line(c,158,y-k*5,162,y-k*5-4,'#8efaff',2);
        line(c,162,y-k*5-4,166,y-k*5,'#8efaff',2);
      }
    }
  }
}
export function artEffect(c,p,t) {
  const a=p.career;
  if(p.swordplay) swordAura(c,p,t);
  if(a.ward>0) {
    glow(c,p.x,p.y-23,43,'#bc90ff7a');
    c.beginPath();c.arc(p.x,p.y-23,33,0,Math.PI*2);
    c.strokeStyle='#ddbbff';c.lineWidth=1.6;c.stroke();
  }
  if(a.sprint>0) for(let i=0;i<4;i++) {
    const x=p.x-p.dir*(16+Math.round((t*110+i*16)%40));
    rect(c,x,p.y-6-i*5,14,2,'#ffdf87bd');
  }
  if(a.flash<=0 || p.divine && a.fx?.startsWith('gd') || p.legion && a.fx?.startsWith('nr') || p.blood && a.fx?.startsWith('bn') || a.fx==='echo' || !ART[a.fx] || pactColor({key:a.fx})) return;
  const progress=1-a.flash/.42,col=ART[a.fx].color;
  c.save();c.translate(p.x,p.y-21);c.scale(p.dir,1);c.globalAlpha=1-progress;
  if(p.swordplay && Object.hasOwn(swordArts,a.fx)) drawSwordArt(c,p,a.fx,progress);
  else if(a.fx==='foxfire') {
    for(let i=0;i<3;i++) {
      const x=progress*ART.foxfire.range-i*13,y=(i-1)*9+Math.sin(progress*9+i)*4;
      glow(c,x,y,23,'#ff6235da');
      line(c,x-19,y+3,x,y,'#ff5747',4);
      line(c,x-10,y-2,x+3,y,'#ffe68b',3);
      rect(c,x,y-2,5,5,'#fff2d6');
    }
  } else if(a.fx==='stasis' || a.fx==='cyclone') {
    const r=ART[a.fx].range*progress,star=a.fx==='stasis';
    for(let i=0;i<3;i++) {
      const start=i*Math.PI*2/3+progress*5;
      c.beginPath();c.ellipse(0,0,r,r*.55,0,start,start+1.55);
      c.strokeStyle=col;c.lineWidth=3;c.stroke();
    }
    if(star) for(let i=0;i<14;i++) {
      const x=Math.cos(i*2.4)*r,y=Math.sin(i*2.4)*r*.55;
      rect(c,x-1,y-6,3,13,col);rect(c,x-4,y-1,9,3,'#ffedc9');
    }
  } else if(a.fx==='wave') {
    for(let i=0;i<4;i++) {
      c.beginPath();c.arc(12+progress*123-i*6,0,34,-1.1,1.1);
      c.strokeStyle=col;c.lineWidth=3;c.stroke();
    }
  } else if(a.fx==='heal') {
    for(let i=0;i<8;i++) {
      const x=Math.sin(i*4)*33,y=12-progress*60+i*3;
      rect(c,x-4,y-1,9,3,col);rect(c,x-1,y-4,3,9,col);
    }
  } else if(a.fx==='pull'||a.fx==='frost') {
    const radius=a.fx==='pull'?230*(1-progress):150*progress;
    glow(c,0,0,Math.max(2,radius),col+'77');
    c.beginPath();c.arc(0,0,radius,0,Math.PI*2);
    c.lineWidth=3;c.strokeStyle=col;c.stroke();
  } else drawJobCast(c,a.fx,ART[a.fx],progress);
  c.restore();
}
