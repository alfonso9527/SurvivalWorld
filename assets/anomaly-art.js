import { currentSignal, signalPoint } from '../src/anomaly.js';
import { signalFiles } from '../src/anomaly-data.js';
import { BASE } from '../src/data.js';
import { rect, line, glow, poly, textAt } from './paint.js';
import { visitorSprite } from './outbreak-cast.js';
import { hero } from './actors.js';

// 兩道光脈之間有獨立的心跳，舊艙的家具與樓板位置不變。
function livingCore(c,x,y,t,k) {
  const pulse=Math.pow(Math.max(0,Math.cos(5*t)),6);
  c.save();c.translate(x,y);c.scale(k,k);
  for(const side of [-1,1]) for(let i=0;i<3;i++) {
    let a=0,b=4;
    for(let j=1;j<=9;j++) {
      const u=side*j*(5+i*2),v=(i-1)*j*4+Math.sin(j*3+i+t*.4)*5;
      line(c,a,b,u,v,'#38152d',3);
      line(c,a,b,u,v,(t*8-j+12)%9<1.4?'#ffcb93':'#de385e');
      if(j%3===0) line(c,u,v,u+9*side,v-7,'#f94d72');
      a=u;b=v;
    }
  }
  glow(c,0,0,30+12*pulse,'#ff2956be');
  c.scale(1+.12*pulse,1+.12*pulse);
  for(const side of [-1,1]) {
    c.save();c.scale(side,1);
    poly(c,[[0,17],[-13,2],[-14,-9],[-9,-14],[-4,-14],[0,-9],[1,12]],'#42132f');
    poly(c,[[0,14],[-11,1],[-12,-8],[-8,-12],[-5,-11],[1,-6]],'#ff4361');
    poly(c,[[0,13],[-10,0],[-4,-5],[0,-3]],'#ad154b');
    line(c,-10,-5,-7,-9,'#fff3c2',2);
    c.restore();
  }
  line(c,-9,1,-4,1,'#ffd68a');line(c,-4,1,-1,-6,'#fff3bc');line(c,-1,-6,3,6,'#fff3bc');line(c,3,6,6,-1,'#fff3bc');
  c.restore();
}
function relayGate(c,x,y,t,color,id) {
  c.save();c.translate(x,y);
  rect(c,-37,-79,74,79,'#06101f');rect(c,-33,-77,66,74,'#243955');rect(c,-28,-69,56,68,'#080f23');
  for(const d of [-1,1]) {
    c.save();c.scale(d,1);
    for(let j=0;j<3;j++) {
      rect(c,29+j*3,-70,1,68,j===1?color:'#516482');
      rect(c,24,-58+j*17,4,8,color+'75');
    }
    for(let i=0;i<8;i++) {
      rect(c,5,-64+i*8,18,1,'#15243a');
      rect(c,6,-63+i*8,4,1,'#324559');
    }
    rect(c,30,-17,7,12,'#17213a');
    line(c,30,-9,36,-15,color,2);
    c.restore();
  }
  const gap=id==='minus'||id==='bridge'?20:2+Math.sin(t*2);
  rect(c,-gap,-68,gap*2,67,color+'1e');
  for(const j of [-1,1]) rect(c,gap*j,-68,1,68,color);
  for(let i=0;i<3;i++) rect(c,-7+i*5,-75,3,3,Math.floor(t*3)%3===i?'#ffffff':color);
  if(id==='minus') {
    for(let i=0;i<18;i++) {
      const xx=i*2-18,h=(i*13)%27+6;
      rect(c,xx,-68,2,h,'#0e1430');
      rect(c,xx,-73+h,1,3,color);
      rect(c,xx,-(i*17+t*12)%60,1,1,'#ffffff');
    }
    textAt(c,'− 0',0,-18,12,color);
  }
  glow(c,0,-2,55,color+'b2',.16);c.restore();
}
function signalScene(c,id,x,y,t,p) {
  const tone=signalFiles[id][4];
  if(id==='heart') {livingCore(c,x,y-35,t,.87);return;}
  if(id==='parcel') {
    const b=y-8+2*Math.sin(t*3);
    glow(c,x,b,33,'#50ffce9a');
    rect(c,x-17,b-25,34,25,'#091629');rect(c,x-15,b-23,30,21,'#b3cfd9');
    rect(c,x-14,b-19,28,5,'#546c8c');rect(c,x-18,b-13,36,3,'#1c3651');
    rect(c,x-6,b-17,12,10,'#08282f');rect(c,x-4,b-14,8,3,tone);
    for(const d of [-13,10]) rect(c,x+d,b-22,3,19,'#f6f9ee');
    for(let i=0;i<13;i++) rect(c,x+(i*13)%42-21,b-24-(t*17+i*3)%34,1,2,tone);
    return;
  }
  if(['surge','hunt'].includes(id)) {
    for(const dir of [-1,1]) {
      const xx=x+dir*16;
      glow(c,xx,y-38,24,tone+'b2');
      for(let i=0;i<5;i++) {
        const off=j=>Math.sin(j*23+Math.floor(t*14)+dir*5)*7;
        line(c,xx+off(i),y-63+i*10,xx+off(i+1),y-53+i*10,tone,2);
      }
      for(let j=0;j<10;j++) rect(c,xx+Math.sin(j)*16,y-43+(j*15+t*21)%36,1,3,'#ffddb8');
    }
    return;
  }
  if(id==='rescue'||id==='crown'||id==='bridge') {
    if(visitorSprite(c,id==='bridge'?'merchant':'survivor',x,y,t,x+17)) return;
  }
  c.save();c.globalAlpha=id==='rider'?.43+.13*Math.sin(t*6):.83;
  const look=id==='future'||id==='warning'?p.look:{hat:'fox',suit:'fox'};
  hero(c,{x,y,dir:1,grounded:true,color:p.color,look,wear:{},swing:0},t,false);
  for(let i=0;i<6;i++) rect(c,x-20,y-(i*11+Math.floor(t*24))%65,39,1,tone+'8a');
  c.restore();
}
// 通訊面板與主艙共用場景主體，面板另繪井道的層間透視。
export function paintRadio(canvas,t,p) {
  const c=canvas.getContext('2d'),id=canvas.dataset.file,tone=signalFiles[id]?.[4]??'#6ce2ff';
  c.imageSmoothingEnabled=false;
  rect(c,0,0,368,100,'#071323');
  glow(c,282,46,136,tone+'5e',.82);
  for(let j=0;j<9;j++){
    const x=24+46*j;
    rect(c,x,0,41,85,'#0a182dbc');
    rect(c,x,0,2,82,'#324159');
    for(let k=0;k<3;k++) {
      rect(c,x+7,13+k*20,25,15,'#071427');
      rect(c,x+9,15+k*20,21,1,'#314159');
      rect(c,x+11,18+k*20,4,2,(j+k)%3?'#375074':tone);
    }
    line(c,x,84,x+(x-276)*.7,100,'#436077');
  }
  for(let j=0;j<3;j++) rect(c,0,83+4*j,368,1,j===0?tone+'7a':'#274359');
  for(let i=0;i<28;i++) {
    const x=(i*37+211)%368;
    rect(c,x,(i*9+t*17)%82,1,1+i%4,tone+'99');
  }
  relayGate(c,281,84,t,tone,id);
  if(id) signalScene(c,id,281,84,t,p);
  for(let j=0;j<14;j++) rect(c,270+j*3,88+(j%4)*3,2,1,tone+'88');
  for(let i=0;i<100;i+=3) rect(c,0,i,368,1,'#030b201a');
}
export function drawRadio(c,s,t) {
  const r=s.elevator.radio;
  if(!r || s.duel || s.hero.guild || s.floor.room!==-1) return;
  const e=currentSignal(s);
  if(r.heart) livingCore(c,100,BASE-97,t,.61);
  if(!e || e.state==='fight') return;
  const color=signalFiles[e.id][4],x=signalPoint(e);
  if(e.id==='minus' || e.id==='bridge') relayGate(c,58,BASE,t,color,e.id);
  if(x!==null) {
    glow(c,x,BASE,33,color,.18);glow(c,x,BASE-26,23,color+'7c',2);
    for(const d of [-12,12]) rect(c,x+d,BASE-46,1,46,color+'ac');
    const yy=BASE-60+4*Math.sin(t*5);
    poly(c,[[x-8,yy],[x,yy+7],[x+8,yy],[x,yy+11]],'#fffbc3');
  } else if(e.id!=='minus') signalScene(c,e.id,58,BASE,t,s.hero);
}
export function radioTransit(c,s,w,t) {
  const e=s.elevator.radio?.live;
  if(!e || s.destination?.returnFloor!==undefined || e.state!=='open' || !['leave','shaft'].includes(e.phase)) return;
  const [name,,, ,tone]=signalFiles[e.id];
  c.save();
  const y=163+Math.sin(t*28)*2;
  rect(c,w/2-79,y-25,158,43,'#061120e0');
  rect(c,w/2-79,y-25,158,1,tone);
  textAt(c,'◆　異 常 頻 道　◆',w/2,y-10,10,tone);
  textAt(c,name,w/2,y+9,14,'#fff6e0');
  c.restore();
}
