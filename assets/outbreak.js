import { cityBuildings } from '../src/outbreak.js';
import { rect, glow, poly, textAt, line } from './paint.js';

// 手繪七格燈箱圖案，街口與室內沿用同一套識別。
const citySigns={
  flats:['0001000','0011100','0111110','1111111','0101010','0110110','0110110'],
  shops:['0111110','1111111','1010101','0000000','1000001','1011101','1111111'],
  hospital:['0011100','0011100','1111111','1111111','1111111','0011100','0011100'],
  police:['1001001','1111111','1011101','1010101','0111110','0011100','0001000'],
  bunker:['1111111','1000001','1001001','1011101','1001001','0000000','1111111'],
  camp:['0010100','0001000','0011100','0011100','0110110','0100010','1100011']
};
function cityBadge(c,key,x,y,light) {
  rect(c,x-11,y-11,22,22,'#070f19');
  for(const [j,row] of citySigns[key].entries()) for(let i=0;i<7;i++)
    if(row[i]==='1') rect(c,x-7+i*2,y-7+j*2,2,2,light);
}

export function cityDoor(c,room,x,y,t) {
  const key=room.building,{color:lit,name}=cityBuildings[key];
  const steel='#293747',ink='#0b1520';
  rect(c,x-54,y-117,108,117,ink);
  for(const side of [-1,1]) {
    const a=x+side*42;
    rect(c,a-10,y-83,20,83,steel);
    for(let j=0;j<7;j++) {
      rect(c,a-8,y-79+j*9,16,6,j%3===0?lit+'66':'#162432');
      rect(c,a-8,y-79+j*9,16,1,'#607180');
    }
    rect(c,a-12,y-15,24,15,'#1d2b3b');
    for(let j=0;j<3;j++) line(c,a-11+j*7,y-6,a-6+j*7,y-13,'#eda645',3);
    rect(c,x+side*29-1,y-84,3,84,lit);
  }
  for(let j=0;j<6;j++) rect(c,x-23,y-7-j*5,46,2,lit+'55');
  if(key==='camp') poly(c,[[x-61,y-116],[x,y-146],[x+61,y-116]],'#746440');
  else {
    rect(c,x-50,y-126,100,10,steel);
    for(let i=0;i<12;i++) rect(c,x-47+i*8,y-123,5,5,i%4===0?lit:'#0c1828');
  }
  rect(c,x-59,y-117,118,3,lit);
  rect(c,x-56,y-114,112,24,'#101f2c');
  cityBadge(c,key,x-40,y-102,lit);
  textAt(c,name,x+12,y-102,12,lit);
  for(let i=0;i<11;i++) rect(c,x-55+i*10,y-90,10,6,i%2?steel:key==='shops'?lit:'#557284');
  glow(c,x,y-53,43,lit+'44');
  const y0=y-48+Math.sin(t*4)*2;
  textAt(c,room.visited?'✓':room.stair==='下樓'?'▼':room.stair==='上樓'?'▲':'›',x,y0,17,lit);
}

// 僅在建立室內背景快取時繪製。入口與房間邊界同時標示，避免把牆外當成通道。
export function cityInterior(c,r) {
  const key=r.building,lit=cityBuildings[key].color,width=r.right-r.left;
  rect(c,0,50,width,213,'#0b1a2aad');
  for(let x=25;x<width-80;x+=150) {
    rect(c,x,85,110,57,'#102331');
    rect(c,x+2,87,106,2,lit);
    cityBadge(c,key,x+19,115,lit);
    for(let j=0;j<4;j++) {
      const a=x+36+j*17;
      rect(c,a,97,14,36,'#254054');
      rect(c,a+2,100,10,j%2?15:9,lit+'77');
      rect(c,a+2,128,9,2,lit);
    }
    glow(c,x+54,90,52,lit+'3a');
  }
  for(const x of [0,width-9]) {
    rect(c,x,57,9,207,'#0a1321');
    for(let j=0;j<14;j++) line(c,x,60+j*14,x+5,65+j*14,lit+'aa',3);
  }
}
