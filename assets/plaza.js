import { rect, line, fade, poly, glow, seed, textAt, surface } from './paint.js';
import { townPerson } from './haven.js';
import { hero } from './actors.js';
import { makeLook, outfits } from '../src/fashion.js';
import { portStart, portSpan, portGate, portRight, portDistricts, portGates, portPads, portPeople, portPosition } from '../src/plaza-data.js';

// 遠景分兩層視差，天橋、店鋪與行人按可視街區繪製。只保留相鄰三區。
const portInk='#10172e',portGold='#ffd08a';
const portCache=new Map();
let portSky,portCity;
function portStar(c,x,y,d,ink) {
  for(let i=-d;i<=d;i++) {
    const n=Math.max(0,Math.round((d-Math.abs(i))**2/d*.48));
    rect(c,x-n,y+i,2*n+1,1,ink);
  }
  rect(c,x-d,y,d*2+1,1,ink);
}
function harborSky() {
  const c=surface(1360,360),r=seed(458);
  fade(c,0,0,1360,246,'#091036','#4c548c');
  fade(c,0,144,1360,134,'#414d86','#f79f80');
  for(let i=0;i<430;i++) {
    const x=r()*1360,y=r()*165;
    if(i%13===0) portStar(c,x,y,2,'#ffdcad');
    else rect(c,x,y,1+i%2,1,'#bddcff99');
  }
  for(const x of [416,1096]) {
    glow(c,x,82,93,'#ffc29e75');
    for(let y=-32;y<=32;y+=2) {
      const w=Math.round(Math.sqrt(1024-y*y));
      rect(c,x-w,82+y,2*w,2,y<8?'#fff6ba':'#ffda96');
    }
    for(let i=0;i<22;i++) rect(c,x-67+r()*96,86+r()*22,r()*53,2,'#ffa096aa');
  }
  for(let i=0;i<41;i++) {
    const x=r()*1360,y=90+r()*118;
    for(let j=0;j<19;j++) rect(c,x+r()*85,y+r()*11,r()*63,2,'#ffcaba26');
  }
  portSky=c.canvas;
  const d=surface(1360,360);
  for(let layer=0;layer<2;layer++) for(let x=0;x<1360;x+=17+r()*32) {
    const height=26+Math.floor(r()*100),y=230+layer*38-height,color=layer?'#182744':'#333967';
    rect(d,x,y,33,196,color);rect(d,x+5,y-8,22,9,color);
    if(r()<.35) {
      poly(d,[[x-4,y],[x+16,y-32],[x+38,y]],color);
      rect(d,x+15,y-48,2,26,color);portStar(d,x+16,y-47,3,'#ffe49a');
    }
    for(let j=0;j<height-4;j+=9) for(let a=0;a<4;a++) if(r()<.62)
      rect(d,x+3+a*7,y+j+3,3,4,r()<.5?'#fdba778b':'#8dd8f6a2');
  }
  portCity=d.canvas;
}
function portLamp(c,x,y,ink) {
  glow(c,x,y,24,ink+'71');
  rect(c,x-6,y-9,12,20,portInk);rect(c,x-8,y-6,16,13,portInk);
  rect(c,x-6,y-5,12,11,ink);rect(c,x-4,y-7,8,15,ink);
  rect(c,x-2,y-5,3,11,'#fff2cf');rect(c,x-5,y+8,10,2,portGold);
  rect(c,x-1,y+10,2,6,ink);
}
function portBuilding(c,i,x,y,d) {
  const ink=d.color,shade=d.shade;
  rect(c,x-94,y-132,188,132,portInk);
  rect(c,x-88,y-127,176,116,'#47354b');
  for(let a=-2;a<=2;a++) {
    const u=x+a*34;
    rect(c,u-14,y-120,28,86,portInk);fade(c,u-11,y-115,22,74,'#bf574e','#ffd478');
    rect(c,u-1,y-118,3,90,'#5b3343');rect(c,u-13,y-92,26,4,'#713b47');
  }
  for(const a of [-1,1]) {
    const u=x+a*84;
    rect(c,u-4,y-109,10,110,'#8b4f47');rect(c,u-3,y-104,3,105,'#d98f58');
    rect(c,u-9,y-21,19,21,portInk);rect(c,u-8,y-20,17,4,portGold);
  }
  for(let j=0;j<12;j++) {
    const w=58+j*5;
    rect(c,x-w,y-159+4*j,w*2,5,j%2?shade:portInk);
    for(let k=-w+6;k<w-3;k+=13) rect(c,x+k,y-159+4*j,7,2,ink+'96');
  }
  rect(c,x-115,y-115,230,6,portInk);rect(c,x-112,y-114,224,2,portGold);
  for(let k=-6;k<=6;k++) {
    const u=x+k*16,cloth=k%2?shade:'#ffdfa0';
    rect(c,u-8,y-108,16,16,portInk);rect(c,u-8,y-108,15,11,cloth);
    rect(c,u-6,y-98,11,4,cloth);
  }
  for(const side of [-1,1]) {
    const u=x+side*99;
    rect(c,u,y-112,2,30,portGold);portLamp(c,u,y-78,ink);
  }
  rect(c,x-58,y-149,116,32,portInk);rect(c,x-55,y-146,110,26,ink);rect(c,x-54,y-145,108,24,'#1f203a');
  textAt(c,d.sign,x,y-132,14,'#ffebbc');
  for(const a of [-1,1]) portStar(c,x+45*a,y-133,4,ink);
  for(const a of [-1,1]) {
    const u=x+52*a;
    rect(c,u-24,y-32,48,32,portInk);
    rect(c,u-21,y-28,42,25,'#965546');rect(c,u-18,y-24,36,17,'#512e42');
    rect(c,u-24,y-32,48,4,portGold);
    for(let j=0;j<4;j++) {
      const b=u-21+j*11,h=8+(j+i)%3*4;
      rect(c,b,y-33-h,9,h,portInk);rect(c,b+1,y-32-h,7,h-2,j%2?ink:'#ee8e62');
      rect(c,b+3,y-35-h,4,4,portGold);
    }
    portStar(c,u,y-16,6,ink);
  }
}
function portBlock(i) {
  if(portCache.has(i)) return portCache.get(i);
  if(portCache.size>=3) portCache.delete(portCache.keys().next().value);
  const c=surface(portSpan,360),d=portDistricts[i],ink=d.color,r=seed(208+i*12);
  for(let x=0;x<1024;x+=32) {
    rect(c,x,227,33,4,'#513f58');rect(c,x+3,229,6,35,portInk);
    rect(c,x,227,32,1,portGold);rect(c,x+4,232,1,25,'#aa7263');
  }
  for(let x=24;x<1000;x+=241) {
    rect(c,x,177,4,87,portInk);rect(c,x+2,176,1,83,'#e79d5c');portLamp(c,x+2,175,ink);
  }
  // 每區遠端都能從輪廓辨認地標。
  if(i===1) {
    for(let j=0;j<4;j++) {
      const x=536+j*99,y=96+(j*37)%60;
      rect(c,x,y,46,175,'#301b31');
      for(let k=0;k<9;k++) rect(c,x-4,y+3+k*14,54,4,'#8c4242');
      rect(c,x+9,y+18,28,45,'#cd593f');rect(c,x+14,y+25,18,36,'#ffe398');
    }
  } else if(i===2 || i===0) {
    for(const x of [550,850]) {
      const y=i?81:134;
      rect(c,x,y,21,264-y,'#452b40');
      for(let k=0;k<18;k++) {
        const u=x+r()*214-100,v=y+r()*58;
        line(c,x+10,y+68,u,v,'#603854',7);
      }
      for(let k=0;k<226;k++) {
        const u=x+r()*230-110,v=y+r()*70-22;
        if(Math.abs(u-x)*.4+Math.abs(v-y-12)>66) continue;
        rect(c,u,v,17,13,[i?'#205247':'#682e59',i?'#43885b':'#ae466d',i?'#84bf68':'#f17890'][k%3]);
        rect(c,u+2,v+1,6,3,i?'#d8ec8a':'#ffbe98');
      }
    }
  } else if(i===3) {
    for(const x of [555,830]) {
      rect(c,x,76,6,179,portInk);
      for(const a of [-1,1]) for(let j=1;j<22;j++) {
        const w=Math.round(Math.sin(j*.07)*66),y=85+j*5;
        rect(c,a<0?x-w-3:x+9,y,w,5,a<0?'#4488aa':'#f7cd9a');
        if(j%6===0) rect(c,a<0?x-w-3:x+9,y,w,2,portInk);
      }
      poly(c,[[x-97,200],[x+98,200],[x+69,229],[x-63,229]],'#4e3042');
      rect(c,x-94,200,188,4,portGold);
    }
  } else {
    for(let j=0;j<4;j++) {
      const x=583+j*100,y=110-(j%3)*30;
      rect(c,x,y,55,220,'#312947');
      poly(c,[[x-13,y],[x+26,y-53],[x+68,y]],d.shade);
      portStar(c,x+26,y-50,7,portGold);
      for(let k=0;k<7;k++) rect(c,x+15,y+7+k*19,24,10,ink+'a6');
    }
  }
  for(const pad of portPads.slice(i*4,i*4+4)) {
    const x=pad.x-portStart(i)-pad.w/2,y=264-pad.h;
    for(const u of [x+8,x+pad.w-18]) {
      rect(c,u,y+4,10,pad.h-4,'#27253e');rect(c,u+2,y+6,2,pad.h-6,'#95624d');
    }
    rect(c,x,y,pad.w,13,portInk);rect(c,x,y,pad.w,3,ink);
    for(let j=4;j<pad.w-12;j+=14) rect(c,x+j,y+5,11,4,'#965841');
  }
  portBuilding(c,i,217,264,d);
  for(let j=0;j<2;j++) for(let k=0;k<38;k++) {
    const x=j*512+k*14,y=45+Math.sin(k/37*Math.PI)*36;
    if(k) line(c,x-14,45+Math.sin((k-1)/37*Math.PI)*36,x,y,portInk,2);
    if(k%4===1) {rect(c,x,y,1,10,'#f9d28b');portStar(c,x,y+13,4,k%3?ink:portGold);}
  }
  return c.canvas;
}
function portLabel(c,x,y,label,ink) {
  const w=label.length*11+15;
  rect(c,x-w/2,y-9,w,18,'#070e22ec');rect(c,x-w/2,y+8,w,1,ink);
  textAt(c,label,x,y,11,ink);
}
export function drawPort(c,f,p,t,cam,w) {
  if(!portSky) harborSky();
  for(const [img,speed] of [[portSky,.76],[portCity,.45]]) {
    const left=cam-Math.floor(cam*(1-speed))%1360;
    for(let j=0;j<2;j++) c.drawImage(img,Math.floor(left)+j*1360,0);
  }
  for(const [i,d] of portDistricts.entries()) {
    const x=portStart(i);
    if(x+portSpan<cam || x>cam+w) continue;
    c.drawImage(portBlock(i),x,0);
    const u=portGates[i].x;
    glow(c,u,225,70,d.color+'6d');
    for(const a of [-1,1]) {
      rect(c,u+a*29-4,187,9,77,portInk);rect(c,u+a*29-2,190,3,71,d.color);
      portStar(c,u+a*29,186,6,portGold);
    }
    for(let j=0;j<14;j++) portStar(c,u+Math.cos(j*29+t)*21,259-(t*24+j*13)%74,2,d.color);
    portLabel(c,u,165,'星軌 · '+portDistricts[portGates[i].to].name,d.color);
  }
  rect(c,cam,264,w+2,99,portInk);
  for(let x=Math.floor(cam/38)*38;x<cam+w;x+=38) {
    rect(c,x,264,37,7,'#9f7980');rect(c,x,264,37,2,'#ffdf9c');
    rect(c,x+1,272,35,9,'#554461');rect(c,x+3,273,32,2,'#806076');
    rect(c,x,282,38,3,'#be7958');rect(c,x+6,288,25,32,'#262341');
    rect(c,x+11,292,14,21,'#17182f');rect(c,x,319,38,2,'#75506a');
    if(x%114===0) portStar(c,x+18,302,4,'#ed9862');
  }
  for(const x of [portGate,portRight]) {
    if(x<cam-100 || x>cam+w+100) continue;
    for(let j=0;j<7;j++) {
      const a=60-j*4;
      rect(c,x-a,98+j*6,a*2,166-j*6,portInk);
      rect(c,x-a+3,101+j*6,a*2-6,160-j*6,'#69506b');
    }
    fade(c,x-31,141,62,123,'#1b244d','#b37276');
    for(let k=0;k<6;k++) rect(c,x-30,259-k*7,62-k*5,3,portGold);
    portLabel(c,x,119,x===portGate?'↓ 3F 副本大廳':'觀星塔院',portGold);
  }
  for(const [i,o] of portPeople.entries()) {
    const {x,h,face,walk}=portPosition(o,f.elapsed),y=264-h;
    if(x<cam-65 || x>cam+w+65) continue;
    rect(c,x-18,y-3,36,3,'#040918ac');
    if(!o.ai) townPerson(c,x,y,t,o,o.district,0,p.x<x?-1:1);
    else {
      const suit=outfits[i%outfits.length].id;
      hero(c,{x,y,dir:face,look:makeLook(suit),wear:{},color:i%4,grounded:true,swing:0},t,false,walk,Math.abs(walk));
    }
    const close=Math.abs(x-p.x)<57 && Math.abs(y-p.y)<54;
    portLabel(c,x,y-(close?109:o.ai?73:80),(o.ai?'AI ':'攤主 ')+o.name,o.ai?'#abebff':portGold);
  }
  for(let i=0;i<32;i++) portStar(c,cam+(i*103+t*6)%w,250-(i*51+t*10)%207,1,'#ffce8dad');
}
