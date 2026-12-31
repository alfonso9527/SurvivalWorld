import { frontierPerson } from '../src/horizon.js';
import { hero } from './actors.js';
import { rect, line, textAt, glow, fade } from './paint.js';
import { prop } from './props.js';
import { floorEcho, echoSpot } from '../src/echo.js';
import { BASE } from '../src/data.js';
import { readPost } from '../src/outpost.js';

export function drawEcho(c,s,t) {
  if(s.floor.n<12 || !s.floor.started || s.floor.room!==-1 || s.hero.guild) return;
  const e=floorEcho(s);
  if(!e || e.stage>2) return;
  const {x,hint,tint,part}=echoSpot(s,e),y=BASE;
  c.save();
  fade(c,x-46,y-92,92,92,tint+'00',tint+'44');
  glow(c,x,y,66,tint+'99',.15);
  for(let j=0;j<13;j++) {
    const q=(j*9+t*24)%86;
    rect(c,x+Math.sin(j*17+t)*42,y-q,2,j%4+1,tint);
  }
  const cy=y-81+Math.sin(3*t)*4;
  for(const d of [-1,1]) {
    line(c,x+d*9,cy,x,cy-13,tint,2);
    line(c,x+d*9,cy,x,cy+13,tint,2);
    rect(c,x+d*45,y-8,2,8,tint);
  }
  glow(c,x,cy,20,tint+'99');rect(c,x-2,cy-4,5,9,'#fff9d8');
  const width=Math.max(108,hint.length*11+16);
  rect(c,x-width/2,y-126,width,21,'#081528ec');
  textAt(c,hint,x,y-116,11,tint);
  rect(c,x-46,y-3,92,3,'#172438');
  rect(c,x-46,y-3,92*(e.stage===2?1:part),3,tint);
  c.restore();
}
function postSky(c,t,observed) {
  fade(c,0,0,608,136,'#172449','#cb776a');
  for(let i=0;i<64;i++) rect(c,i*107%607,i*31%77,1,i%5?1:2,'#fce9cb');
  if(observed) for(let i=0;i<4;i++) {
    const y=(t*44+i*41)%160-35,x=527-i*130-y*1.5;
    line(c,x,y,x+33,y-22,'#79e8ff77');line(c,x,y,x+13,y-9,'#e7fcff');
    glow(c,x,y,12,'#9bffffaa');
  }
  glow(c,467,47,50,'#ffbf8c88');
  for(let y=-17;y<=17;y++) {
    const r=Math.floor(Math.sqrt(17*17-y*y));
    rect(c,467-r,47+y,r*2+1,1,'#fff2c1');
  }
  for(let i=0;i<38;i++) {
    const x=i*17,y=106-(i*31%51);
    rect(c,x,y,17,134-y,'#222c49');
    rect(c,x+4,y-5,8,7,'#222c49');
    for(let j=y+4;j<124;j+=7) rect(c,x+3+(j%3)*4,j,3,3,(j+i)%3?'#755c68':'#e4a36b');
  }
  for(let i=0;i<4;i++) {
    const x=72+i*153;
    rect(c,x,5,6,93,'#322636');
    line(c,x-31,8,x-64,84,'#ffd6a023',6);
    rect(c,148+i*152,0,10,141,'#302434');
    rect(c,150+i*152,0,3,132,'#795044');
    rect(c,x-35,0,2,28,'#342438');
    rect(c,x-42,22,16,4,'#593037');rect(c,x-40,26,12,10,'#ffb860');
    rect(c,x-37,26,6,10,'#fff8b5');
    glow(c,x-34,34,44+Math.sin(t*2+i)*3,'#ffad5888');
  }
  for(const [y,h,k] of [[0,8,'#2b1e31'],[8,3,'#764638'],[91,8,'#2c263a'],[96,4,'#ad6653'],[100,31,'#432d35'],[132,34,'#241d30']]) rect(c,0,y,608,h,k);
  for(let i=0;i<38;i++) rect(c,i*16,102,15,28,i%2?'#643f3d':'#76463f');
  for(let j=0;j<4;j++) for(let i=-1;i<9;i++) {
    const x=76*i+(j%2)*36;
    rect(c,x,132+j*8,75,7,['#a76347','#8b503d','#774536','#533342'][j]);
    rect(c,x+1,132+j*8,72,1,'#ffc77777');
  }
}
export function drawPost(canvas,s,t,walk) {
  if(!canvas) return;
  const c=canvas.getContext('2d'),o=readPost(s.home),slot=Number(canvas.dataset.slot);
  const goal=38+slot*76,dx=goal-walk.x,step=Math.min(.05,t-walk.t)*260;
  walk.t=t;
  if(dx) {walk.dir=Math.sign(dx);walk.x+=walk.dir*Math.min(Math.abs(dx),step);}
  postSky(c,t,o.observed);
  for(let i=0;i<Number(canvas.dataset.awards);i++) {
    const x=112+i*152;
    rect(c,x-7,8,15,28,'#922d4e');textAt(c,'★',x,25,13,'#ffdc86');glow(c,x,24,18,'#ffdf7044');
  }
  for(const [i,k] of o.lots.entries()) {
    const x=38+i*76;
    if(k) prop(c,k,x,132,true,t);
    if(slot===i) {
      glow(c,x,143,52,'#87ffd684',.25);
      rect(c,x-34,155,68,3,'#70ffdf');
    }
    textAt(c,String(i+1),x,150,12,slot===i?'#d2ffee':'#ffcfa1');
  }
  const jobs=o.lots.map((k,i)=>k==='bed'?i:-1).filter(i=>i>=0);
  for(const [j,{id,job}] of o.crew.entries()) {
    const x=38+76*jobs[j]+Math.sin(t+id)*8,look={suit:({food:'sprout',gear:'pilot',research:'moon'})[job]};
    c.save();c.translate(x,136);c.scale(.83,.83);
    hero(c,{x:0,y:0,dir:Math.cos(t+id)>0?1:-1,wear:{},look,color:id%3,grounded:true,swing:0},t+id,false,Math.sin(t*5)*.3,.3);
    c.restore();
    textAt(c,frontierPerson(s.home,id).name,x,73,11,'#fff2c0');
  }
  const stride=dx?1:0;
  hero(c,{...s.hero,x:walk.x,y:144,dir:walk.dir,grounded:true,swing:0,hurt:0},t,false,Math.sin(t*17)*stride,stride);
  textAt(c,'▼',walk.x,59+2*Math.sin(t*4),13,'#83ffda');
}
