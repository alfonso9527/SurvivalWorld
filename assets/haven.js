import { havenShops } from '../src/haven-data.js';
import { rect, glow, textAt, line, fade, poly } from './paint.js';
import { havenFront, havenCar } from './haven-fronts.js';

// 店徽由左至右為熱湯、購物籃、醫療十字、鐵鎚、天平和電梯。
const havenEmblems=[
  ['..#.#..','.#.#...','..#.#..','.......','#######','.#####.','..###..'],
  ['..#.#..','.#...#.','#######','.#.#.#.','.#.#.#.','.#####.','.#...#.'],
  ['..###..','..###..','#######','#######','#######','..###..','..###..'],
  ['.#####.','..#####','..###..','..##...','.##....','##.....','#......'],
  ['...#...','#######','.#.#.#.','#.###.#','#######','...#...','.#####.'],
  ['#######','#..#..#','#.###.#','#.....#','#.###.#','#..#..#','#######']
];
function shopBadge(c,x,i,color) {
  rect(c,x-18,234,21,20,'#212438');
  havenEmblems[i].forEach((row,y)=>[...row].forEach((v,j)=>{
    if(v==='#') rect(c,x-15+j*2,237+y*2,2,2,color);
  }));
}

// 屋頂遮住後方燈串，避免燈泡穿過招牌與升降井。
export function havenBackdrop(c) {
  fade(c,219,74,1391,190,'#0c1e3300','#283454');
  for(let x=225;x<1605;x+=18) {
    const y=67+Math.sin((x-222)*Math.PI/226)**2*21;
    const z=67+Math.sin((x-204)*Math.PI/226)**2*21;
    line(c,x,y,x+18,z,'#241c31',2);
    rect(c,x-1,y+2,4,5,'#ffdc91');glow(c,x,y+4,11,'#ffb44e88');
  }
  havenShops.forEach((shop,i)=>{
    c.save();c.translate(shop.x,0);
    havenFront(c,shop,i);
    if(shop.id==='guild') {
      rect(c,-47,153,94,109,'#251e3f');
      fade(c,-39,160,78,103,'#473975','#ffe5ad');
      for(const a of [-45,39]) rect(c,a,156,6,105,'#ffcd76');
      rect(c,-42,253,84,10,'#964451');
      textAt(c,'入 口',0,175,12,'#fff8d6');
    } else shopBadge(c,0,i,shop.color);
    c.restore();
  });
  rect(c,219,260,1392,4,'#202537');
  for(let x=221;x<1610;x+=24) rect(c,x,264,22,4,'#b18262');
}
// 以兩畫素為單位。店員會轉頭、眨眼和招手，居民在櫥窗前交談或散步。
export function townPerson(c,x,y,t,shop,i,role,face,walk=0) {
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
    if(shop.id==='guild') {
      c.save();c.translate(x,0);havenCar(c,t);c.restore();
      const y=188+Math.sin(t*4)*3;
      poly(c,[[x-7,y],[x,y+6],[x+7,y]],'#fff3ab');
      return;
    }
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
  // 補齊塔樓旁突出街道的眺望台底座。
  fade(c,x,282,edge-x,78,'#14273d','#030914');
  for(let a=x;a<edge;a+=78) {
    rect(c,a,284,76,8,'#24364b');rect(c,a,284,76,1,'#4f6174');
    rect(c,a,292,9,68,'#0a1426');line(c,a+9,336,a+68,293,'#071425',5);
    rect(c,a+30,288,17,2,'#76e2de');glow(c,a+38,289,29,'#50e0ce5c',.45);
  }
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
