import { seatSprite } from './court-sheet.js';
import { rect, poly, line, glow, surface, seed } from './paint.js';

// 靠背與側塔共用靜態底圖。流光、寶石與崩解的液滴另行繪製。
let royalSeat,royalCity;
function garnet(c,x,y,r) {
  for(const [d,col] of [[r+2,'#280c23'],[r+1,'#efa557'],[r,'#970934']]) {
    poly(c,[[x,y-1.6*d],[x+d,y],[x,y+1.6*d],[x-d,y]],col);
  }
  poly(c,[[x,y-r*1.55],[x,y+r],[x-r,y]],'#ff1749');
  line(c,x-r+1,y,x,y-r,'#fff3ae');
}
function royalSeatImage() {
  if(royalSeat) return royalSeat;
  const c=surface(100,136);
  c.translate(50,116);
  const ink='#160d20',wine='#651133',brass='#b06847',gold='#ffd288';
  poly(c,[[-36,-12],[-35,-68],[0,-108],[35,-68],[36,-12],[28,10],[-28,10]],ink);
  for(const side of [1,-1]) {
    c.save();c.scale(side,1);
    for(const [inset,color] of [[0,brass],[2,'#452037'],[5,gold],[6,wine],[8,'#340e25'],[10,'#9d1036']]) {
      poly(c,[[0,-107+inset],[33-inset,-68],[33-inset,-8],[0,-8]],color);
    }
    for(let j=0;j<5;j++) for(let i=0;i<3;i++) {
      const x=i*9+1,y=-60+j*12+(i%2)*6;
      line(c,x,y,x+8,y-6,wine);line(c,x,y,x+8,y+6,wine);
      rect(c,x,y,2,2,'#ea704d');
    }
    for(const [x,h,w] of [[43,74,4],[32,101,7],[19,91,3],[0,114,4]]) {
      const end=x===0?-88:x===19?-68:-9;
      poly(c,[[x-w-2,end],[x-w-1,-h+21],[x,-h],[x+w+1,-h+21],[x+w+2,end]],ink);
      poly(c,[[x-w,end],[x-w,-h+24],[x,-h+3],[x+w,-h+24],[x+w,end]],'#462138');
      line(c,x-w,-h+24,x,-h+3,gold);line(c,x,-h+3,x+w,-h+24,brass);
      line(c,x-w,-h+25,x-w,end,brass);line(c,x+w-1,-h+26,x+w-1,end,'#824039');
      line(c,x,-h+11,x,end,'#c71b41');
      for(const d of [21,24]) rect(c,x-w-1,-h+d,w*2+3,1,d===21?gold:brass);
      if(w>=4) garnet(c,x,-h+21,w-2);
    }
    for(let i=0;i<3;i++) {
      const x=26+i*3;
      line(c,x,-57+i*3,x+7,-51+i*3,brass);
      line(c,x+7,-51+i*3,x+12,-58+i*3,'#fc9d5e');
    }
    poly(c,[[16,-11],[28,-26],[42,-24],[46,-13],[40,1],[36,17],[27,13],[29,3],[16,0]],ink);
    poly(c,[[19,-11],[30,-24],[40,-22],[44,-13],[38,-4],[35,14],[31,12],[33,-5]],'#662635');
    line(c,21,-10,31,-24,gold,2);line(c,31,-24,41,-22,'#da874f',2);
    line(c,42,-15,35,13,brass,2);line(c,30,-5,32,11,'#ffb05c');
    rect(c,0,-8,24,10,wine);rect(c,0,-7,23,4,'#ca1c41');
    rect(c,0,2,30,6,ink);rect(c,0,3,30,1,brass);rect(c,0,6,28,1,gold);
    garnet(c,34,-13,5);garnet(c,21,5,3);
    c.restore();
  }
  garnet(c,0,-93,6);garnet(c,0,5,3);
  royalSeat=c.canvas;return royalSeat;
}
export function bloodThrone(c,q) {
  const f=q.throne;
  if(!f) return;
  c.save();
  const h=Math.max(1,Math.round(f*152));
  // 座底先離開血海，王座自下而上凝固。起身時反向還原成血液。
  c.translate(0,Math.round(14*(1-f)));
  glow(c,0,-49,106,'#c60036'+Math.floor(f*151).toString(16).padStart(2,'0'));
  const full=seatSprite(c,4,0,-130,148,152,f);
  if(!full)c.drawImage(royalSeatImage(),0,136*(1-f),100,136*f,-50,20-136*f,100,136*f);
  if(full && f>.78){
    c.save();c.globalAlpha*=(f-.78)/.22;
    const pulse=1+Math.sin(q.t*5)*.18;
    glow(c,0,-101,25*pulse,'#ff1b41de');
    poly(c,[[-3,-100],[0,-111],[3,-100],[0,-94]],'#ff7664');
    for(let i=0;i<12;i++){
      const a=q.t*.77+i*Math.PI/6,x=83*Math.cos(a),y=-45+Math.sin(a)*34;
      const d=2+Math.cos(a)*.7;
      poly(c,[[x,y-4*d],[x+d,y],[x,y+d],[x-d,y]],i%3?'#eb183b':'#ffb570');
    }
    c.restore();
  }
  if(f<1) {
    glow(c,0,20-h,52,'#ff004f',.18);
    for(let i=0;i<38;i++) {
      const d=(i*.675+q.t*1.8)%1,x=Math.sin(17*i)*42;
      rect(c,x,20-h-d*19,1+i%3,d*10+1,i%3?'#ed1443':'#ffa165');
    }
  }
  for(const side of [-1,1]) {
    for(const [x,y] of [[44,-118],[53,-36],[39,-18],[0,-101]]) {
      if(20-h<y) glow(c,x*side,y,10+Math.sin(q.t*5+x)*3,'#ff1745ae');
    }
    for(let j=0;j<5;j++) {
      const y=-24-(j*11+q.t*17)%53;
      if(20-h<y) rect(c,side*51,y,1,4,'#ff924f');
    }
  }
  c.restore();
}
function royalCityImage() {
  if(royalCity) return royalCity;
  const c=surface(512,190),random=seed(9321);
  for(let layer=0;layer<2;layer++) for(let i=0;i<19;i++) {
    const x=i*28+random()*6,h=20+random()*69+(i%6===2?40:0)-18*layer,w=7+Math.floor(random()*12);
    const wall=layer?'#170d21':'#480e2c',roof=layer?'#110c1e':'#320e28';
    rect(c,x-w,190-h,w*2,h,wall);
    poly(c,[[x-w-3,190-h],[x,151-h-w],[x+w+3,190-h]],roof);
    line(c,x-w-3,189-h,x,151-h-w,'#aa2141');rect(c,x,143-h-w,1,13,roof);
    for(let row=0;row<h-11;row+=12) for(let j=-1;j<=1;j++) {
      if(random()<.38) continue;
      const a=x+j*(w-4),b=194-h+row;
      rect(c,a,b,2,6,random()<.15?'#ff7b54':'#a31940');rect(c,a,b-1,1,1,'#dd3551');
    }
  }
  royalCity=c.canvas;return royalCity;
}
export function bloodKingdom(c,p,q,frame) {
  const {left,width,top}=frame;
  c.save();c.globalAlpha*=q.realm*(1-q.lift)*.82;
  const y=frame.floor;
  const bg=c.createLinearGradient(0,y-220,0,y);
  bg.addColorStop(0,'#2f041a00');bg.addColorStop(.65,'#b00938');bg.addColorStop(1,'#340624');
  rect(c,left,y-220,width,220,bg);
  for(let i=left-(left*.32%512+512)%512;i<left+width;i+=512) c.drawImage(royalCityImage(),Math.round(i),y-186);
  for(const side of [-1,1]) {
    c.save();c.translate(frame.mid,y-173);
    for(let i=0;i<Math.min(64,width/16+1);i++) {
      const x=side*i*9,dy=30*Math.sin(i*.12+q.t*.5);
      c.beginPath();c.ellipse(x,dy,6,i%2?1:3,side*.38*Math.cos(i*.12+q.t*.5),0,Math.PI*2);
      c.strokeStyle=i%2?'#ff8354':'#7e2738';c.lineWidth=2;c.stroke();
    }
    c.restore();
  }
  for(let i=0;i<56;i++) {
    const v=(i*.395+q.t*.67)%1;
    rect(c,left+width*((i*.618)%1)-v*6,top+v*(y-top),1,4+i%6,'#fe365c99');
  }
  glow(c,p.x,y,Math.min(width,500),'#ed0640',.075);
  rect(c,left,y-4,width,13,'#66052fa3');
  for(let i=0;i<88;i++) {
    const x=left+((i*.618+q.t*.018)%1)*width;
    const wave=Math.sin(i+q.t*4)*3+Math.cos(x*.09)*2;
    rect(c,x,y-3+wave+6*(i%2),5+i%16,1+i%2,i%3?'#e91b43':'#ff9464');
    if(i%5===0) rect(c,x,y-((q.t*27+i*5)%23),2,3,'#ef244e');
  }
  c.restore();
}
