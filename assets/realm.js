import { rect, glow, fade, poly, line, textAt, seed, surface } from './paint.js';
import { realmBounds } from '../src/promotion-data.js';

function sigil(c,x,y,r,color) {
  c.save();c.translate(x,y);
  c.strokeStyle=color;c.lineWidth=1.5;
  for(const k of [1,.91,.73]) {c.beginPath();c.arc(0,0,r*k,0,Math.PI*2);c.stroke();}
  for(let i=0;i<8;i++) {
    c.rotate(Math.PI/4);
    line(c,0,-r*.91,r*.91,0,color);
    poly(c,[[0,-r*1.08],[4,-r*.95],[0,-r*.85],[-4,-r*.95]],color);
  }
  c.restore();
}
// 萬靈神域的浮島、犬形石像與星橋只繪製一次。
export function realmBackdrop() {
  const c=surface(1440,360),r=seed(361);
  fade(c,0,0,1440,360,'#0b122e','#614b8b');
  glow(c,715,130,270,'#72ecd87a');
  for(let i=0;i<530;i++) rect(c,r()*1440,r()*246,i%6?1:2,2,i%4?'#c0e4ff73':'#faffffb3');
  for(let i=0;i<22;i++) {
    const x=110+r()*1210,y=85+r()*155,w=17+r()*39;
    poly(c,[[x-w,y],[x+w,y],[x+w*.58,y+21],[x,y+w],[x-w*.62,y+16]],'#24254f');
    rect(c,x-w,y-2,w*2,3,'#6899ae');
    for(let j=0;j<4;j++) {
      const u=x-w*.7+r()*w*1.4;
      rect(c,u,y,2,r()*86,'#6feded55');
      rect(c,u,y-5-r()*15,4,14,'#354268');
    }
  }
  for(let j=0;j<3;j++) for(let i=0;i<20;i++) {
    const x=i*80,y=184+j*30+r()*30;
    poly(c,[[x-80,278],[x,y],[x+55,y+15],[x+120,280]],['#383765','#2b2e5a','#242748'][j]);
  }
  for(const side of [-1,1]) {
    c.save();c.translate(715+side*223,237);c.scale(-side,1);
    for(const offset of [-45,3,56]) {
      const h=offset===3?189:143;
      rect(c,offset-12,-h,24,h,'#171d40');rect(c,offset-10,-h,4,h,'#354669');
      rect(c,offset-15,-h-2,30,5,'#967698');
      line(c,offset,-h-32,offset+12,-h,'#98dfdd');
      poly(c,[[offset-12,-h],[offset,-h-31],[offset+12,-h]],'#303860');
      rect(c,offset+4,-h+9,2,h-20,'#847192');
    }
    const stone='#1a2340',edge='#446482';
    poly(c,[[-66,0],[-54,-45],[-32,-69],[-18,-123],[-27,-156],[1,-138],[22,-144],[28,-127],[53,-109],[49,-99],[28,-95],[7,-69],[19,-20],[38,-13],[41,0]],stone);
    poly(c,[[-24,-150],[6,-123],[49,-108],[16,-106],[-12,-75],[-5,-124]],edge);
    poly(c,[[28,-95],[7,-69],[19,-20],[-9,-42],[-15,-69]],'#34506a');
    line(c,14,-119,24,-116,'#97fff0',2);
    glow(c,20,-117,17,'#63fdea83');
    for(let y=-79;y<-32;y+=13) line(c,-20,y,7,y+9,'#64839d',2);
    rect(c,-81,-1,149,27,'#101d38');rect(c,-83,-4,153,4,'#7787b0');
    c.restore();
  }
  const [lo,hi]=realmBounds;
  fade(c,lo,264,hi-lo,96,'#243755','#070f24');
  rect(c,lo,264,hi-lo,3,'#adffe2');
  for(let x=lo;x<hi-20;x+=32) {
    rect(c,x,269,30,9,'#596584');rect(c,x,281,29,3,'#ac8f77');
    poly(c,[[x,289],[x+27,289],[x+13,319+r()*39]],'#121a35');
  }
  for(const x of realmBounds) {
    rect(c,x-4,58,8,206,'#8bdad54a');
    rect(c,x-1,58,2,206,'#a1ffef');
    for(let y=94;y<264;y+=36) poly(c,[[x-5,y],[x,y-11],[x+5,y],[x,y+11]],'#ffdb83');
  }
  return c.canvas;
}
export function drawRealm(c,back,t) {
  c.drawImage(back,0,0);
  c.save();c.translate(715,141);c.rotate(.09*t);sigil(c,0,0,76,'#adffef88');c.restore();
  c.save();c.translate(715,266);c.scale(1,.14);c.rotate(-.13*t);sigil(c,0,0,183,'#9ffaf5a3');c.restore();
  for(let i=0;i<29;i++) {
    const x=424+(i*113)%580+5*Math.sin(t+i),y=260-(i*131+t*21)%214;
    rect(c,x,y,2,3,i%2?'#fff7bb':'#8effda');
  }
}
export function realmLabel(c,p,foe) {
  const x=p.x,y=p.y-(p.pack?.riding?110:78),tint=foe?'#ff9a9f':'#91ffe0';
  rect(c,x-21,y-8,42,19,'#08172ade');
  textAt(c,p.ice?'定身':foe?'試煉師':'我方',x,y,10,tint);
  rect(c,x-20,y+8,40*p.hp/p.max,3,tint);
}
