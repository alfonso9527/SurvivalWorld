import { rect, line, poly } from './paint.js';

const beastInk='#0d132b',pearl='#fffbea',sunGold='#ffcf62';
export const maneColors=['#ff657c','#ff984e','#ffe866','#84f676','#60edfc','#8a91ff','#ef88ff'];

// 身體朝右，腳底或飛行基線為原點。線稿、毛色、眼睛依序疊放。
function beastPart(c,points,color) {
  c.lineJoin='round';c.strokeStyle=beastInk;c.lineWidth=3;
  poly(c,points,color);c.stroke();poly(c,points,color);
}
function beastEye(c,x,y,color) {
  rect(c,x-1,y-1,5,5,beastInk);rect(c,x,y,3,3,color);
  rect(c,x+2,y+1,1,2,beastInk);rect(c,x,y,2,1,pearl);
}
function plumeWing(c,x,y,angle,fur,tip) {
  c.save();c.translate(x,y);c.rotate(angle);
  beastPart(c,[[3,1],[-4,-10],[-13,-14],[-25,-20],[-21,-11],[-26,-13],[-20,-5],[-23,-5],[-15,1],[-6,4]],fur);
  for(let j=0;j<3;j++) {
    const u=-24+j*j*.6,v=-18+j*7;
    poly(c,[[u,v],[u+5,v+3],[-5,-1+j],[u+3,v+6]],tip);
  }
  poly(c,[[-14,-8],[-6,-6],[2,1],[-7,-2],[-6,0]],pearl);
  c.restore();
}
function spiritBird(c,s,t,power) {
  const fiery=s.shape==='phoenix',col=s.color;
  const beat=Math.sin(t*8)*.48+power*.4;
  const shade=fiery?'#c13551':'#7895ac';
  if(fiery) {
    for(let j=-1;j<=1;j++) {
      const x=-34+5*j,y=-10+j*8+Math.sin(t*6+j)*6;
      poly(c,[[-6,-16],[-23,y-5],[x-6,y-2],[x,y+2],[-20,y+3],[-7,-9]],j===0?sunGold:col);
      poly(c,[[x-3,y-1],[x+6,y-3],[-12,-12],[x+5,y+1]],j===0?pearl:'#ffb23f');
    }
  } else {
    for(const offset of [0,4]) {
      line(c,-4,-10,-20,-5+offset,beastInk,3);line(c,-4,-9,-19,-4+offset,'#f7a66d');
    }
    beastPart(c,[[-6,-14],[-20,-12],[-14,-8],[-6,-8]],'#33405b');
  }
  plumeWing(c,6,-16,beat+.33,shade,fiery?sunGold:'#343851');
  beastPart(c,[[-13,-12],[-7,-18],[3,-18],[9,-23],[10,-16],[6,-9],[-2,-6],[-9,-7]],col);
  poly(c,[[-10,-9],[1,-9],[9,-16],[5,-9],[-2,-6]],fiery?sunGold:'#c8e3ed');
  c.save();c.translate(5,-16);c.rotate(power*.59);
  beastPart(c,[[-2,3],[0,-5],[0,-10],[4,-15],[12,-15],[15,-10],[12,-6],[6,-6],[4,2]],col);
  poly(c,[[2,-1],[4,-9],[12,-9],[9,-6],[6,-6],[4,1]],fiery?sunGold:'#303853');
  if(fiery) {
    poly(c,[[6,-14],[-4,-23],[6,-19],[4,-23],[13,-18],[12,-14]],sunGold);
    line(c,1,-17,7,-15,pearl,2);
  } else rect(c,4,-17,7,3,'#f54b57');
  beastPart(c,[[14,-10],[25,-8],[14,-7]],sunGold);
  beastEye(c,10,-12,fiery?'#53efeb':'#ec6a45');
  c.restore();
  plumeWing(c,0,-14,beat,col,fiery?sunGold:'#253451');
}
function scaledSpirit(c,s,t,power) {
  const dragon=s.shape==='dragon',col=s.color;
  const ridge=dragon?'#ff894a':'#168473',light=dragon?'#fff3bb':'#dcffb1';
  const spine=[];
  for(let j=0;j<=20;j++) {
    const u=j/20;
    const x=(dragon?-32:-23)+(dragon?46:34)*u+power*10*u*u;
    const y=dragon?-13+Math.sin(j*.42-t*5)*6-12*u**4:
      -5-Math.sin(j*.55-t*5)*2-(22-8*power)*u**5;
    spine.push([x,y,Math.min(5,1+j*.59)]);
  }
  if(dragon) {
    plumeWing(c,3,-18,.55*Math.sin(t*6)+power*.45,col,'#ff9444');
    poly(c,[[-31,spine[0][1]],[-43,-24],[-41,-15],[-46,-12],[-35,-9]],ridge);
  }
  for(const outline of [true,false]) spine.forEach(([x,y,r],j)=>{
    if(outline) rect(c,x-r-1,y-r-1,2*r+2,2*r+2,beastInk);
    else {
      rect(c,x-r,y-r,2*r,2*r,col);rect(c,x-r,y+r-3,r+1,3,light);
      if(j%3===0) poly(c,[[x-r,y-r],[x-3,y-r-(dragon?5:0)],[x+2,y-r],[x,y-1]],ridge);
    }
  });
  c.save();c.translate(spine[20][0],spine[20][1]);c.rotate(power*.22);
  if(dragon) {
    for(const a of [-8,0]) {
      line(c,a+5,-6,a,-17,beastInk,4);line(c,a+6,-5,a+1,-16,light,2);
      line(c,a+3,-11,a-4,-14,light,2);
    }
    beastPart(c,[[0,-8],[-14,-11],[-10,-5],[-16,-2],[-7,1],[-9,5],[1,5]],ridge);
  }
  beastPart(c,[[-6,4],[-7,-4],[-2,-8],[6,-7],[9,-2],[14,-1],[13,5],[6,7],[0,6]],col);
  poly(c,[[0,2],[13,1],[13,5],[4,6]],light);
  rect(c,7,3,7,1+Math.round(power*3),beastInk);
  rect(c,11,-1,2,2,ridge);beastEye(c,4,-4,dragon?'#1aa6b7':'#ffc138');
  if(dragon) {
    line(c,10,1,14,7,pearl);line(c,14,7,5,11,pearl);
    poly(c,[[-4,-4],[2,-10],[5,-7],[0,-6]],ridge);
  } else {
    const tip=18+Math.sin(t*16)*2+power*4;
    for(const j of [-1,1]) line(c,13,4,tip,4+j*2,'#ff7094');
  }
  c.restore();
}
function moonHare(c,t,power) {
  c.save();c.translate(0,-Math.round(power*4));
  beastPart(c,[[-14,-12],[-17,-16],[-14,-20],[-9,-19],[-8,-14]],pearl);
  beastPart(c,[[-12,-4],[-12,-12],[-7,-18],[3,-19],[8,-8],[6,-3]],'#b1efdb');
  for(const x of [-7,3]) {
    const lift=x>0?power*9:0;
    beastPart(c,[[x-4,-5-lift],[x,-7-lift],[x+6,-4-lift],[x+6,-2-lift],[x-4,-2-lift]],pearl);
  }
  c.save();c.translate(3,-21);c.rotate(-power*.13);
  for(const x of [-5,4]) {
    c.save();c.translate(x,-5);c.rotate(x*.052+.13*Math.sin(t*5)-power*.48);
    beastPart(c,[[-3,0],[-4,-12],[-2,-17],[2,-16],[3,-12],[2,1]],pearl);
    rect(c,-2,-13,3,11,'#ffabcd');c.restore();
  }
  beastPart(c,[[-11,0],[-9,-7],[-3,-10],[6,-9],[11,-4],[11,5],[6,8],[-6,8],[-11,4]],pearl);
  beastEye(c,5,-3,'#f96890');rect(c,0,2,4,2,'#ffacaa');rect(c,10,1,2,2,beastInk);
  poly(c,[[-6,-5],[-1,-8],[2,-6],[-2,-5],[-2,-2]],sunGold);
  c.restore();
  line(c,-4,-13,7,-13,'#238d8e',3);rect(c,4,-12,4,4,sunGold);
  c.restore();
}
function spiritBeast(c,s,t,power,gait) {
  const horse=s.shape==='horse',tiger=s.shape==='tiger',bull=s.shape==='bull',ram=s.shape==='ram';
  const fur=horse?pearl:s.color,shade=horse?'#ba9cd6':bull?'#3662a0':ram?'#a66348':'#c04d34';
  const high=horse?6:0;
  const sway=3*Math.sin(t*6);
  if(horse) {
    maneColors.forEach((v,j)=>line(c,-10,-21+j,-29,-21+sway+j*2,v,2));
  } else {
    line(c,-10,-13,-22,-20+sway,beastInk,4);
    line(c,-10,-13,-21,-19+sway,fur,2);rect(c,-24,-22+sway,5,5,shade);
  }
  for(const far of [1,0]) {
    for(const side of bull?[0]:[-1,1]) {
      const x=side*8+far*3,y=-13-high;
      const toe=x+side*(power*5+(far?-gait:gait)*5);
      const lift=side>0?power*(horse?13:6):0;
      line(c,x-3,y,toe-3,-7-lift,beastInk,7);
      line(c,x-2,y,toe-2,-7-lift,far?shade:fur,5);
      rect(c,toe-3,-5-lift,8,5,beastInk);rect(c,toe-2,-4-lift,6,2,tiger?pearl:sunGold);
    }
    if(!far) break;
    c.save();c.translate(0,-high);c.rotate(horse?-power*.32:power*.16);
    beastPart(c,[[-13,-7],[-14,-14],[-10,-19],[6,-19],[10,-23],[13,-12],[10,-7],[-4,-6]],fur);
    poly(c,[[-12,-8],[6,-10],[11,-14],[8,-7],[-7,-6]],shade);
    if(tiger) {
      for(const x of [-10,-5,0]) poly(c,[[x,-19],[x+4,-19],[x+2,-12]],beastInk);
      plumeWing(c,1,-17,.22*Math.sin(t*6)+power*.5,'#723a5b',fur);
    }
    if(horse) {
      beastPart(c,[[2,-16],[7,-29],[12,-29],[13,-15]],fur);
      maneColors.forEach((v,j)=>line(c,8,-28+j*2,-4,-32+j*2+sway,v,2));
    }
    c.restore();
  }
  c.save();c.translate(11+(tiger?power*5:0),horse?-31-power*3:-18+power*5);
  c.rotate(power*(horse?-.25:.22));
  if(bull||ram) {
    for(let j=0;j<(ram?4:2);j++) {
      const x=ram?-9+j*5:-8+j*15,sign=x<0?-1:1;
      beastPart(c,[[x-3,-4],[x+sign*5,-11],[x+sign*6,-18+j%2*3],[x+sign,-15],[x-2,-10],[x+2,-5]],ram?'#ffe3a0':'#d4f6ff');
    }
  } else {
    for(const x of [-7,4]) beastPart(c,[[x-2,-4],[x-4,-13],[x+4,-7]],fur);
  }
  beastPart(c,[[-10,1],[-9,-6],[-3,-9],[5,-8],[9,-3],[10,0],[14,2],[13,7],[6,8],[-5,7]],fur);
  poly(c,[[1,3],[11,0],[14,2],[13,6],[6,7]],bull?'#99cce6':pearl);
  rect(c,11,2,3,2,beastInk);
  beastEye(c,4,-3,tiger?'#fe3d4c':'#32d8d7');
  if(tiger) {
    for(const y of [-6,-2,2]) poly(c,[[-9,y],[-2,y+2],[-8,y+3]],beastInk);
    poly(c,[[6,5],[10,5],[8,10]],pearl);
  } else if(ram) {
    poly(c,[[-6,6],[6,8],[3,14],[0,11],[-4,14]],'#fff0c9');
  } else if(bull) {
    poly(c,[[-5,-6],[1,-6],[-3,-1],[0,-1],[-6,5],[-4,0],[-7,0]],pearl);
    rect(c,9,5,4,3,sunGold);
  } else rect(c,-3,-6,3,7,'#edd3fc');
  c.restore();
}
export function spiritBody(c,s,t,power,gait) {
  if(s.shape==='crane'||s.shape==='phoenix') spiritBird(c,s,t,power);
  else if(s.shape==='dragon'||s.shape==='python') scaledSpirit(c,s,t,power);
  else if(s.shape==='rabbit') moonHare(c,t,power);
  else spiritBeast(c,s,t,power,gait);
}
