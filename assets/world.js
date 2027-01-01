import { worldRoomBackdrop } from './expedition.js';
import { paintInterior } from './interior.js';
import { drawFarmBay } from './farm-scene.js';
import { baseWidth, BAY } from '../src/building.js';
import { cityDoor, cityInterior } from './outbreak.js';
import { rect, line, poly, glow, fade, textAt, seed, surface } from './paint.js';
import { BASE } from '../src/data.js';
import { WIDTH, DISTRICTS } from '../src/regions.js';
import { stripe } from './city.js';

const tones=[
  ['#081d2d','#28766b','#123d44','#268469'],
  ['#352442','#f29872','#57394b','#9a4945'],
  ['#170f38','#7852ab','#3c2a65','#7448a5'],
  ['#071833','#17759c','#0f385e','#2c638f'],
  ['#181831','#ac5159','#3f304a','#884354'],
];
function disc(c,x,y,r,col) {
  for(let i=-r;i<=r;i++) {
    const w=Math.round(Math.sqrt(r*r-i*i));
    rect(c,x-w,y+i,w*2,1,col);
  }
}
function tree(c,x,y,size,r,light) {
  const w=Math.round(size*.14);
  rect(c,x-w/2,y,w,size,'#0b2531');
  for(let j=0;j<6;j++) {
    const dx=35+r()*42,dy=65*r(),dir=j%2?1:-1;
    line(c,x,y+60+dy,x+dx*dir,y+dy,'#0b2531',6);
    for(let k=0;k<12;k++) {
      const a=x+dx*dir+(r()-.5)*95,b=y+dy+r()*32-28;
      rect(c,a,b,28,12,'#103c40');rect(c,a,b,21,3,light);
      if(r()<.56) {
        rect(c,a+8,b+11,1,24+r()*50,'#236457');
        rect(c,a+9,b+24,2,3,'#70d594');
      }
    }
  }
  for(let j=0;j<w;j+=5) rect(c,x-w/2+j,y+88,2,size*.45,'#17424a');
  for(const a of [-1,1]) line(c,x,y+size-46,x+a*52,y+size,'#0b2531',9);
}
function tower(c,x,y,h,kind,lit,r) {
  const roof=y-h, w=kind===1?30:24;
  rect(c,x-w,roof,w*2,h,'#141b34');
  rect(c,x-w+2,roof,w-4,h,'#252443');
  for(let i=roof+8;i<y-6;i+=17) {
    for(let k=-2;k<=2;k++) if(r()<.7) rect(c,x+k*8-1,i,3,7,lit+'aa');
  }
  if(kind===1) {
    for(let i=0;i<h-8;i+=33) {
      const a=roof+i;
      poly(c,[[x-57,a-6],[x-29,a-2],[x,a-18],[x+29,a-2],[x+57,a-6],[x+45,a+5],[x-45,a+5]],'#161c36');
      rect(c,x-43,a+5,86,2,'#f38761');
      rect(c,x-39,a+8,78,2,'#601c36');
    }
  } else if(kind===2) {
    poly(c,[[x-35,roof],[x,roof-62],[x+35,roof]],'#28204a');
    line(c,x,roof-62,x+34,roof,'#975dc2',2);
    rect(c,x-2,roof-71,4,9,lit);
    glow(c,x,roof-69,25,'#9c73ff90');
  } else {
    rect(c,x-21,roof-8,36,8,'#122138');
    rect(c,x-3,roof-28,2,28,'#122138');
    rect(c,x-4,roof-30,4,3,'#ff737e');
    if(kind===3) for(let j=0;j<4;j++) rect(c,x-15+j*10,roof+8,3,h-18,'#428cc5');
  }
}
function interior(c,r,kind,lit) {
  const wall=tones[kind][2];
  for(let i=0;i<8;i++) {
    const x=i*150;
    rect(c,x,26,150,25,'#0c1326');
    rect(c,x+5,52,8,214,'#0b1527');
    rect(c,x+13,52,3,214,wall);
    rect(c,x+21,63,118,110,'#11162a');
    rect(c,x+23,65,114,106,wall);
    for(let k=0;k<4;k++) {
      const y=82+k*22;
      rect(c,x+26,y,108,3,'#0c172b');
      for(let j=0;j<13;j++) {
        if(r()<.22) continue;
        const h=5+r()*12;
        rect(c,x+30+j*8,y-h,6,h,[lit+'72','#102b45','#718182','#412f42'][Math.floor(r()*4)]);
      }
    }
    rect(c,x+24,181,112,82,'#101c2d');
    for(let j=0;j<4;j++) {
      rect(c,x+28+j*27,186,23,75,wall);
      for(let k=0;k<4;k++) rect(c,x+33+j*27,191+k*3,12,1,'#081324');
      rect(c,x+33+j*27,219,3,9,'#879197');
    }
    rect(c,x+42,52,70,3,lit);
    glow(c,x+77,54,88,lit+'50');
    poly(c,[[x+42,56],[x+112,56],[x+145,235],[x,235]],lit+'0f');
  }
}
export function landscape(zone,indoor,worldRoom) {
  const c=surface(WIDTH,360),kind=zone.kind,lit=DISTRICTS[kind].color;
  const [dark,air,mist,accent]=tones[kind],r=seed(zone.left+kind*19);
  fade(c,0,0,WIDTH,265,dark,air);
  for(let i=0;i<235;i++) rect(c,r()*WIDTH,r()*160,r()*2+1,1,'#fffdd498');
  const moon=270+r()*600;
  glow(c,moon,88,115,lit+'65');
  disc(c,moon,88,38,lit);
  for(let i=0;i<34;i++) rect(c,moon-103+r()*165,65+r()*71,5+r()*55,1+r()*3,air+'8d');
  for(let j=0;j<3;j++) {
    for(let x=0;x<WIDTH;x+=2) {
      const a=128+j*37+22*Math.sin((x+j*92)/73)+14*Math.sin(x*.032)+r()*6;
      rect(c,x,a,2,267-a,[mist+'89',mist,'#112336'][j]);
    }
  }
  if(kind===0) {
    for(let i=0;i<8;i++) tree(c,i*168+20,40+r()*25,218,r,accent);
    for(let i=0;i<120;i++) {
      const x=r()*WIDTH,y=145+r()*118;
      rect(c,x,y,2,2,'#bcff9c');glow(c,x,y,8,'#89fc8380');
    }
  } else {
    for(let x=15;x<WIDTH;x+=78+r()*70) tower(c,x,248,50+r()*111,kind,lit,r);
    fade(c,0,115,WIDTH,145,air+'00',air+'ad');
    if(kind===3||kind===4) {
      for(let x=-10;x<WIDTH;x+=200) {
        rect(c,x,88,8,180,'#10192f');
        line(c,x,90,x+194,123,'#10182c',2);
        rect(c,x,118,206,7,'#0a182b');
        rect(c,x+44,122,94,2,lit);
        glow(c,x+92,124,82,lit+'50',.55);
        rect(c,x+18,149,165,78,'#152035');
        for(let k=0;k<6;k++) {
          rect(c,x+23+k*26,156,22,39,mist);
          rect(c,x+23+k*26,156,22,2,accent);
        }
        rect(c,x+18,203,165,6,accent);
      }
    } else {
      for(let x=0;x<WIDTH;x+=80) {
        rect(c,x,197,7,68,'#13192b');
        rect(c,x-2,195,11,4,lit);
        rect(c,x,210,80,4,'#172237');
        rect(c,x,230,80,4,'#172237');
        glow(c,x+3,196,23,lit+'62');
      }
    }
  }
  if(indoor) {
    if(worldRoom && !['market','outbreak'].includes(worldRoom)) worldRoomBackdrop(c,worldRoom,zone.right-zone.left);
    else interior(c,r,kind,lit);
    if(zone.building) cityInterior(c,zone);
  }
  else {
    for(const x of [0,WIDTH-24]) {
      rect(c,x,0,24,264,'#0b1828');rect(c,x+5,0,14,264,mist);
      for(let y=30;y<260;y+=48) rect(c,x+8,y,8,17,lit+'a5');
    }
  }
  fade(c,0,182,WIDTH,82,'#07162800','#071626ee');
  rect(c,0,264,WIDTH,96,'#09101d');
  for(let i=0;i<WIDTH;i+=40) {
    rect(c,i,264,39,15,mist);rect(c,i,264,39,2,lit);
    rect(c,i,268,38,3,accent);rect(c,i,281,39,6,'#1a3046');
    rect(c,i+2,281,2,2,'#a6acac');
  }
  for(let x=0;x<WIDTH;x+=100) {
    rect(c,x,293,15,65,'#142133');line(c,x,293,x+55,348,'#152433',6);
    rect(c,x+20,290,52,2,lit);glow(c,x+46,290,30,lit+'55',.45);
  }
  fade(c,0,286,WIDTH,74,'#02091800','#030914');
  if(indoor && zone.building) rect(c,zone.right-zone.left,0,WIDTH,360,'#091b30');
  return c.canvas;
}

export function extension(c,h,cam,width,scene,lit=true,hatch) {
  const last=Math.min(baseWidth(h)-1,Math.floor((192-cam)/BAY));
  const first=Math.max(1,Math.ceil(-(cam+width)/BAY));
  for(let n=first;n<=last;n++) {
    const x=-BAY*n;
    rect(c,x,0,189,360,'#081221');
    rect(c,x+4,92,182,173,'#211e2a');
    fade(c,x+12,104,166,157,'#674537','#372b2c');
    for(let j=0;j<5;j++) {
      rect(c,x+14+j*34,106,2,157,'#171a26');rect(c,x+17+j*34,106,1,157,'#8c5d3f');
    }
    rect(c,x+8,203,176,7,'#211c24');rect(c,x+8,202,176,2,'#c68b50');
    if(lit) {rect(c,x+48,122,96,3,'#fff3bd');glow(c,x+96,125,85,'#ffbd5659');}
    const labelY=h.interior?.wall?117:152;
    rect(c,x+60,labelY-9,72,17,'#201922');
    textAt(c,'艙房  '+String(n+1).padStart(2,'0'),x+96,labelY,12,'#ffd786');
    stripe(c,x+6,91,182,6);
    rect(c,x,BASE,192,15,'#574435');rect(c,x,BASE,192,2,'#f8c678');
    stripe(c,x,BASE+15,192,6);
  }
  if(h.interior) {
    for(let n=first;n<=last;n++) paintInterior(c,h.interior,23-BAY*n,BASE);
    paintInterior(c,h.interior,23,BASE);
  }
  if(hatch)for(let n=first;n<=last;n++) hatch(0,n,BASE);
  if(scene) for(let n=first;n<=last;n++) drawFarmBay(c,scene,0,n,BASE,h.items);
}
export function companion(c,x,y,t,person=false) {
  const z=y+Math.round(Math.sin(t*4));
  if(person) {
    rect(c,x-9,z-27,18,27,'#091728');rect(c,x-6,z-24,12,15,'#338992');
    rect(c,x-1,z-8,3,9,'#192736');rect(c,x-12,z-44,24,21,'#372337');
    rect(c,x-8,z-39,17,14,'#ffcb9f');rect(c,x-12,z-44,23,10,'#fca543');
    rect(c,x-15,z-36,27,3,'#ffc660');
    for(const dx of [-6,3]) rect(c,x+dx,z-32,3,4,'#432737');
  } else {
    const a='#f29d49';
    poly(c,[[x-10,z-7],[x-20,z-18],[x-17,z-4],[x-9,z]],'#ffeec6');
    rect(c,x-12,z-12,20,12,a);
    for(const dx of [-7,6]) poly(c,[[x+dx,z-14],[x+dx+4,z-25],[x+dx+8,z-14]],a);
    rect(c,x-7,z-17,21,13,a);rect(c,x-5,z-10,18,6,'#fff4d8');
    for(const dx of [-2,8]) rect(c,x+dx,z-13,2,3,'#272442');
    rect(c,x-7,z-4,17,2,'#50dcc2');
  }
}
export function landmark(c,f,h,o,t) {
  if(o.done || o.type==='crew' || o.type==='pet') return;
  const x=o.x,y=BASE;
  if(o.type==='exit' || o.type==='enter') {
    const r=o.type==='enter'?f.rooms[o.to]:null;
    if(f.disaster?.city && r?.building) return cityDoor(c,r,x,y,t);
    const light=r?DISTRICTS[r.kind].color:'#ffe894';
    rect(c,x-31,y-84,62,84,'#0a1120');
    for(let j=0;j<7;j++) rect(c,x-23,y-7-j*6,46,3,light+'54');
    for(const dx of [-28,25]) rect(c,x+dx,y-80,3,80,light);
    rect(c,x-28,y-80,56,3,light);
    glow(c,x,y-52,36,light+'56');
    rect(c,x-39,y-103,78,18,'#0a1220');
    textAt(c,r?r.name:'主街',x,y-94,11,light);
    textAt(c,r?.stair==='下樓'?'▼':r?'▲':'↩',x,y-54+Math.sin(t*4)*2,16,light);
  } else {
    const col=o.type==='vault'?'#d289ff':'#ffd66f';
    rect(c,x-19,y-25,38,25,'#231d29');rect(c,x-17,y-23,34,20,'#8b432c');
    rect(c,x-17,y-17,34,3,col);
    for(const i of [-15,12]) rect(c,x+i,y-24,3,23,col);
    rect(c,x-4,y-17,8,7,'#ffe9aa');glow(c,x,y-14,28,col+'61');
  }
  if(o.type!=='enter' && o.type!=='exit') textAt(c,'◆',x,y-38+Math.sin(t*3)*2,10,'#ffdd77');
}
