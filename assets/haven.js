import { havenShops } from '../src/haven-data.js';
import { rect, glow, textAt, line, fade, seed, poly } from './paint.js';

// 店徽由左至右為熱湯、購物籃、醫療十字、鐵鎚、天平和電梯。
const havenEmblems=[
  ['..#.#..','.#.#...','..#.#..','.......','#######','.#####.','..###..'],
  ['..#.#..','.#...#.','#######','.#.#.#.','.#.#.#.','.#####.','.#...#.'],
  ['..###..','..###..','#######','#######','#######','..###..','..###..'],
  ['.#####.','..#####','..###..','..##...','.##....','##.....','#......'],
  ['...#...','#######','.#.#.#.','#.###.#','#######','...#...','.#####.'],
  ['#######','#..#..#','#.###.#','#.....#','#.###.#','#..#..#','#######']
];
function townSign(c,i,color) {
  rect(c,-80,99,160,34,'#121627');rect(c,-77,101,154,30,color);rect(c,-75,103,150,26,'#1b2435');
  rect(c,-70,107,21,18,'#303649');
  havenEmblems[i].forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='#') rect(c,-67+x*2,109+y*2,2,2,color);}));
  glow(c,0,115,90,color+'35',.5);
  textAt(c,havenShops[i].name,4,117,16,'#060f1c');
  textAt(c,havenShops[i].name,4,116,16,'#fff4d9');
  textAt(c,'0'+(i+1),60,116,10,color);
}
// 店面與室內物件只在換樓時繪製一次。
export function havenBackdrop(c) {
  const r=seed(711);
  fade(c,219,74,1391,190,'#0c1e3300','#283454');
  for(let i=0;i<havenShops.length;i++) {
    const {x,color,coat}=havenShops[i];
    c.save();c.translate(x,0);
    rect(c,-111,116,222,148,'#0c192a');
    rect(c,-107,122,214,138,'#3e3441');
    fade(c,-100,136,200,114,'#9b684e','#2f3046');
    for(let k=-98;k<100;k+=12) rect(c,k,145,1,103,'#33273655');
    for(const a of [-93,45]){
      rect(c,a-4,156,57,79,'#252438');
      for(let b=0;b<3;b++) {
        const y=178+b*20;
        rect(c,a-1,y,52,4,'#9c6951');rect(c,a-1,y,52,1,'#f9c580');
        for(let j=0;j<5;j++) {
          const h=7+Math.floor(r()*8),u=a+j*10;
          const tint=i===2?'#c9e6ed':['#e7af64',color,'#da7970','#65a7a3','#ae895d'][Math.floor(r()*5)];
          rect(c,u,y-h,8,h,tint);rect(c,u+1,y-h+2,6,3,'#fff0c7a8');
          if(i===2 || i===0) rect(c,u+2,y-h-2,4,2,'#dee4da');
        }
      }
      rect(c,a-2,157,53,64,'#0c284446');
    }
    rect(c,-37,150,74,83,'#151b31');
    fade(c,-34,155,68,76,'#f0b86d','#774259');
    for(let j=-33;j<=32;j+=33) rect(c,j,153,3,80,'#412f40');
    rect(c,-36,180,72,3,'#412f40');
    glow(c,0,173,69,'#ffdb8057');
    for(const a of [-109,99]) {
      rect(c,a,122,10,139,'#171d2a');rect(c,a+2,123,3,134,'#826048');
      rect(c,a-2,208,14,48,'#422f3b');rect(c,a-2,208,14,3,'#bd8763');
    }
    rect(c,-109,129,218,24,'#102032');
    for(let j=0;j<18;j++) {
      const a=-108+j*12,tint=j%2?coat:color;
      rect(c,a,132,12,13,tint);rect(c,a,132,12,3,'#ffffff52');
      rect(c,a,144,12,6,tint);rect(c,a+2,150,8,2,tint);
      rect(c,a,144,12,7,'#160a2040');
    }
    townSign(c,i,color);
    for(const a of [-83,83]){
      rect(c,a,77,1,79,'#201829');
      rect(c,a-5,153,11,5,'#442937');
      rect(c,a-5,158,11,14,'#f49d4e');rect(c,a-3,159,7,11,'#ffe7a2');
      rect(c,a-4,172,9,3,'#492d3c');glow(c,a,163,28,'#ffb35188');
    }
    rect(c,-100,229,200,31,'#2c2534');
    for(let a=-97;a<98;a+=11) rect(c,a,230,9,29,'#6b4841');
    rect(c,-101,230,202,2,color);rect(c,-106,255,212,5,'#171b2b');
    if(i===0) {
      for(let j=0;j<3;j++){rect(c,-90+j*13,219,11,8,'#e99e4b');rect(c,-88+j*13,216,7,4,'#ffc974');}
    } else if(i===2) {
      rect(c,-84,211,23,17,'#f5f2dd');rect(c,-75,213,5,13,'#e45068');rect(c,-79,217,13,5,'#e45068');
    } else if(i===3) {
      rect(c,-91,211,32,6,'#819caf');rect(c,-81,217,14,11,'#526778');rect(c,-85,225,22,4,'#819caf');
    } else if(i===4) {
      for(let j=0;j<13;j++) rect(c,-90+r()*28,214+r()*10,7,7,j%2?'#ef7156':'#9cc551');
    } else {
      rect(c,-85,206,22,18,'#26344d');rect(c,-82,208,16,11,'#8dd5ce');rect(c,-76,224,5,5,'#304156');
    }
    c.restore();
  }
  for(let x=225;x<1605;x+=18) {
    const y=67+Math.sin((x-222)*Math.PI/226)**2*21;
    const z=67+Math.sin((x-204)*Math.PI/226)**2*21;
    line(c,x,y,x+18,z,'#241c31',2);
    rect(c,x-1,y+2,4,5,'#ffdc91');glow(c,x,y+4,11,'#ffb44e88');
  }
  rect(c,219,260,1392,4,'#202537');
  for(let x=221;x<1610;x+=24) rect(c,x,264,22,4,'#b18262');
}
// 以兩畫素為單位。店員會轉頭、眨眼和招手，居民在櫥窗前交談或散步。
function townPerson(c,x,y,t,shop,i,role,face,walk=0) {
  const main=role===0,ink='#1a1829',skin=['#ffdab1','#f6ba87','#ffe1b8','#d28d69'][(i+role)%4];
  const {coat,hair,color}=shop;
  const size=main?2:role===1?1.45:1.65;
  c.save();c.translate(Math.round(x),y);c.scale(face*size,size);
  const box=(...a)=>rect(c,...a);
  for(const a of [-1,1]){
    const foot=a*3+Math.round(walk*2*a),up=walk*a>.4?1:0;
    box(foot-2,-6-up,4,6,ink);box(foot-1,-6-up,2,4,'#435074');box(foot-1,-2-up,4,1,'#a57855');
  }
  c.translate(0,Math.round(Math.abs(walk)+Math.sin(t*3)*.55)*-1);
  box(-6,-14,12,11,ink);box(-5,-13,10,9,coat);box(-5,-13,10,2,color);
  box(0,-11,1,7,ink);box(2,-10,2,1,'#ffe293');
  if(main && i<2) {box(-3,-12,6,8,'#ffe4b9');box(-2,-8,4,2,'#b58163');}
  for(const a of [-1,1]) {
    const wave=main && a===1 && (t%5)<1.8;
    const h=wave?Math.round(Math.sin(t*10))-16:-9+Math.round(walk*a*2);
    box(a>0?5:-8,-13,4,6,ink);box(a>0?5:-7,-12,3,4,coat);
    box(a>0?7:-9,h,4,4,ink);box(a>0?8:-8,h+1,2,2,skin);
  }
  if((i+role)%3===1) {box(-11,-23,6,12,ink);box(-10,-22,3,10,hair);box(-11,-22,5,2,color);}
  box(-7,-26,14,14,ink);box(-9,-23,18,9,ink);box(-5,-27,10,2,ink);
  box(-7,-24,14,10,hair);box(-8,-22,16,6,hair);
  box(-5,-20,12,6,skin);box(-4,-14,9,1,skin);
  box(-6,-23,13,3,hair);box(-4,-21,3,3,hair);box(0,-21,2,2,hair);
  box(-5,-24,9,1,'#ffffff42');box(-7,-22,3,1,'#ffffff42');
  for(const a of [-2,5]) {
    if(t%3.7<.16) box(a-1,-16,3,1,ink);
    else {box(a-1,-18,2,3,ink);box(a,-18,1,1,'#ffffff');}
    box(a-2,-15,2,1,'#e88878');
  }
  box(1,-15,2,1,'#b2645c');
  if(main && i===0) {
    box(-7,-30,14,6,ink);box(-9,-33,18,7,ink);box(-5,-35,10,3,ink);
    box(-8,-32,16,5,'#fff8da');box(-4,-34,8,4,'#fff8da');box(-6,-28,12,3,'#d3dcea');
  } else if(main && i===2) {
    box(-6,-29,12,6,'#fffce7');box(-1,-29,2,5,'#e74d64');box(-3,-27,6,1,'#e74d64');
  } else if(main && i===3) {
    box(-8,-26,16,4,ink);for(const a of [-6,2]) {box(a,-26,5,4,'#d78643');box(a+1,-25,3,2,'#8cd7db');}
    box(-3,-14,8,2,hair);box(-2,-15,6,1,hair);
  } else if(main || role===2) {
    box(-7,-27,13,4,coat);box(-4,-28,8,1,coat);box(-7,-24,15,2,color);box(3,-26,2,2,'#ffefd0');
  }
  c.restore();
}
export function havenCrowd(c,cam,width,t,px) {
  havenShops.forEach((shop,i)=>{
    const x=shop.x,phase=t+i*1.37;
    if(x<cam-125 || x>cam+width+125) return;
    townPerson(c,x-23,235,phase+1,havenShops[(i+4)%6],i,1,1);
    townPerson(c,x+32,243,phase,shop,i,0,px<x+32?-1:1);
    rect(c,x-103,228,206,5,'#332837');rect(c,x-102,228,204,2,'#e5b27b');
    rect(c,x+3,234,58,20,'#212438');rect(c,x+5,235,54,1,shop.color);
    textAt(c,shop.host,x+32,245,11,'#fff3d6');
    const cycle=phase*.7,a=x-61+Math.sin(cycle)*23;
    rect(c,a-12,258,25,3,'#0a101db0');
    townPerson(c,a,259,phase+2,havenShops[(i+2)%6],i,2,Math.cos(cycle)>0?1:-1,Math.sin(phase*7)*Math.min(1,Math.abs(Math.cos(cycle))*2));
    const top=163+Math.round(Math.sin(phase*3)*2);
    rect(c,x+23,top-6,19,12,'#12182a');rect(c,x+24,top-5,17,10,shop.color);
    poly(c,[[x+28,top+4],[x+32,top+9],[x+36,top+4]],shop.color);
    for(let j=0;j<3;j++) rect(c,x+27+j*5,top-1,2,2,'#171429');
  });
}

// 公會右側留出眺望台，讓橫向手機的操作鍵落在街景上，不遮住櫃檯。
export function havenTerrace(c,x) {
  const edge=c.canvas.width;
  fade(c,x,164,edge-x,100,'#12244100','#112037');
  rect(c,x,260,edge-x,22,'#30394a');
  for(let a=x;a<edge;a+=42){
    rect(c,a,219,4,41,'#142639');rect(c,a,219,1,41,'#769194');
    rect(c,a,264,40,3,'#ba9067');
    for(let j=1;j<4;j++) rect(c,a+j*10,224,2,37,'#213445');
  }
  rect(c,x,219,edge-x,4,'#0c182b');rect(c,x,219,edge-x,1,'#ffcf9b');
  for(let a=x+36;a<edge;a+=156) {
    rect(c,a,142,5,118,'#0b192a');rect(c,a+1,143,1,117,'#93694a');
    rect(c,a-5,249,15,15,'#151b31');rect(c,a-3,237,11,13,'#312634');
    rect(c,a-10,142,24,6,'#1c2130');rect(c,a-7,144,18,21,'#1a1f32');
    rect(c,a-5,147,14,15,'#f9be69');rect(c,a-3,148,10,11,'#ffedbe');
    rect(c,a-4,139,12,4,'#94724a');glow(c,a+2,154,43,'#ffaf446e');
    rect(c,a+29,232,76,19,'#733e38');rect(c,a+29,237,76,2,'#ab6850');rect(c,a+29,243,76,2,'#ab6850');
    rect(c,a+25,250,84,4,'#c38455');
    for(const leg of [32,95]) rect(c,a+leg,254,6,10,'#0e1a28');
  }
  rect(c,x+80,105,156,32,'#183142');rect(c,x+82,107,152,1,'#79c9be');
  textAt(c,'◀　星燈商街',x+158,121,15,'#a1f6df');
}
