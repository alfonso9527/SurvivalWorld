import { rect, line, glow, poly, fade, textAt, seed, surface } from './paint.js';
import { metroLandmarks } from './metro-landmarks.js';
import { hero } from './actors.js';
import { makeLook, outfits } from '../src/fashion.js';
import { metroZone, metroBoss, metroNames, metroSquad, metroGate } from '../src/metro.js';
import { adamId, adamHP } from '../src/adam-data.js';
import { paintAdam, adamWarning } from './adam.js';

const metroColors=['#5bddbf','#ffa26a','#f37571','#8bb4fa','#b1eafa','#ebbd65','#9bdc61','#2ccfc4','#e976ab','#dc6c8e','#ff664a'];
const metroInk='#0b1123';
let metroStreet,metroIndex=-1;
function ruinedBlocks(z) {
  const i=z.sector,accent=metroColors[i],c=surface(3000,360),r=seed(167+i*171);
  for(let j=0;j<25;j++) {
    const x=j*126-13,y=80+Math.floor(r()*109);
    const w=68+r()*61;
    rect(c,x,y,w,264-y,'#171932');
    for(let u=0;u<8;u++) {
      const h=8+r()*21;
      rect(c,x+u*w/8,y-h,w/8+1,h+1,'#171932');
      if(r()<.37) rect(c,x+u*w/8+4,y-h-14,2,24,'#171932');
    }
    for(let k=y+8;k<247;k+=20) {
      rect(c,x,k-5,w,2,'#282540');
      for(let v=6;v<w-8;v+=12) {
        rect(c,x+v,k,7,11,r()<.22?accent+'81':'#0d1024');
        rect(c,x+v,k,7,2,'#3d3650');
      }
    }
    if(j%2) {
      rect(c,x-3,y-59,7,116,metroInk);rect(c,x-1,y-57,2,83,'#b26366');
      rect(c,x-18,y-42,38,5,metroInk);rect(c,x-1,y-60,4,5,accent);
      for(let k=0;k<4;k++) {
        c.strokeStyle=metroInk;c.lineWidth=k===2?2:1;c.beginPath();c.moveTo(x-6,y-40+k*5);
        c.quadraticCurveTo(x+123,y+65+k*5,x+256,107+k*7);c.stroke();
      }
    }
  }
  const labels=['避難所','公寓','商店','南站','急診','禁行','毒區','研究所','孵化','隔離','原點'];
  for(let x=260;x<2850;x+=477) {
    rect(c,x,164,225,100,metroInk);
    rect(c,x-6,161,234,4,accent+'70');rect(c,x+7,171,208,85,'#27253b');
    for(let k=0;k<6;k++) {
      rect(c,x+16+k*32,180,26,69,'#0a1124');
      for(let j=0;j<4;j++) rect(c,x+18+k*32,184+j*16,22,13,r()<.28?accent+'55':'#1b1b32');
    }
    rect(c,x+10,147,81,27,metroInk);rect(c,x+12,148,77,2,accent);
    textAt(c,labels[i],x+51,161,13,accent);
    for(let j=0;j<6;j++) {
      const u=x+305+j*20;
      rect(c,u,214,5,50,metroInk);line(c,u,215,u+21,242,metroInk);line(c,u,242,u+21,215,metroInk);
    }
    rect(c,x+302,211,111,4,metroInk);
  }
  if(i===3 || i===7 || i===9) {
    for(let x=300;x<2650;x+=203) {
      rect(c,x,60,13,204,metroInk);rect(c,x+3,60,2,201,accent+'88');
      line(c,x,130,x+68,64,metroInk,7);rect(c,x,48,205,20,metroInk);
      rect(c,x+58,68,70,4,accent);glow(c,x+94,73,85,accent+'70');
    }
  }
  if(i<10) metroLandmarks(c,i,accent);
  if(i>=8) for(let j=0;j<85;j++) {
    const x=300+r()*2100,y=218-r()*91;
    poly(c,[[x-26,264],[x-16,229],[x+4,y],[x+6,y+41],[x+18,264]],'#301832');
    line(c,x-14,264,x+4,y+9,accent+'5f',3);glow(c,x,y+31,15,accent+'77');
  }
  if(i===10) {
    for(const x of [421,586,1245,1410]) {
      rect(c,x,12,62,252,metroInk);rect(c,x+5,15,52,242,'#392239');
      for(let k=0;k<11;k++) {
        rect(c,x-4,k*22+9,68,6,'#16182d');
        rect(c,x+11,k*22+16,4,16,'#ca4a43');rect(c,x+46,k*22+16,3,16,'#ef7560');
      }
      rect(c,x+18,28,25,117,'#160f22');
      textAt(c,'Ω',x+31,48,20,'#ffa289');
      for(let j=0;j<4;j++) textAt(c,'病毒原點'[j],x+31,71+j*18,12,'#ff9466');
    }
    for(let n=0;n<3;n++) {
      const radius=156-n*13;
      c.strokeStyle=n===1?'#fe7359aa':'#150f25';c.lineWidth=n===1?3:9;
      c.beginPath();c.arc(941,180,radius,0,Math.PI*2);c.stroke();
    }
    for(let j=0;j<52;j++) {
      const a=j*.121;
      line(c,941+132*Math.sin(a),180+132*Math.cos(a),941+151*Math.sin(a),180+151*Math.cos(a),j%4?'#853241':'#ffb064',3);
    }
    glow(c,941,170,171,'#f94430ba');
  }
  rect(c,0,264,3000,96,metroInk);
  for(let x=0;x<3000;x+=44) {
    rect(c,x,264,43,9,'#5c4960');rect(c,x,264,43,2,accent);
    rect(c,x+1,275,41,6,'#282a42');rect(c,x+3,289,37,39,'#201d35');
    line(c,x,310,x+38,287,'#32304c',5);
    for(let j=0;j<3;j++) line(c,x+j*14,277,x+j*14+5,271,j===0?accent:'#392736',5);
    if(r()<.64) rect(c,x,261,3+r()*13,3,metroInk);
  }
  return c.canvas;
}
function metroSign(c,x,y,label,accent) {
  const w=label.length*11+18;
  rect(c,x-w/2,y-10,w,20,metroInk);rect(c,x-w/2,y-10,w,2,accent);
  textAt(c,label,x,y+1,10,accent);
}
export function metroArch(c,x,t) {
  for(let n=0;n<3;n++) {
    const y=185+n*4;
    rect(c,x-22+n*4,y,44-n*8,264-y,n===1?'#8476cc':metroInk);
  }
  glow(c,x,226,54,'#8845ffb3');
  for(let j=0;j<12;j++) rect(c,x+Math.cos(j*11+t)*13,258-(j*23+22*t)%60,2,3,'#f9dbff');
  metroSign(c,x,147,'外界之門','#f5c3ff');
}
export function metroScene(c,s,t,cam,w) {
  const z=metroZone(s.floor),i=z.sector,accent=metroColors[i],b=s.elevator.metropolis;
  if(metroIndex!==i) {metroIndex=i;metroStreet=ruinedBlocks(z);}
  fade(c,cam,-40,w+2,300,'#101736',accent);
  const moon=i===10?941:cam+w*.68-(cam%140)*.2;
  glow(c,moon,100,132,accent+'bc');
  for(let k=-43;k<=43;k++) {
    const half=Math.sqrt(1850-k*k);
    rect(c,moon-half,94+k,2*half,1,i===10?'#ff956a':'#ffdaad');
    if(k%11===3) rect(c,moon-half-15,94+k,2*half+29,2,'#481b3b77');
  }
  for(let j=0;j<18;j++) {
    const x=cam+(j*89+1400-Math.round(cam*.4))%(w+72)-60;
    const y=120+45*Math.sin(j*133);
    rect(c,x,y,64,256-y,'#2221408a');
    rect(c,x+6,y-22,3,30,'#26143286');
  }
  c.drawImage(metroStreet,0,0);
  for(let j=0;j<47;j++) {
    const x=cam+(j*71+t*(9+j%7))%w,y=264-(j*39+t*(13+j%6))%224;
    rect(c,x,y,2,j%3+1,j%3?accent:'#ffcf81');
  }
  if(i>0) metroSign(c,z.left+70,194,'◀ '+metroNames[i-1],accent);
  if(i<10) metroSign(c,z.right-75,194,metroNames[i+1]+' ▶',accent);
  if(!i) {
    metroArch(c,624,t);
    metroSign(c,925,125,'倖存者營地 · 右行探索',accent);
    for(let j=0;j<3;j++) hero(c,{x:794+j*85,y:264,dir:-1,look:makeLook(outfits[2+j].id),wear:{},color:j,grounded:true,swing:0},t,false,0,0);
  }
  if(i!==10) return;
  const m=metroBoss(z);
  if(m?.cast) adamWarning(c,m.cast,z);
  if(m?.impact) adamWarning(c,m.impact,z,true);
  for(const [j,o] of z.squad.entries()) {
    if(!b.bots[j] || !m) continue;
    c.save();c.globalAlpha=.78;
    hero(c,{x:o.x,y:264,dir:m.x>o.x?1:-1,look:makeLook(outfits[j+1].id),wear:{},color:j+1,grounded:true,swing:0},t,false,0,0);
    textAt(c,'AI '+metroSquad[j],o.x,194-j%2*12,9,'#97f7ff');c.restore();
    if(z.volley>1.45 && z.active) line(c,o.x,230,m.x,m.y-70,'#9cffe0',2);
  }
  const soul=s.hero.legion?.souls.find(v=>v.d.id===adamId);
  if(soul) {
    c.save();c.globalAlpha=.69;
    paintAdam(c,soul.x,264,-1,adamHP,t,null,null,true,false,.54);
    c.restore();metroSign(c,soul.x,129,'亞當殘魂 · '+(3-soul.tries)+' 次','#95faff');
  }
}
export function metroOath(c,p,t) {
  const fx=p.legion && metroVow.get(p.legion);
  if(!fx) return;
  const age=(performance.now()-fx)/1000;
  if(age>2.5) return;
  c.save();c.globalAlpha=Math.min(1,(2.5-age)*2);
  const x=p.x+95*p.dir;
  rect(c,p.x-1200,-300,2400,700,'#02051999');
  for(let j=0;j<6;j++) {
    const a=x+Math.sin(Math.floor(age*13)+j)*49;
    line(c,x,255,a,118,'#68cbff',2);line(c,a,118,x+j*22-70,-30,'#315ed9',3);
  }
  paintAdam(c,x,264,-p.dir,adamHP,t,null,null,true,false,Math.min(1,age));
  metroSign(c,p.x,97,'臣服吧，亡靈！','#bcfaff');c.restore();
}
export const metroVow=new WeakMap();
