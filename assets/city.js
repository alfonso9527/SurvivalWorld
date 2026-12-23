import { havenBackdrop, havenTerrace } from './haven.js';
import { BASE, GATE, LENGTH } from '../src/data.js';
import { rect, line, poly, glow, fade, textAt, seed, surface } from './paint.js';

function cable(c,x,y,x2,y2,sag,color,width=1) {
  for(let i=0;i<x2-x;i++) {
    const t=i/(x2-x);
    rect(c,x+i,y+(y2-y)*t+sag*4*t*(1-t),1,width,color);
  }
}

export function skyline(theme) {
  const c=surface(1800,360), r=seed(114);
  const air=['#347c93','#467eaf','#935376'][theme];
  fade(c,0,0,1800,181,'#0d1930',air);
  rect(c,0,181,1800,179,air);
  for(let i=0;i<270;i++) rect(c,r()*1800,40+r()*80,r()*36,1+r()*2,'#89e5f30b');
  for(let n=0;n<3;n++) {
    for(let x=-6;x<1800;) {
      const w=19+Math.floor(r()*46), y=Math.floor(20+78*r())+n*28;
      const color=['#20405b','#19374d','#11293e'][n];
      rect(c,x,y,w,200,color);
      rect(c,x+7,y-5,w/2,5,color);
      if(r()<.5) {
        rect(c,x+12,y-21,1,22,color);
        rect(c,x+12,y-21,1,2,'#ff846d');
        glow(c,x+12,y-21,6,'#ff685d99');
      }
      rect(c,x+1,y,2,136,'#76c7d21a');
      for(let j=y+4;j<185;j+=6) for(let k=x+4;k<x+w-4;k+=5) {
        if(r()<.27) rect(c,k,j,2,3,r()<.2?'#f6ba7366':'#7be8ef40');
      }
      x+=w+Math.floor(r()*8);
    }
    fade(c,0,17+n*32,1800,137,'#72e5ec00',air+'99');
  }
  return c.canvas;
}

export function stripe(c,x,y,w,h,light='#e59d46',dark='#152130') {
  rect(c,x,y,w,h,dark);
  for(let k=0;k<h;k++) for(let j=x;j<x+w-h;j+=h*2) rect(c,j+h-k,y+k,h,1,light);
}
function foliage(c,x,y,len,r,pal=['#0d2630','#104043','#206555','#418466']) {
  let dx=x;
  for(let i=0;i<len;i+=2) {
    dx+=Math.floor(r()*3)-1;
    const a=i>len*.75?1:2;
    rect(c,dx,y+i,1,3,pal[1]);
    if(r()<.8) {
      const z=r()<.5?-a:a;
      rect(c,dx+z,y+i,a,3,pal[0]);
      rect(c,dx+z,y+i,a,2,pal[Math.floor(r()*3)+1]);
    }
  }
}

function stock(c,x,y,w,r) {
  rect(c,x,y,w,56,'#081627');
  const colors=['#a1694b','#50647c','#2d7274','#977843','#9b4c52','#367c8a','#364962'];
  for(let k=0;k<4;k++) {
    const bottom=y+12+k*13;
    for(let j=x+3;j<x+w-6;j+=6) {
      const h=Math.floor(5+r()*5);
      if(r()<.28) continue;
      const col=colors[Math.floor(r()*colors.length)];
      rect(c,j,bottom-h,4,h,col);rect(c,j,bottom-h,4,1,'#dfeab461');
      rect(c,j,bottom-h+3,3,2,'#040f2a66');
      if(r()<.34) rect(c,j+1,bottom-h-2,2,2,col);
    }
    rect(c,x,bottom,w,2,'#354b59');
    rect(c,x+7,bottom,4,2,'#99895d');
    rect(c,x,bottom+2,w,1,'#08101f');
  }
  for(const a of [x,x+w-3]) rect(c,a,y,3,54,'#244858');
}
function neon(c,x,y,theme,sign) {
  const col=['#ff5d72','#4cbdff','#f981cf'][theme];
  rect(c,x-78,y-19,156,39,'#0a1121');
  rect(c,x-76,y-18,152,35,'#405360');
  rect(c,x-75,y-17,150,34,'#142236');
  rect(c,x-73,y-15,146,30,'#241c32');
  c.save();
  c.shadowColor=col;c.shadowBlur=6;
  c.strokeStyle=col;c.lineWidth=1;
  c.strokeRect(x-72.5,y-14.5,145,29);
  for(let k=0;k<2;k++) {
    textAt(c,sign,x+13,y-1,21,k?'#ffddce':col);
    const a=x-61;
    line(c,a,y-8,a+4,y-8,col,2);
    line(c,a+4,y-8,a+9,y+5,col,2);
    line(c,a+6,y-5,a+25,y-5,col,2);
    line(c,a+25,y-5,a+22,y+3,col,2);
    line(c,a+8,y+4,a+22,y+4,col,2);
    rect(c,a+10,y+8,3,3,'#ffcfbc');rect(c,a+20,y+8,3,3,'#ffcfbc');
  }
  c.restore();
  glow(c,x,y,117,col+'59',.48);
  for(const i of [-1,1]) for(let j=0;j<3;j++) rect(c,x+i*(83+j*6)-2,y-2,4,3,col);
}
function storeFront(c,x,theme,r,index,sign) {
  const roof=119;
  const wall='#0c1a2b';
  rect(c,x,roof,366,146,wall);
  rect(c,x,roof-5,366,6,'#1d3544');
  rect(c,x,roof-6,366,2,'#456275');
  for(let i=0;i<9;i++){
    const left=x+i*41;
    rect(c,left,roof+4,40,22,'#273646');
    rect(c,left,roof+6,40,18,'#152637');
    rect(c,left+2,roof+9,2,2,'#64848b');
  }
  for(let j=0;j<3;j++) {
    const a=x+j*122+6;
    fade(c,a,151,113,106,'#183043',theme===2?'#764967':'#236070');
    rect(c,a,175,111,4,'#1a3342');
    rect(c,a+8,163,50,2,'#92eeeb');
    glow(c,a+33,165,45,'#7fffee62',.45);
    for(let k=0;k<2;k++) {
      const p=a+3+k*55;
      if((index+j+k)%4===2) {
        rect(c,p,184,50,68,'#152338');
        for(let t=0;t<3;t++) {
          rect(c,p+2+t*16,188,14,59,'#397186');
          for(let v=0;v<5;v++) rect(c,p+2+t*16,193+v*11,14,2,'#172e47');
          rect(c,p+3+t*16,189,1,55,'#72e9eabb');
        }
        rect(c,p,183,50,3,'#68d0d5');
      } else stock(c,p,191,52,r);
    }
    rect(c,a,154,113,102,'#0a243f55');
    for(const i of [0,54,111]) {
      rect(c,a+i,151,4,106,'#102231');rect(c,a+i,158,1,97,'#406779');
    }
    poly(c,[[a+32,155],[a+76,155],[a+25,247],[a,247],[a,220]],'#80f4fe15');
    poly(c,[[a+80,155],[a+86,155],[a+33,247],[a+27,247]],'#80f4fe13');
    rect(c,a,155,114,6,'#0f1b2eb0');
    rect(c,a,177,110,3,'#142c3e');
    if(r()<.67) {
      const px=a+30;
      line(c,px,177,px+11,189,'#85ccd67a');
      line(c,px+11,189,px-2,211,'#85ccd65a');
      line(c,px+11,189,px+30,194,'#85ccd64a');
    }
  }
  rect(c,x,248,366,16,'#16293a');
  for(let i=0;i<366;i+=22) {
    const col=i%44?(theme===1?'#3b72a0':'#9b3d51'):'#9c896e';
    rect(c,x+i,144,22,10,col);
    rect(c,x+i,154,21,3,col);
    rect(c,x+i,145,22,1,'#feeec055');
    rect(c,x+i,151,22,4,'#0c1e3745');
    rect(c,x+i+1,157,18,2,'#0a152c6e');
  }
  for(const dx of [0,361]) {
    rect(c,x+dx,113,6,151,wall);
    rect(c,x+dx+1,117,2,142,'#335964');
  }
  if(index%2===0) neon(c,x+181,122,theme,sign);
  else {
    rect(c,x+70,111,226,30,'#182634');
    textAt(c,index===1?'生 鮮 冷 藏   /   02':'補 給 倉 庫   /   04',x+183,126,14,'#85bcbd');
  }
  const lamp=x+319;
  rect(c,lamp-23,123,46,16,'#111426');
  textAt(c,'24 H',lamp,131,12,'#6cfbe2');
  glow(c,lamp,131,28,'#37ffe540',.6);
  for(let i=0;i<28;i++) foliage(c,x+(r()<.6?r()*60:300+r()*60),112,6+r()*62,r);
  for(let i=0;i<65;i++) {
    const u=x+r()*365;
    rect(c,u,260-r()*4,3+r()*9,3,'#0a1c2a');
  }
}
export function lift(c,r,lit=true) {
  const n='#091324';
  rect(c,0,0,224,265,n);
  for(let x=3;x<210;x+=27) {
    rect(c,x,0,18,94,'#122334');
    rect(c,x+1,0,2,94,'#30404a');
    rect(c,x-3,60,24,7,'#233245');
  }
  for(let i=0;i<9;i++) cable(c,-4,40+i*5,229,38+r()*42,8+r()*51,'#050e19',2);
  rect(c,9,94,206,165,'#283343');
  rect(c,12,98,199,164,'#091422');
  fade(c,20,130,181,134,'#685044','#242738');
  for(let x=21;x<195;x+=36) {
    rect(c,x,140,35,106,'#141c2844');
    rect(c,x,140,1,106,'#bea07e40');
    rect(c,x+2,144,31,2,'#10152765');
    rect(c,x+2,148,31,1,'#f9b66042');
    rect(c,x+2,233,31,1,'#10152765');
    for(const y of [152,225]) rect(c,x+4,y,2,2,'#0f1925');
  }
  rect(c,20,212,181,8,'#101929');
  rect(c,20,212,181,2,'#bb8d63');
  rect(c,20,215,181,1,'#71594d');
  rect(c,20,246,181,17,'#131d2e');
  for(let x=21;x<198;x+=18) rect(c,x,251,16,5,'#343139');
  for(const x of [10,196]) {
    rect(c,x,93,14,172,'#0b1421');
    rect(c,x+1,96,10,166,'#39414b');
    rect(c,x+3,99,2,162,'#826957');
    for(const y of [109,137,222,253]) {
      rect(c,x,y,12,6,'#121e2a');
      rect(c,x+2,y+1,7,2,'#806959');
    }
    rect(c,x+4,154,3,52,'#ffbf63');
    glow(c,x+5,179,18,'#ff993577',2.3);
  }
  rect(c,15,98,184,36,'#131d2a');
  for(let j=0;j<2;j++){
    const a=j?152:23;
    rect(c,a,104,42,21,'#2d3841');
    for(let i=0;i<5;i++) rect(c,a+4,107+i*3,34,2,'#101724');
    if(lit) rect(c,a+7,132,32,3,'#ffce6e');
  }
  rect(c,67,99,83,28,'#675144');rect(c,69,100,79,25,'#101522');
  for(let i=0;i<3;i++) {
    line(c,85,113-i*3,89,109-i*3,'#ffbd53');line(c,89,109-i*3,93,113-i*3,'#ffbd53');
  }
  stripe(c,19,87,188,6,'#b68042');
  if(lit) {
  rect(c,56,132,106,4,'#fff1b4');
  poly(c,[[57,137],[161,137],[201,264],[21,264]],'#ffb85912');
  glow(c,107,135,105,'#ffae424d',.9);
  glow(c,107,135,89,'#ffad43a1',.28);
  }
  rect(c,33,165,29,36,'#172132');
  rect(c,34,166,27,34,'#5f574b');
  rect(c,36,168,23,29,'#182333');
  for(let i=0;i<3;i++) for(let j=0;j<3;j++) rect(c,39+i*7,182+j*5,3,3,i===j?'#ffd372':'#647278');
  textAt(c,'HOME',48,174,6,'#ffce81');
  for(let i=0;i<10;i++) foliage(c,157+r()*67,75+r()*9,12+r()*44,r);
  rect(c,204,83,19,23,n);
  stripe(c,205,90,18,5);
  rect(c,205,102,17,8,'#384653');
}

function street(c,r) {
  rect(c,0,264,LENGTH+40,96,'#07111f');
  const w=LENGTH+30;
  fade(c,0,264,w,20,'#375061','#122334');
  rect(c,0,264,GATE,15,'#574435');
  for(let x=0;x<w;x+=36) {
    rect(c,x,264,35,2,x<GATE?'#f3c680':'#85b3bb');
    rect(c,x+2,267,33,3,'#adc5c717');
    line(c,x,264,x-9,282,'#0d1526');
    rect(c,x,284,35,9,'#1b2c3d');
    rect(c,x,284,35,1,'#456272');
    rect(c,x+3,287,2,2,'#071526');
  }
  stripe(c,12,279,GATE-6,6);
  for(let x=225;x<w;x+=48) rect(c,x,278,32,2,'#d8ad63aa');
  for(let x=232;x<w;x+=366) {
    for(let i=0;i<85;i++) {
      const a=(r()-.5)*306;
      rect(c,x+170+a,265+r()*12,1+r()*16,1,Math.abs(a)<75?'#ff668459':'#44fadd45');
    }
  }
  for(let i=0;i<5;i++){
    const y=298+i*10;
    rect(c,0,y,w,7,'#101d2c');
    rect(c,0,y,w,1,'#203145');
    for(let x=10;x<w;x+=89) rect(c,x,y-1,6,10,'#050e19');
  }
  for(let x=0;x<w;x+=165) {
    cable(c,x,294,x+165,291,21+r()*26,'#050e18',3);
    rect(c,x+8,296,9,41,'#0b1422');
    if(r()<.6) {
      rect(c,x+53,289,19,2,'#66ecdc');
      glow(c,x+62,290,31,'#49e0e455',.55);
    }
  }
  for(let i=0;i<750;i++) {
    const x=r()*w;
    const y=311+Math.sin(x*.025)*18+r()*32;
    line(c,x,y,x+r()*14-7,y-8-r()*17,'#071421',2);
    rect(c,x,y,r()*26,42,'#060f1d');
  }
  fade(c,0,285,w,75,'#02091800','#030914');
}
export function district(theme,profile,region,lit=true) {
  const c=surface(LENGTH+(profile.id==='haven'?660:60),360),r=seed(131+theme+17*(region-1));
  if(profile.id!=='haven') for(let i=0;i<4;i++){
    const x=218+i*366;
    rect(c,x+49,96,45,18,'#192c40');
    for(let a=0;a<6;a++) rect(c,x+52,99+a*2,34,1,'#0f1e30');
    rect(c,x+295,72,4,44,'#112134');
    rect(c,x+280,78,32,3,'#142132');
    for(let j=0;j<3;j++) cable(c,x-69,39+j*3,x+296,76,19+j*9,'#071629',j===0?2:1);
    rect(c,x+94,38,3,77,'#152435');
    rect(c,x+87,43,17,2,'#152435');
    rect(c,x+94,36,3,2,'#ff674e');
    glow(c,x+95,37,8,'#ff485478');
    cable(c,x+296,80,x+460,39,28,'#091521',2);
    storeFront(c,x,theme,r,i,i===0?profile.name:profile.regions[region-1]);
  }
  street(c,r);
  if(profile.id==='haven') havenBackdrop(c);
  lift(c,r,lit);
  if(profile.id==='haven') havenTerrace(c,LENGTH);
  else rect(c,LENGTH,91,36,172,'#081421');
  return c.canvas;
}
