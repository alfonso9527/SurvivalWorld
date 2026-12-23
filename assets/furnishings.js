import { furnishings } from '../src/furnishings.js';
import { rect, line, poly } from './paint.js';

// 地面、搬運和自由建造都以同一個底邊中心與實際尺寸繪製。
export function drawFurnishing(c,type,cx,y,t=0) {
  const {w,h}=furnishings[type];
  const ink='#101729',shade='#2b364e',steel='#758ba2',silver='#b7d2db',white='#f0f6e9',
    gold='#ffca60',amber='#c3793c',oak='#935238',dark='#543044',red='#ce4651',pink='#ff8973',
    blue='#337fb3',sky='#64d5f4',mint='#64e4ba',green='#28977d';
  c.save();c.translate(Math.round(cx-w/2),Math.round(y-h));
  const r=(x,y,a,b,k)=>rect(c,x,y,a,b,k);
  const l=(x,y,u,v,k,n=2)=>line(c,x,y,u,v,k,n);
  function panel(x,y,a,b,k,shine) {
    r(x,y,a,b,ink);r(x+2,y+2,a-4,b-4,k);
    if(shine) r(x+2,y+2,a-4,2,shine);
  }
  function disc(x,y,d,k) {
    for(let j=-d;j<=d;j++) {
      const size=Math.round(Math.sqrt(d*d-j*j));
      r(x-size,y+j,2*size+1,1,k);
    }
  }
  function legs(inset=4) {
    for(const x of [inset,w-inset-6]) panel(x,h-9,6,9,steel);
  }
  function dial(x,y,d) {
    disc(x,y,d,ink);disc(x,y,d-2,silver);disc(x,y,d-4,shade);
    l(x-2,y-2,x+1,y-4,white,1);
  }
  function drawer(x,y,a,b,k,light) {
    panel(x,y,a,b,k,light);r(x+a/2-4,y+4,8,3,ink);r(x+a/2-3,y+4,6,1,silver);
  }
  function screen(x,y,a,b) {
    panel(x,y,a,b,blue,sky);
    l(x+4,y+b-5,x+a/2,y+4,sky);l(x+10,y+b-4,x+a/2+6,y+4,silver,1);
    r(x+4,y+4,3,3,white);
  }
  if(type==='climate') {
    panel(0,0,w,h,steel,white);panel(2,2,34,55,silver,white);
    panel(5,6,28,17,shade);r(7,9,12,2,sky);r(25,9,4,3,mint);
    for(let j=0;j<3;j++) r(7,14+j*3,24,1,steel);
    for(let j=0;j<5;j++) r(6,31+j*4,26,2,steel);
    r(6,52,26,2,white);r(5,58,28,2,ink);
  } else if(type==='battery') {
    for(const x of [5,25]) panel(x,0,8,7,x===5?red:steel);
    panel(0,5,w,29,shade,steel);panel(4,11,30,18,ink);
    for(let j=0;j<4;j++) r(7+j*6,15,4,10,j===3?green:mint);
    r(6,7,6,2,pink);r(26,7,6,2,silver);
  } else if(type==='shower') {
    panel(0,0,w,h,steel,silver);panel(3,3,42,68,blue,sky);
    r(7,5,3,51,silver);r(7,8,16,3,white);r(17,11,12,4,silver);
    for(let i=0;i<5;i++) for(let j=0;j<3;j++) r(14+i*4,18+j*10+i%2*3,2,5,sky);
    r(5,46,8,4,red);r(5,52,8,4,sky);
    r(32,5,3,64,silver);r(37,13,2,22,white);r(29,40,3,13,white);
    panel(0,68,48,10,silver,white);
  } else if(type==='sofa'||type==='chair') {
    const big=type==='sofa',fabric=big?red:green,light=big?pink:mint;
    legs();panel(4,0,w-8,h-9,fabric,light);
    if(big) r(31,3,2,20,dark);
    for(let x=15;x<w-8;x+=16) r(x,10,3,3,dark);
    panel(4,h-17,w-8,13,fabric,light);r(6,h-9,w-12,3,dark);
    for(const x of [0,w-10]) panel(x,h-23,10,19,fabric,light);
    if(big) {
      poly(c,[[11,9],[23,6],[26,17],[14,20]],gold);
      l(13,10,21,8,white);r(18,12,2,3,amber);
    }
  } else if(type==='desk') {
    for(const x of [3,45]) panel(x,10,8,24,oak,amber);
    panel(27,12,28,18,dark);
    for(const y of [12,20]) drawer(28,y,26,9,oak,amber);
    panel(0,7,58,8,oak,gold);panel(7,2,19,6,red);r(11,4,14,2,white);
    r(34,0,6,7,mint);r(40,1,3,4,silver);
  } else if(type==='bookcase'||type==='wardrobe'||type==='medicine') {
    const med=type==='medicine',light=med?white:amber;
    legs();panel(1,2,w-2,h-6,med?silver:oak,light);panel(0,0,w,7,med?steel:oak,light);
    if(type==='bookcase') {
      for(let y=8;y<=40;y+=16) {
        r(5,y,36,14,ink);
        for(let i=0;i<6;i++) {
          const a=8+(i*3+y)%6;
          r(6+i*6,y+14-a,5,a,[red,green,gold,blue,oak][(i+y)%5]);r(7+i*6,y+16-a,3,1,white);
        }
      }
    } else if(med) {
      panel(5,8,30,28,white);r(17,12,6,19,red);r(10,19,20,6,red);
      drawer(5,36,30,11,steel,silver);
    } else {
      for(const x of [5,24]) {
        panel(x,8,19,47,oak,amber);r(x+4,14,11,34,dark);r(x+5,16,9,32,oak);
      }
      for(const x of [18,27]) r(x,29,3,7,gold);
    }
  } else if(type==='plant') {
    for(const [x,y] of [[2,8],[20,5],[9,0],[0,18],[21,17]]) {
      l(16,29,x+6,y+5,green);
      poly(c,[[x,y],[x+10,y+1],[x+12,y+9],[x+7,y+13],[x+1,y+8]],ink);
      r(x+2,y+2,7,7,green);r(x+5,y+6,6,4,green);l(x+2,y+2,x+7,y+7,mint,1);
    }
    panel(7,28,20,14,oak,amber);panel(4,25,26,7,amber,gold);r(10,33,3,6,pink);
  } else if(type==='tv') {
    l(22,10,11,0,steel);l(22,10,34,1,steel);legs();panel(0,9,w,30,oak,amber);
    screen(3,12,32,24);disc(40,18,3,gold);disc(40,25,3,silver);
    for(let y=30;y<=34;y+=2) r(37,y,7,1,ink);
  } else if(type==='radio') {
    panel(8,2,20,11,steel);r(12,6,12,6,ink);l(29,11,34,0,silver,1);
    panel(0,8,w,20,red,pink);dial(10,18,8);r(20,12,13,5,ink);r(22,13,9,2,gold);r(28,12,1,5,white);
    for(let i=0;i<3;i++) r(20+5*i,20,3,4,silver);
  } else if(type==='fan') {
    panel(13,29,8,22,steel,silver);panel(3,47,28,7,blue,sky);
    disc(16,16,16,ink);disc(16,16,14,silver);disc(16,16,12,shade);
    for(let i=0;i<3;i++) {
      const a=t*3+i*Math.PI*2/3;
      disc(16+Math.round(Math.cos(a)*7),16+Math.round(Math.sin(a)*7),4,sky);
    }
    for(let x=8;x<=24;x+=4) r(x,7,1,19,steel);
    disc(16,16,4,white);r(16,38,2,4,mint);
  } else if(type==='aquarium') {
    panel(0,0,w,h,shade,steel);r(3,6,50,25,blue);r(3,6,50,3,sky);r(3,29,50,3,amber);
    for(const x of [6,10,43,48]) l(x,28,x-2,18+x%7,mint);
    for(const [x,y,k] of [[14,12,gold],[29,21,pink]]) {
      const a=x+Math.round(Math.sin(t*2+y)*3);
      r(a,y,9,6,k);r(a-3,y+1,14,4,k);r(a-4,y,2,6,k);r(a+6,y+1,2,2,ink);
    }
    r(37,10,2,2,white);r(40,14,3,3,sky);r(5,9,2,9,silver);
  } else if(type==='guitar') {
    for(const [y,d] of [[34,10],[43,12]]) {disc(14,y,d,ink);disc(14,y,d-2,amber);disc(13,y-1,d-3,gold);}
    panel(11,6,7,29,oak);panel(9,0,11,10,amber,gold);
    for(const y of [2,6]) r(7,y,15,2,silver);
    disc(14,36,5,oak);disc(14,36,4,ink);r(8,46,13,3,dark);
    for(const x of [13,15]) r(x,10,1,37,white);
  } else if(type==='computer') {
    panel(14,25,8,12,steel);panel(0,2,36,28,steel,silver);screen(3,5,30,22);
    panel(37,0,15,41,shade,steel);r(40,6,9,3,ink);r(41,13,3,3,mint);
    for(let y=22;y<35;y+=4) r(41,y,7,2,steel);
    panel(0,34,36,8,steel,silver);for(let x=3;x<34;x+=4) r(x,36,2,2,white);
  } else if(type==='microwave'||type==='washer') {
    legs();panel(0,0,w,h-2,silver,white);
    if(type==='washer') {
      r(3,5,36,5,steel);r(5,6,11,3,shade);r(32,6,4,3,mint);
      dial(21,26,14);r(14,28,15,4,blue);r(17,32,9,3,sky);
    } else {
      panel(3,4,26,18,shade,steel);r(5,10,21,4,ink);r(25,7,2,12,white);
      r(31,5,8,5,shade);r(32,6,6,2,mint);disc(35,17,4,ink);disc(35,17,2,steel);
    }
  } else if(type==='cooker') {
    panel(0,10,36,7,steel);panel(4,6,28,22,red,pink);
    panel(3,4,30,8,silver,white);panel(12,0,12,6,steel);
    panel(12,15,12,10,silver);r(16,18,4,4,gold);
  } else if(type==='cooler') {
    panel(5,0,20,23,blue,sky);r(8,5,3,9,white);r(4,14,22,3,sky);
    panel(0,21,w,40,silver,white);panel(4,26,22,20,shade);
    for(const x of [8,18]) {r(x,28,5,5,x===8?red:sky);r(x+1,33,3,4,white);}
    r(6,42,18,2,steel);r(7,51,16,3,steel);
  } else if(type==='vending') {
    panel(0,0,w,h,red,pink);panel(3,4,36,30,shade,sky);
    for(let j=0;j<2;j++) for(let i=0;i<5;i++) {
      const x=6+i*6,y=8+j*12;
      r(x,y,4,8,[mint,pink,gold,sky,red][(i+j)%5]);r(x,y+2,4,2,white);r(x,y+9,3,1,mint);
    }
    r(5,38,17,3,white);panel(26,36,12,10,shade);r(28,38,8,2,mint);panel(6,48,30,11,shade,steel);
  } else if(type==='cart') {
    for(const x of [16,42]) {disc(x,35,4,ink);disc(x,35,2,silver);}
    l(6,2,15,30,steel,3);r(0,0,12,5,red);r(14,29,33,3,steel);
    r(16,6,12,14,gold);r(32,3,8,17,mint);r(34,0,4,4,red);
    l(51,9,46,24,silver);
    for(let j=0;j<4;j++) r(10+j,9+5*j,43-3*j,2,silver);
    for(let x=15;x<47;x+=6) r(x,10,2,15,steel);
  } else if(type==='toolbox') {
    legs();panel(0,0,w,36,red,pink);r(3,4,40,3,shade);
    for(let y=7;y<=25;y+=9) drawer(4,y,38,10,red,pink);
  } else if(type==='suitcase'||type==='trunk') {
    const small=type==='suitcase',top=small?10:5;
    if(small) legs();
    panel(w/2-8,0,16,top+4,steel);r(w/2-5,4,10,top,ink);
    panel(0,top,w,h-top-(small?4:0),small?blue:oak,small?sky:amber);
    r(2,top+9,w-4,3,ink);
    for(const x of [5,w-10]) {r(x,top+2,5,22,dark);r(x,top+8,5,6,gold);}
    r(w/2-3,top+8,6,5,silver);
  } else if(type==='safe') {
    panel(0,0,w,h,steel,silver);panel(4,5,32,31,shade,steel);dial(16,20,9);
    r(28,13,4,15,silver);r(27,17,6,5,white);r(14,14,4,3,gold);
  } else if(type==='rack') {
    for(const x of [6,36]) panel(x,0,6,56,oak,amber);
    panel(0,4,48,8,oak,amber);panel(1,50,46,8,oak,amber);
    poly(c,[[9,16],[18,10],[24,15],[30,10],[39,16],[43,26],[35,28],[35,45],[13,45],[13,28],[5,26]],ink);
    r(14,16,20,26,steel);r(17,19,14,19,shade);r(10,17,8,8,silver);r(30,17,8,8,silver);
    l(15,21,23,26,gold);l(23,26,31,21,gold);r(14,35,20,4,oak);r(21,34,6,5,gold);
  }
  c.restore();
}
