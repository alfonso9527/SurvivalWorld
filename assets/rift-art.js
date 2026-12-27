import { rect, line, textAt, poly, fade, seed, glow, surface } from './paint.js';
import { riftThemes, riftMarks, riftBoss, riftZones, riftCharged, riftLimit } from '../src/rift.js';

// 只快取一個獵場的兩層遠景，前景燈火、地面警示與敵人不烘進背景。
let riftCache;
function riftLayers(family) {
  if(riftCache?.family===family) return riftCache;
  const t=riftThemes[family],tone=t.tone,d=seed(107+family),sky=surface(1640,360),walk=surface(2640,360);
  fade(sky,0,0,1640,300,...t.sky);
  for(let i=0;i<440;i++) rect(sky,d()*1640,d()*228,d()<.8?1:2,1,tone+(i%2?'79':'ae'));
  for(const x of [325,1158]) {
    glow(sky,x,96,115,tone+'5c');
    for(let y=-38;y<=38;y+=2) {
      const a=Math.round(Math.sqrt(38**2-y*y)/2)*2;
      rect(sky,x-a,96+y,2*a,2,y>10?tone+'b4':'#fff0bf');
      if(family===2) rect(sky,x-a-9,92+y,2*a,2,'#2e224b');
    }
    for(let j=0;j<19;j++) rect(sky,x+d()*110-78,112+d()*24,7+d()*36,2,'#fff8d82c');
  }
  for(let i=0;i<2;i++) for(let x=-30;x<1700;x+=22+d()*32) {
    const y=126+d()*58+29*i,shade=i?'#142035':'#24345589';
    if(family===1) {
      rect(sky,x,y,50,150,shade);
      rect(sky,x+6,y-28,13,44,shade);
      for(let j=0;j<3;j++) rect(sky,x+4,y-25+j*5,17,2,'#da6755');
      for(let a=0;a<30;a++) if(d()<.4) rect(sky,x+7+a%5*7,y+6+Math.floor(a/5)*9,3,5,tone+'80');
    } else {
      poly(sky,[[x-86,270],[x,y],[x+24,y+30],[x+52,270]],shade);
      if(family===0) for(let n=0;n<42;n++) rect(sky,x+d()*60-30,y+d()*37-12,16,12,shade);
      else for(let n=0;n<3;n++) {
        rect(sky,x-4,y-n*10,13,12,shade);
        poly(sky,[[x-15,y+5-n*10],[x+2,y-n*10-7],[x+20,y+5-n*10]],shade);
      }
    }
  }
  for(let x=225;x<2650;x+=185) {
    const y=106+Math.floor(d()*35);
    if(family===0) {
      const h=74+d()*54;
      poly(walk,[[x-24,266],[x-11,h+65],[x-41,h-38],[x-9,h],[x+22,265]],'#102436');
      for(let j=0;j<9;j++) {
        const k=x+Math.floor(d()*132)-60;
        line(walk,k,h-27,k,h+26+d()*39,'#19434b',2);
        for(let i=0;i<34;i++) rect(walk,k+Math.floor(d()*42)-20,h+d()*44-40,11,6,['#145356','#123748','#207368','#2c8674'][i%4]);
        rect(walk,k,h+12,2,3,tone);
      }
    } else if(family===1) {
      for(let i=0;i<3;i++) {
        rect(walk,x+i*6,0,3,y,'#0d1427');
        rect(walk,x-3,y-i*25,18,6,'#753848');
      }
      rect(walk,x-27,y,68,200,'#241e35');
      for(let i=0;i<8;i++) rect(walk,x-21,y+13+i*5,56,2,i<5?'#db734f':'#73374c');
      glow(walk,x+7,y+20,56,'#ff6b465d');
    } else {
      rect(walk,x,y-14,26,204,'#1d1a38');
      rect(walk,x+4,y-11,3,167,'#644c85');
      for(const n of [0,7,22,94]) rect(walk,x-6,y-15+n,38,5,'#423360');
      poly(walk,[[x-17,y-15],[x+13,y-44],[x+46,y-15]],'#211c3c');
      rect(walk,x-10,y-16,46,2,'#9974ac');
      line(walk,x+29,y+18,x+100,y+55,'#14112a',2);
      line(walk,x+100,y+55,x+185,y+18,'#14112a',2);
      rect(walk,x+99,y+55,2,14,tone);
    }
    for(let k=0;k<6;k++) {
      rect(walk,x+k*32,232,4,32,'#11162b');
      rect(walk,x+k*32-1,230,6,3,tone+'b2');
    }
    for(const top of [238,249]) rect(walk,x,top,185,2,'#191b32');
  }
  fade(walk,0,264,2640,96,'#142036','#050c18');
  for(let x=0;x<2640;x+=24) {
    rect(walk,x,264,23,7,'#596075');rect(walk,x,264,23,2,tone);
    rect(walk,x,273,22,9,'#233149');rect(walk,x+5,274,11,1,'#3c4b63');
    rect(walk,x+4,286,4,3,x%96?'#121a32':tone);
    for(let n=0;n<4;n++) rect(walk,x+Math.round(20*d()),290+49*d(),5,2,'#45588040');
  }
  return riftCache={family,sky:sky.canvas,walk:walk.canvas};
}
function riftGem(c,x,y,tone,size) {
  poly(c,[[x,y-size],[x+size*.68,y],[x,y+size],[x-size*.68,y]],'#0f1326');
  poly(c,[[x,y-size+2],[x+size*.52,y],[x,y+size-2],[x-size*.52,y]],tone);
  line(c,x,y-size+3,x-3,y,'#fff9e4',2);
  line(c,x,y,x,y+size-3,'#fff8c4');
}
export function riftArch(c,x,tone,t,label,on=true) {
  if(on) {
    glow(c,x,222,56,tone+'79',1.22);
    for(let i=0;i<18;i++) rect(c,x+i*13%43-22,261-(i*17+t*23)%74,2,3,tone);
  }
  for(const d of [-1,1]) {
    for(let n=0;n<6;n++) {
      const a=x+d*(31-Math.max(n-3,0)*5),b=252-n*15;
      rect(c,a-7,b-7,14,19,'#060e1f');rect(c,a-5,b-5,10,13,'#435069');
      rect(c,a-5,b-4,10,2,on?tone:'#798295');rect(c,a-3,b+2,5,5,'#24324b');
    }
    rect(c,x+d*30-11,257,22,7,'#656674');
    line(c,x+d*24,179,x,162,tone,2);
  }
  riftGem(c,x,173+Math.sin(t*3)*2,tone,13);
  rect(c,x-40,144,80,16,'#080e21db');textAt(c,label,x,152,10,tone);
}
export function drawRift(c,f,r,cam,w,t) {
  const {sky,walk}=riftLayers(r.family),tone=riftThemes[r.family].tone;
  for(let x=0;x<cam+w+1640;x+=1640) c.drawImage(sky,x+Math.round(cam*.64),0);
  c.drawImage(walk,0,0);
  for(let i=0;i<84;i++) {
    const x=cam+((i*109.3+t*(3+i%7))%w),y=256-(i*39+t*9)%242;
    rect(c,x,y,2,1+i%2,tone+(i%2?'72':'cc'));
  }
  for(const mark of riftMarks) {
    if(mark.key===4 && (!riftCharged(f) || r.claimed)) continue;
    const y=264-mark.h,x=mark.x,got=!!(r.mask&mark.key);
    const paint=got?'#a9ffcd':mark.key===4?'#ffce68':tone;
    for(let j=0;j<2;j++) {
      rect(c,x-38+j*72,y+9,5,mark.h-9,'#111b32');
      for(let a=0;a<5;a++) rect(c,x-39+j*72,y+10+a*21,7,3,paint+'82');
    }
    rect(c,x-13,y-6,26,6,'#1e263b');rect(c,x-9,y-12,18,7,'#43516c');
    glow(c,x,y-22,37,paint+'78');
    if(got) rect(c,x-2,y-102,4,90,paint+'63');
    riftGem(c,x,y-26+Math.sin(t*3+mark.key)*3,paint,13);
    textAt(c,got?'已點亮':mark.key===4?'隱星':mark.key===1?'西塔':'東塔',x,y-50,11,paint);
  }
  riftArch(c,1310,tone,t,r.open?'王座':riftCharged(f)?'星門':'雙塔封印',riftCharged(f));
  if(!r.open) {
    for(let j=0;j<12;j++) rect(c,riftLimit,18+j*20,4,16,tone+'a5');
    return;
  }
  riftArch(c,1810,tone,t,'返回雙塔');
  if(r.won) {
    riftArch(c,2400,tone,t,'撤回出口');
    if(!r.claimed) {
      const ink=r.mask&4?'#ffce72':tone;
      glow(c,2240,230,55,ink+'86');
      rect(c,2217,240,46,24,'#181525');rect(c,2220,243,40,18,'#984a39');
      for(let i=0;i<3;i++) rect(c,2221+i*17,241,4,22,ink);
      rect(c,2217,248,46,3,ink);
      riftGem(c,2240,220+Math.sin(t*4)*3,ink,12);
      textAt(c,r.mask&4?'傳說星印':'星印寶匣',2240,194,11,ink);
    }
  } else if(r.clock<=1) {
    for(const [x,d] of riftZones(r)) {
      const h=r.beat===1?34:190;
      rect(c,x-d,264-h,d*2,h,'#ff355739');rect(c,x-d,260,d*2,4,'#fe423c');
      rect(c,x-d,260,2*d*(1-r.clock),4,'#ffe88a');
      for(const k of [-1,1]) rect(c,x+k*d,264-h,2,h,'#ffa687');
    }
  }
}
export function riftMarkFoe(c,m,r,t) {
  const king=m.elite===3,ink=king?'#ffd879':riftThemes[r.family].tone;
  const y=m.y-(king?104:75);
  for(let i=0;i<3;i++) {
    const a=t*2.3+i*2.094;
    riftGem(c,m.x+Math.cos(a)*(king?57:31),m.y-19+Math.sin(a)*8,ink,6);
  }
  rect(c,m.x-34,y-8,68,15,'#0c0c20ce');
  textAt(c,king?riftBoss(r):m.elite===1?'西塔精英':'東塔精英',m.x,y,10,ink);
  rect(c,m.x-32,y+7,64,3,'#281d35');rect(c,m.x-32,y+7,64*Math.min(1,m.hp/m.max),3,ink);
}

// 以原首領的腳底為錨點。枝冠、鍛爐和月輪隨蓄力展開，不改碰撞範圍。
export function riftMantle(c,m,r,t) {
  const ink=riftThemes[r.family].tone,bloom=r.clock<=1?1-r.clock:0;
  c.save();
  c.translate(Math.round(m.x),Math.round(m.y-42+Math.sin(t*3)*2));
  glow(c,0,0,68+bloom*17,ink+'6d');
  for(const dir of [-1,1]) {
    c.save();c.scale(dir,1);
    if(r.family===0) {
      for(let j=0;j<3;j++) {
        const x=44+10*j+6*bloom,y=-40+21*j+Math.sin(t*3+j)*3;
        poly(c,[[8,21],[x-17,y+6],[x,y-9],[x-6,y+13],[x-26,y+24]],'#0c343e');
        poly(c,[[12,16],[x-18,y+9],[x-2,y-5],[x-8,y+12],[x-21,y+18]],'#26967f');
        line(c,17,14,x-3,y-4,ink,2);
        line(c,x-15,y+7,x-14,y-3,ink,2);
        rect(c,x-18,y,3,3,'#fff2ab');
      }
    } else if(r.family===1) {
      for(let j=0;j<3;j++) {
        const x=25+12*j,y=-30+8*j;
        rect(c,x,y,12,49,'#36192a');
        rect(c,x+2,y+4,8,39,'#af4735');
        for(let k=0;k<3;k++) rect(c,x+2,y+8+9*k,7,3,ink);
        rect(c,x-1,y,14,4,'#e69144');
        for(let k=0;k<7;k++) {
          const h=(k*2.2+t*29+j*4)%15;
          rect(c,x+4+Math.sin(h)*2,y-h*(1+bloom)-2,Math.max(1,7-h*.5),4,h<6?'#fff1a6':'#ff7235');
        }
      }
      riftGem(c,48,11,ink,11);
    } else {
      const radius=47+Math.round(bloom*6);
      for(let y=-radius;y<=radius;y+=2) {
        const x=Math.round(Math.sqrt(radius*radius-y*y));
        rect(c,x-2,y,4,2,ink);
        if(x>28) rect(c,x-7,y,4,2,'#8847bf');
      }
      for(let j=0;j<5;j++) {
        const a=(j-2)*.62+Math.sin(t*2)*.12;
        riftGem(c,Math.cos(a)*radius,Math.sin(a)*radius,ink,j===2?11:7);
      }
    }
    c.restore();
  }
  c.restore();
}
