import { rect, line, glow, poly, textAt, fade } from './paint.js';
import { disasterOf, encounters } from '../src/disaster-data.js';
import { infectedSprite, visitorSprite } from './outbreak-cast.js';
import { fieldSites } from '../src/disaster.js';
import { GATE, BASE } from '../src/data.js';

// 特效以世界座標對齊平台和街面，不消耗地圖或戰鬥亂數。
export function disasterScene(c,f,cam,width,t) {
  const w=disasterOf(f.world.id);
  if(!w || f.room>=0) return;
  c.save();c.beginPath();c.rect(GATE+6,0,f.end-GATE,310);c.clip();
  const x=Math.max(cam,GATE),end=cam+width;
  const tone={fallout:'#88b622',dunes:'#ed9d3e',outbreak:'#ba3125',flood:'#1989bc',frost:'#98dfff'}[w.id];
  fade(c,x,0,width,271,tone+'85',tone+'27');
  fade(c,x,189,width,78,tone+'00',tone+'60');
  for(let i=Math.floor(x/320);i<=Math.floor(end/320);i++) {
    const a=i*320+278;
    if(w.id==='outbreak') {
      glow(c,a,160,84,'#ef3d1d88');
      for(const y of [182,201]) {
        rect(c,a-43,y,86,6,'#24191e');
        for(let j=-41;j<40;j+=12) for(let k=0;k<5;k++) rect(c,a+j+k,y+k,6,1,'#ffb643');
      }
      rect(c,a-16,183,32,22,'#48161e');textAt(c,'封 鎖',a,194,10,'#fff4d3');
    } else if(w.id==='fallout') {
      for(let j=0;j<2;j++) {
        const b=a+31*j;
        rect(c,b,226,26,38,'#182c24');rect(c,b+3,227,20,35,'#4e6540');
        for(const y of [227,235,255]) rect(c,b,y,26,3,'#adcc68');
        glow(c,b+13,244,30,'#b4ff3c66');
        textAt(c,'☢',b+13,245,16,'#e3ff73');
      }
    } else if(w.id==='dunes') {
      poly(c,[[a-165,264],[a-95,244],[a+36,211],[a+126,248],[a+187,264]],'#b87039');
      poly(c,[[a-161,264],[a+36,211],[a-13,251],[a-39,264]],'#ecaf5c');
      for(let j=0;j<10;j++) rect(c,a-99+j*7,260-(j%4)*4,8+j*3,1,'#ffdb8f');
      glow(c,a,82,81,'#ffaa4ea8');
    } else if(w.id==='frost') {
      for(let j=0;j<22;j++) {
        const b=a-46+j*10,h=9+(j*13)%29;
        poly(c,[[b,104],[b+10,104],[b+4,104+h]],'#c6f5ffb0');
        line(c,b,104,b+4,104+h,'#e0fcff');
      }
      rect(c,a-46,101,220,5,'#e7fbff');
    }
  }
  if(w.id==='frost') {
    rect(c,x,261,width,4,'#e0fcff');
    for(const l of f.ledges) if(l.x>x-120 && l.x<end+120) rect(c,l.x-l.w/2,BASE-l.h-3,l.w,4,'#e0fcff');
  }
  if(w.id!=='flood') for(let i=0;i<width/4;i++) {
    const dust=w.id==='dunes',fall=w.id==='frost';
    const dx=(i*137+Math.sin(i+t)*6-t*(dust?98:15)+1e6)%width;
    const y=((i*43.7+t*(fall?32:dust?3:-24))%276+276)%276;
    rect(c,cam+dx,y,dust?8:1+i%2,fall?2:1,w.color+'ba');
  }
  c.restore();
}
function drawFieldVisitor(c,d,x,t,playerX) {
  glow(c,x,BASE+1,26,'#07101ede',.17);
  if(visitorSprite(c,encounters[d.visitor].art,x,BASE,t,playerX)) return;
  rect(c,x-10,222,21,20,'#282a40');rect(c,x-7,227,14,13,'#d58a59');
  rect(c,x-6,232,12,3,'#352d3c');rect(c,x-11,224,21,5,'#ffd660');
  rect(c,x-9,241,18,20,'#202637');rect(c,x-6,241,12,13,'#815945');
  rect(c,x-7,240,14,3,'#ffd660');
}
// 訪客和機台放在玩家與敵人後方。名稱和箭頭在前景共用同一組可見站點。
export function fieldFixtures(c,f,cam,width,t,playerX) {
  if(!f.disaster || f.room!==-1) return [];
  const sites=fieldSites(f).filter(o=>o.x>=cam-60 && o.x<=cam+width+60);
  for(const {x,index} of sites) {
    const col=signalColor(index);
    glow(c,x,BASE-26,44,col+'70');
    if(index===1) drawFieldVisitor(c,f.disaster,x,t,playerX);
    else {
      rect(c,x-14,216,28,48,'#0c1622');rect(c,x-12,218,24,41,'#395468');
      rect(c,x-10,220,20,18,'#102332');rect(c,x-8,222,16,1,col);
      for(let i=0;i<5;i++) rect(c,x-7+i*3,235-Math.sin(t*3+i)*3,2,2,col);
      for(let i=0;i<3;i++) rect(c,x-8,245+i*4,16,2,'#1b2636');
      rect(c,x-16,260,32,4,col);
    }
  }
  return sites;
}
function signalColor(index) {
  return index===2?'#ff6e64':index===1?'#ffd660':'#70ffda';
}
export function fieldMarkers(c,f,cam,width,t,sites) {
  if(!f.disaster || f.room!==-1) return;
  const w=disasterOf(f.world.id);
  if(w.id==='flood') {
    for(let x=Math.max(GATE+8,Math.floor(cam));x<cam+width;x+=6) {
      const y=BASE-22+Math.sin(t*3+x/16)*2;
      rect(c,x,y,6,287-y,'#087cae94');
      rect(c,x,y,6,2,'#8af8ffcf');
      if((x*23)%31<4) rect(c,x,y+7,11,1,'#92e8ffbb');
    }
  }
  for(const {x,index,name} of sites) {
    const col=signalColor(index);
    const bob=Math.sin(t*4)*3;
    const y=(index===1?173:175)+bob;
    rect(c,x-31,y,62,16,'#09131ef2');rect(c,x-31,y,2,16,col);
    textAt(c,name,x,y+8,10,col);
    poly(c,[[x-5,y+20],[x+5,y+20],[x,y+25]],col);
  }
}
function fallbackInfected(c,m,t) {
  const walk=Math.abs(m.vx)>5?Math.sin(t*10)*4:0;
  c.save();c.translate(Math.round(m.x),Math.round(m.y));c.scale(m.dir,1);
  for(const dir of [-1,1]) {
    const leg=dir*(5+walk);
    rect(c,leg-3,-15,6,14,'#1d2c37');rect(c,leg-3,-4,9,4,'#161d29');
  }
  rect(c,-10,-30,19,18,'#191e2c');rect(c,-8,-29,15,15,m.hurt?'#fff':'#794754');
  for(let i=0;i<3;i++) rect(c,-6+i*4,-27,2,10,'#482e3f');
  const y=Math.round(walk*.3);
  rect(c,-8,y-46,23,19,'#1a2430');rect(c,-6,y-43,19,15,'#8eae79');
  rect(c,-6,y-45,12,4,'#333846');rect(c,9,y-41,5,6,'#a15545');
  rect(c,1,y-39,11,4,'#331827');rect(c,3,y-38,3,2,'#ffd4a3');
  rect(c,7,y-32,7,3,'#502733');rect(c,8,y-32,2,2,'#edd39e');
  const dx=m.wind?-6:m.burst?8:0;
  rect(c,-4,-25,19+dx,6,'#4d2a37');rect(c,11+dx,-25,9,5,'#95b783');
  rect(c,17+dx,-26,5,2,'#b5c89a');
  c.restore();
}
export function drawInfected(c,m,t,step=-1) {
  const height=infectedSprite(c,m,step);
  if(!height) fallbackInfected(c,m,t);
  const y=m.y-(height || 46)-6;
  if(m.wind) {glow(c,m.x,m.y-37,29,'#ff452ab3');textAt(c,'！',m.x,y-9,14,'#ffe774');}
  rect(c,m.x-12,y,24,3,'#161926');rect(c,m.x-12,y,24*m.hp/m.max,2,'#ff6653');
}
