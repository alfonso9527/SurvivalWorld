import { rect, line, glow, textAt, fade, poly, seed, surface } from './paint.js';
import { hero, foe } from './actors.js';
import { visitorSprite } from './outbreak-cast.js';
import { zeroCores, zeroJobs, zeroTier } from '../src/zero-data.js';
import { zeroGround, zeroWidth, hotRail } from '../src/zero-field.js';

// 遠景只在換站時重畫。不同深度的燈光、車廂和電纜依鏡頭分層捲動。
const zeroSkies=new Map();
function zeroSky(i) {
  if(zeroSkies.has(i)) return zeroSkies.get(i);
  const j=zeroJobs[i],tint=j.tone,c=surface(998,224),roll=seed(i*97+42);
  fade(c,0,0,998,202,...j.sky);
  for(let n=0;n<180;n++) rect(c,roll()*998,roll()*130,roll()*2+1,1,tint+'a6');
  const sun=i===5?46:32;
  for(const x of [182,535,868]) {
    glow(c,x,72,112,tint+'66');
    for(let n=-sun;n<=sun;n++){
      const h=Math.floor(Math.sqrt(sun*sun-n*n));
      rect(c,x-h,72+n,h*2,1,n<0?'#fff4c9':tint);
    }
    if(i===4) for(let k=0;k<5;k++) rect(c,x-33+k*3,49+k*11,76,4,'#4a2b70');
    if(i===1 || i===2) {
      for(let n=-29;n<=29;n++) {
        const h=Math.floor(Math.sqrt(841-n*n));rect(c,x-h+7,68+n,2*h,1,j.sky[0]);
      }
    }
    if(i===5) for(let k=0;k<12;k++) {
      const u=k*Math.PI/6;
      line(c,x+Math.sin(u)*34,72+Math.cos(u)*34,x+Math.sin(u)*42,72+Math.cos(u)*42,'#803d3f',2);
    }
  }
  for(let n=0;n<48;n++) {
    const x=roll()*950,y=roll()*109;
    rect(c,x,y,22+roll()*82,3,tint+'21');rect(c,x+8,y-2,21,2,'#ffefe41a');
  }
  for(let k=0;k<3;k++) {
    for(let x=0;x<998;) {
      const w=16+Math.floor(roll()*37),y=94+28*k-60*roll(),shade=['#20284688','#17203bca','#11172e'][k];
      rect(c,x,y,w,205-y,shade);
      rect(c,x+4,y-6,w*.55,6,shade);rect(c,x+w*.4,y-16,1,12,shade);
      rect(c,x+w*.4,y-16,1,1,tint);
      if(i===2) for(let a=0;a<3;a++) {
        const v=y-23+a*10;
        poly(c,[[x+w/2,v-6],[x-4,v+6],[x+w+4,v+6]],shade);
        rect(c,x-4,v+6,w+8,1,'#bb5e6d');
      }
      for(let a=x+3;a<x+w-4;a+=6) for(let b=y+5;b<180;b+=9)
        if(roll()>.62) rect(c,a,b,3,4,roll()>.67?tint+'b0':tint+'40');
      x+=w+4;
    }
  }
  zeroSkies.set(i,c.canvas);
  return c.canvas;
}
// 五種核心共用鋼製外框，中心的葉片、齒輪、法印和光環各自演動。
function zeroEmblem(c,k,x,y,t,size=1) {
  const tint=zeroCores[k][2];
  c.save();c.translate(x,y);c.scale(size,size);
  glow(c,0,0,23,tint+'97');
  for(let n=0;n<2;n++) {
    const r=14-n*2;
    poly(c,[[0,-r],[r,0],[0,r],[-r,0]],n?'#102038':tint);
  }
  if(k==='eye') {
    poly(c,[[-10,0],[-4,-5],[4,-5],[10,0],[4,5],[-4,5]],tint);
    rect(c,Math.sin(t)*3-2,-4,4,8,'#421e50');
  } else if(k==='leaf') {
    for(const d of [-1,1]) {
      poly(c,[[0,5],[d*8,-4],[d*3,-4],[0,0]],tint);
      line(c,0,7,d*4,-8,'#f3ffd8');
    }
  } else {
    for(let n=0;n<8;n++) {
      const a=t*.84+n*.7854,ox=Math.cos(a)*8,oy=Math.sin(a)*8;
      if(k==='rune') line(c,ox,oy,oy,-ox,tint);
      if(k==='fold') {
        line(c,ox,oy*.5,oy,-ox*.5,tint);
        line(c,oy*.5,ox,-ox*.5,oy,'#eee4ff');
      }
      if(k==='forge') rect(c,ox-1,oy-1,3,3,tint);
    }
    rect(c,-3,-3,6,6,tint);rect(c,-1,-2,2,3,'#fff');
  }
  c.restore();
}
export function zeroCabin(c,s,t) {
  const z=s.elevator.zero;
  if(!z || s.duel || s.hero.guild || s.floor.room!==-1) return;
  const tone=zeroCores[z.kind][2];
  for(const x of [9,195]) {
    rect(c,x,177,4,91,'#0b1724');
    for(let a=0;a<5;a++) rect(c,x,180+a*18,3,11,tone+'8c');
    rect(c,x,259-(t*24)%80,3,7,'#fbffff');
  }
  zeroEmblem(c,z.kind,29,187,t,.86);
  for(let i=0;i<zeroTier(z);i++) rect(c,23+i*5,201,3,2,tone);
}
function zeroCar(c,x,y,tint,label,open) {
  c.save();c.translate(x,y);
  for(const d of [-39,-35,34,38]) rect(c,d,-228,2,138,'#0a142a');
  rect(c,-49,-115,98,113,'#080f24');rect(c,-53,-108,106,103,'#435673');
  rect(c,-48,-105,96,100,'#111f36');rect(c,-42,-89,84,84,tint+'77');
  rect(c,-24,-112,48,19,'#101932');textAt(c,label,0,-103,12,tint);
  for(const d of [-1,1]) {
    c.save();c.scale(d,1);
    const gap=open?20:1;
    rect(c,gap,-89,41-gap,85,'#3a5265');rect(c,gap+1,-87,39-gap,80,'#20324a');
    rect(c,gap+2,-82,2,74,'#65748b');
    for(let n=0;n<3;n++) rect(c,gap+6,-25+n*4,28-gap,2,'#111e31');
    rect(c,gap+6,-72,27-gap,29,tint+'aa');rect(c,gap+8,-71,23-gap,20,'#142332');
    rect(c,45,-91,2,76,tint);rect(c,49,-83,3,58,'#72829a');
    rect(c,33,-111,8,4,'#ffbb66');glow(c,38,-109,11,'#ffa64788');
    c.restore();
  }
  rect(c,-54,-6,108,6,'#061225');rect(c,-53,-5,106,2,tint);
  for(let n=0;n<8;n++) rect(c,-42+n*12,0,7,4,'#2e435c');
  glow(c,0,-84,54,tint+'50',.33);
  c.restore();
}
export function paintZeroBanner(canvas,index,k,t,docked) {
  const c=canvas.getContext('2d'),i=Math.min(5,index),tint=zeroJobs[i].tone;
  c.imageSmoothingEnabled=false;
  c.drawImage(zeroSky(i),0,9,608,158,0,0,608,158);
  for(let n=0;n<5;n++) {
    const x=262+n*85;
    rect(c,x,0,4,158,'#071828');rect(c,x+4,0,1,158,'#71829c');
    rect(c,x,Math.floor((t*62+n*33)%180)-15,4,13,tint);
  }
  zeroCar(c,386,156+Math.sin(t)*3,'#79cdff','07',docked);
  zeroCar(c,520,134+Math.cos(t*1.6)*3,k?zeroCores[k][2]:tint,'00',false);
  if(k) zeroEmblem(c,k,520,90+Math.cos(t*1.6)*3,t,1.5);
  if(docked) visitorSprite(c,'survivor',386,148+Math.sin(t)*3,t,512);
  for(let n=0;n<32;n++) rect(c,250+n*71%360,158-(n*11+t*32)%160,2,3,tint);
}
function zeroStreet(c,i,cam,w,t,tint) {
  c.drawImage(zeroSky(i),-cam*.38,0);
  c.save();c.translate(-cam,0);
  for(let n=0;n<11;n++) {
    const x=18+n*120;
    if(x<cam-145 || x>cam+w+40) continue;
    if(i===1) {
      rect(c,x-26,109,126,65,'#344057');rect(c,x-26,148,126,5,tint);
      for(let b=0;b<4;b++) {
        rect(c,x+b*30-19,119,24,23,'#13263a');
        rect(c,x+b*30-17,121,20,17,'#277a83');rect(c,x+b*30-15,125,14,1,'#76c5bd');
      }
    }
    for(const a of [0,9]) rect(c,x+a,0,3,190,'#0b1930');
    for(let a=0;a<190;a+=22) line(c,x,a,x+9,a+10,'#283b50',2);
    rect(c,x-7,184,27,6,'#24314b');
    for(let d=0;d<120;d+=2) {
      const y=29+Math.sin(d*Math.PI/120)*15;
      rect(c,x+d,y,3,2,'#101626');
      if(d%30===0) {
        const lantern=i===2;
        rect(c,x+d,y,1,9,'#23243a');
        rect(c,x+d-2,y+7,5,lantern?17:5,tint);
        if(lantern) rect(c,x+d-5,y+10,11,10,'#ff6672');
        glow(c,x+d,y+10,lantern?23:10,tint+'86');
      }
    }
    if(i===4) for(let b=0;b<7;b++) rect(c,x+b*17,(b*47+n*11+t*21)%164,24,2,tint+'46');
    if(i===0 && n%3===1) {
      c.save();c.translate(x+49,184);c.rotate(.22);
      zeroCar(c,0,0,'#bc6559','×',false);c.restore();
    }
    if(i===5) {
      line(c,x+11,84,x+48,48,'#192742',5);
      line(c,x+120,84,x+80,48,'#192742',5);
    }
  }
  if(i===3) for(let n=0;n<87;n++) {
    const y=(t*145+n*25)%195;
    rect(c,cam+(n*37)%w,y,1,6,'#adf7ff87');
  }
  rect(c,0,190,zeroWidth,34,'#0b1427');
  for(let x=0;x<zeroWidth;x+=44) {
    rect(c,x,190,43,3,'#8295ae');rect(c,x+1,194,39,6,'#364560');
    rect(c,x+4,195,12,2,tint);
    line(c,x,218,x+19,202,'#263349',4);line(c,x+40,218,x+19,202,'#263349',4);
  }
  rect(c,0,217,zeroWidth,2,'#4b6680');
  c.restore();
}
export function paintZeroRun(canvas,r,p,t) {
  const w=canvas.width,j=zeroJobs[r.index],c=canvas.getContext('2d'),tint=j.tone;
  const cam=Math.round(Math.max(0,Math.min(zeroWidth-w,r.x-w*.45)));
  c.imageSmoothingEnabled=false;
  zeroStreet(c,r.index,cam,w,t,tint);
  c.save();c.translate(-cam,0);
  zeroCar(c,71,190,tint,'00',true);
  zeroCar(c,1129,190,tint,'07',true);
  if(r.allied) visitorSprite(c,'merchant',1092,190,t,r.x);
  for(const x of j.waves) {
    const hot=hotRail(r,x);
    rect(c,x-20,188,40,5,hot?'#ff7048':'#52e8c4');
    if(hot) {
      glow(c,x,182,34,'#ff713ca5');
      for(let a=-17;a<17;a+=5) line(c,x+a,186,x+a+4,170+Math.sin(t*35+a)*9,'#ffd979',2);
    }
  }
  for(const [n,[x]] of j.stops.entries()) {
    const active=n===r.step,lit=n<r.step,color=active?tint:lit?'#98ffad':'#657496';
    rect(c,x-11,158,22,32,'#0b1526');rect(c,x-8,160,16,14,color);rect(c,x-6,162,12,7,'#14354c');
    rect(c,x-6,179,5,2,color);rect(c,x+2,179,5,2,color);
    if(active) {
      glow(c,x,139,40,tint+'aa',1.75);
      rect(c,x-21,101,42,89,tint+'21');rect(c,x-21,101,2,89,tint);rect(c,x+19,101,2,89,tint);
      const y=88+Math.sin(t*4)*3;
      poly(c,[[x-8,y],[x+8,y],[x,y+8]],'#fff4c8');
    }
    textAt(c,lit?'✓':String(n+1),x,115,15,color);
  }
  for(const m of r.enemies) foe(c,m,t);
  c.save();
  if(r.immune>0 && Math.floor(t*12)%2) c.globalAlpha=.5;
  hero(c,{...p,x:r.x,y:r.y,dir:r.dir,grounded:!r.vy,swing:r.pulse,hurt:0,carry:null},t,false,Math.sin(r.walk),r.walking?1:0);
  c.restore();
  zeroEmblem(c,r.kind,r.x-24*r.dir,r.y-68+Math.sin(t*4)*3,t,.62);
  if(r.ray) line(c,r.x-24*r.dir,r.y-68,r.ray.x,159,'#ffed9c',2);
  if(r.pulse>.08) {
    const f=1-(r.pulse-.08)*4;
    c.globalAlpha=Math.min(1,r.pulse*4);
    const dx=(r.kind==='rune'?155:111)*f;
    for(const d of [-1,1]) {
      glow(c,r.x+d*dx,r.y-22,20,tint+'aa',1.4);
      for(let y=-25;y<25;y++) rect(c,r.x+d*(dx-y*y/40),r.y-23+y,3,2,tint);
    }
    c.globalAlpha=1;
  }
  if(r.index===3) {
    const h=9+(r.bent?0:Math.min(1,r.age/35)*67);
    rect(c,cam,224-h,w,h,'#389fd988');
    for(let x=0;x<w;x+=4) rect(c,x+cam,224-h+Math.sin(t*4+x/17)*3,4,2,'#9ae9fc');
  }
  c.restore();
}
