import { furnishings } from '../src/furnishings.js';
import { drawFurnishing } from './furnishings.js';
import { drawGearDrop, drawSnack, drawSupplyCase } from './supplies.js';
import { snacks, supplyCases } from '../src/supplies.js';
import { isGearDrop } from '../src/gear-loot.js';
import { housewares } from '../src/living-data.js';
import { drawHouseware } from './living.js';
import { rect, line, poly, glow, textAt } from './paint.js';
import { stripe } from './city.js';
import { BASE, GATE, GOODS } from '../src/data.js';

export function gate(c,f,h,t,lit=true) {
  if(lit) textAt(c,String(f.n).padStart(2,'0')+' F',117,112,17,'#ffcd74');
  if(lit) glow(c,115,112,29,'#ffb63c4a',.6);
  const x=GATE-5, y=109, height=Math.round((BASE-y)*(1-f.aperture));
  const light=!lit?'#1a2530':h.door===0?'#ff473d':f.open?'#6bffcc':'#ffb33b';
  c.save(); c.beginPath();c.rect(x,y,15,height);c.clip();
  rect(c,x,y,15,height,'#0d1522');
  for(let j=0;j<height;j+=11) {
    rect(c,x+2,y+j,11,10,'#4b5661');
    rect(c,x+3,y+j,10,2,'#7e8782');
    rect(c,x+2,y+j+3,4,6,'#344053');
    rect(c,x+10,y+j+1,2,7,'#263343');
  }
  stripe(c,x+1,y+height-8,14,5);
  rect(c,x+2,y+height-3,11,2,light);
  c.restore();
  rect(c,x-3,y-5,20,3,light);
  if(lit) glow(c,GATE,y-3,21,light+'aa');
  rect(c,187,191,16,24,'#0c1727');
  rect(c,189,193,12,20,'#58616a');
  rect(c,190,194,10,12,'#15202b');
  const flash=lit && Math.sin(t*5)>.15?'#fff8c9':light;
  for(let i=0;i<4;i++) {
    rect(c,193+i,197+i,2,1,flash);
    rect(c,193+i,203-i,2,1,flash);
  }
  rect(c,191,208,8,3,light);
  if(lit) glow(c,194,205,17,light+'62');
  if(h.door<100) {
    rect(c,174,89,45,5,'#210e1b');rect(c,175,90,43*h.door/100,3,'#ff6439');
  }
  if(lit && f.open) glow(c,208,263,40,'#65fcc551',.24);
}
export function platform(c,o) {
  const x=o.x-o.w/2, y=BASE-o.h;
  for(const z of [x+7,x+o.w-24]) {
    line(c,z,y+8,z+10,y+17,'#091623',3);
    line(c,z+21,y+8,z+11,y+17,'#091623',3);
  }
  rect(c,x,y,o.w,9,'#08131d');
  rect(c,x,y,o.w,2,'#ada376');
  rect(c,x+1,y+2,o.w-2,3,'#655344');
  for(let i=x+3;i<x+o.w-10;i+=12) rect(c,i,y+6,6,2,'#999584');
  rect(c,x,y,6,3,'#ffcf62');rect(c,x+o.w-6,y,6,3,'#ffcf62');
}
export function wall(c,b) {
  const x=b.x-16,y=BASE-b.h;
  rect(c,x,y,32,b.h,'#101625');
  for(let j=0;j<10;j++){
    const a=y+j*15;
    rect(c,x+1,a+1,30,14,'#4c5060');
    rect(c,x+2,a+1,28,2,'#838286');
    rect(c,x+2,a+4,28,7,'#313841');
    rect(c,x+4,a+6,21,3,'#222a3b');
  }
  for(const a of [y+8,y+85,y+127]) stripe(c,x,a,32,7,'#ffc35b');
  const col='#ff7554';
  for(const i of [-1,1]) line(c,x+15+i*7,y+46,x+15-i*7,y+60,col,3);
  glow(c,x+16,y+54,28,'#ff502d64');
  for(let j=0;j<b.max-b.hp;j++){
    const a=y+95+j*11;
    line(c,x+2,a,x+18,a-8,'#091320',2);
    line(c,x+18,a-8,x+27,a+1,'#091320',2);
  }
  rect(c,x-1,y-6,34,5,'#140e19');rect(c,x,y-5,32*b.hp/b.max,3,'#f97b51');
}
export function prop(c,type,cx,y,lit=false,t=0) {
  if(Object.hasOwn(furnishings,type)) return drawFurnishing(c,type,cx,y,t);
  if(Object.hasOwn(supplyCases,type)) return drawSupplyCase(c,type,cx,y);
  if(Object.hasOwn(housewares,type)) return drawHouseware(c,type,cx,y,lit,t);
  const {w,h}=GOODS[type];
  const x=cx-w/2;
  y-=h;
  rect(c,x-1,y-1,w+2,h+1,'#07101c');
  if(type==='bench') {
    for(const dx of [3,34]) rect(c,x+dx,y+14,7,22,'#855136');
    rect(c,x+1,y+12,w-2,8,'#bb693a');rect(c,x,y+12,w,2,'#ffcf72');
    rect(c,x+4,y+3,17,9,'#dc5846');rect(c,x+8,y,9,3,'#ffc377');
    rect(c,x+27,y+6,10,5,'#7bcfcb');rect(c,x+31,y+1,3,6,'#bdffdf');
  } else if(type==='generator') {
    for(let i=0;i<4;i++) rect(c,x+2+i*5,y+2,3,39,'#637491');
    rect(c,x+19,y+4,23,33,'#c9792e');rect(c,x+21,y+7,19,24,'#1e2434');
    poly(c,[[x+30,y+9],[x+24,y+21],[x+30,y+20],[x+27,y+29],[x+37,y+16],[x+31,y+17],[x+35,y+9]],'#ffdc6d');
    stripe(c,x+2,y+36,40,5);
  } else if(type==='beacon') {
    rect(c,x+2,y+2,w-4,h-3,'#29425e');rect(c,x+5,y+5,w-10,34,'#0a1932');
    for(let i=0;i<3;i++) rect(c,x+7,y+43+i*4,18,2,'#5bc8dc');
    poly(c,[[x+16,y+6],[x+24,y+22],[x+16,y+35],[x+8,y+22]],'#64f7ec');
    glow(c,x+16,y+22,27,'#4be5ff84');
  } else if(type==='box') {
    rect(c,x,y,w,h-2,'#6b3e31');
    for(let i=1;i<32;i+=6) rect(c,x+i,y+2,5,30,'#96603b');
    for(const j of [0,27]) {
      rect(c,x,y+j,w,5,'#ba7540');rect(c,x,y+j,w,1,'#ffd282');
    }
    line(c,x+4,y+27,x+28,y+4,'#5a392f',5);
    line(c,x+4,y+26,x+28,y+3,'#da8a4b',4);
    for(const j of [1,29]) {
      rect(c,x+j,y+2,5,29,'#cb8145');
      rect(c,x+j+1,y+2,1,26,'#edb469');
      for(const b of [3,27]) rect(c,x+j+1,y+b,2,2,'#543b39');
    }
  } else if(type==='fridge') {
    rect(c,x,y,w,h-3,'#334964');rect(c,x+2,y+1,30,58,'#84b7c4');
    rect(c,x+3,y+2,25,55,'#b0d6cd');rect(c,x+5,y+2,2,52,'#deede0');
    rect(c,x+1,y+21,33,3,'#1b3248');rect(c,x+2,y,30,2,'#e1ffff');
    for(const t of [12,27]) {
      rect(c,x+23,y+t,3,9,'#273d54');rect(c,x+23,y+t,1,6,'#ffffff');
    }
    rect(c,x+10,y+6,7,9,'#f1d59a');rect(c,x+11,y+5,3,3,'#fd653b');
    rect(c,x+9,y+35,5,4,'#519aa6');rect(c,x+12,y+37,3,4,'#518092');
    for(let j=3;j<30;j+=4) rect(c,x+j,y+59,2,3,'#101a25');
  } else {
    rect(c,x+2,y+2,w-4,h-6,'#2c3042');
    const colors=['#ffa352','#65c395','#ed6350','#fae598','#609cbd'];
    for(let j=0;j<3;j++) {
      for(let i=0;i<7;i++) {
        const a=x+5+i*7,b=y+j*14+3;
        if((i+j)%5===0) continue;
        rect(c,a,b,5,9,colors[(i*3+j)%5]);rect(c,a,b+3,4,2,'#fff0c4');
      }
    }
    for(let i=0;i<4;i++) {
      rect(c,x,y+14*i,w,3,'#536173');rect(c,x,y+14*i,w,1,'#a9bec3');
    }
    for(const i of [x,x+w-3]) rect(c,i,y,3,h,'#88a4a6');
  }
}
export function prize(c,type,x,y,t) {
  if(isGearDrop(type)) return drawGearDrop(c,type,x,y,t);
  const a=({food:'#ffb04a',water:'#75deff',wood:'#e7ab5e',herb:'#8def6d',gem:'#d495ff'})[type]||'#58fff1';
  glow(c,x,y,19,a+'64');
  if(Object.hasOwn(snacks,type)) drawSnack(c,type,x,y);
  else if(type==='wood') {
    for(const d of [-4,2]) {
      rect(c,x-8,y+d,16,6,'#81412b');rect(c,x-7,y+d,13,2,'#e8a655');rect(c,x+4,y+d,4,5,'#ffdf9a');
    }
    rect(c,x-3,y-5,3,14,'#ecc497');
  } else if(type==='herb') {
    for(const i of [-1,1]) {
      line(c,x,y+4,x+i*6,y-5,'#449d57',3);rect(c,x+i*6-2,y-6,6,4,a);
    }
    rect(c,x-1,y-7,3,14,'#b4ed66');rect(c,x-3,y+3,7,2,'#ffc65c');
  } else if(type==='gem') {
    poly(c,[[x,y-10],[x+7,y-2],[x,y+9],[x-7,y-2]],a);
    line(c,x-5,y-2,x,y-8,'#f8dcff',2);rect(c,x-3,y,6,3,'#aa66ed');
  } else if(type==='water') {
    rect(c,x-3,y-10,6,3,'#3383cb');rect(c,x-2,y-7,4,3,'#d6fcff');
    rect(c,x-5,y-5,10,14,'#14344d');rect(c,x-4,y-5,8,13,'#b1efff');
    rect(c,x-4,y-3,8,10,'#288dde');rect(c,x-4,y-1,8,4,'#7cdefb');
    rect(c,x-2,y-4,2,9,'#e1ffff');rect(c,x,y+6,3,1,'#72ccff');
  } else if(type==='food') {
    rect(c,x-6,y-7,12,14,'#381f26');rect(c,x-5,y-6,10,12,'#f15c3b');
    rect(c,x-5,y-3,10,6,'#ffca5e');rect(c,x-3,y-2,6,4,'#fffcbd');
    for(const j of [-6,5]) rect(c,x-5,y+j,10,2,'#fff2bb');
  } else {
    for(let i=0;i<8;i++) rect(c,x-1+6*Math.cos(i*.785),y-1+6*Math.sin(i*.785),3,3,'#89fff1');
    rect(c,x-5,y-5,11,11,'#58d7dd');rect(c,x-2,y-2,5,5,'#123648');
  }
  const z=Math.round((t*9+x)%14);
  rect(c,x+7,y-1-z,1,3,a);rect(c,x+6,y-z,3,1,a);
}
