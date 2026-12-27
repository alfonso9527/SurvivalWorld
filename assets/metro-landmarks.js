import { rect, line, glow, poly, textAt } from './paint.js';

const night='#0b1021',steel='#404157';
// 街道地標只繪入背景，避免廢車和管線形成看不見的碰撞牆。
export function metroLandmarks(c,i,accent) {
  for(let x=509;x<2380;x+=477) {
    if(i===1) {
      for(let j=0;j<3;j++) {
        const y=121+j*46;
        rect(c,x+8,y,95,4,night);rect(c,x+13,y+4,5,46,night);
        line(c,x+16,y+44,x+95,y+4,night,5);
        for(let k=1;k<8;k++) rect(c,x+11+k*11,y+30,2,15,steel);
        line(c,x+13,y+30,x+103,y+30,steel,2);
      }
      line(c,x+13,121,x+109,163,accent+'a0');
      for(let j=0;j<4;j++) rect(c,x+31+j*16,130+j*7,12,13+j%2*8,j%2?'#623742':'#555374');
    }
    if(i===2 || i===0) {
      poly(c,[[x-22,204],[x+41,153],[x+135,170],[x+152,204]],'#181b30');
      for(let j=0;j<9;j++) {
        const col=j%2?'#34384b':i?'#873b49':'#26605e',u=x-18+j*19;
        poly(c,[[u,200],[x+42+j*10,157+j*2],[x+52+j*10,159+j*2],[u+19,200]],col);
        rect(c,u,201,19,6+j%2*4,col);
      }
      for(const k of [0,113]) rect(c,x+k,204,6,60,night);
      rect(c,x-11,233,144,28,'#252030');rect(c,x-13,230,149,5,steel);
      for(let j=0;j<6;j++) rect(c,x+j*17,219+j%2*3,13,11,j%2?'#605350':'#72464a');
    }
    if(i===3) {
      c.save();c.translate(x-127,183);c.rotate(.055);
      rect(c,0,0,299,76,night);rect(c,4,4,291,62,'#384760');
      rect(c,4,37,291,8,'#244d69');rect(c,4,41,291,2,accent+'a0');
      for(let j=0;j<8;j++) {
        const u=10+j*35,door=j===2 || j===5;
        rect(c,u,9,30,door?56:25,night);rect(c,u+3,11,24,19,'#1f2a41');
        line(c,u+5,22,u+17,12,steel,2);
        if(door) rect(c,u+14,9,2,56,steel);
      }
      c.restore();
    }
    if(i===4 || i===5) {
      const body=i===4?'#625668':'#414a42';
      rect(c,x-32,184,131,65,night);rect(c,x-29,187,125,55,body);
      poly(c,[[x+99,196],[x+138,196],[x+160,221],[x+160,247],[x+99,247]],night);
      rect(c,x+105,201,28,17,'#2a3043');rect(c,x+103,222,53,16,body);
      for(const off of [-7,64,120]) {
        rect(c,x+off-13,239,27,21,night);rect(c,x+off-9,235,19,29,night);
        rect(c,x+off-6,244,12,11,steel);rect(c,x+off-3,247,6,6,night);
      }
      if(i===4) {
        rect(c,x+23,192,12,39,'#b3334b');rect(c,x+9,206,40,12,'#b3334b');
        rect(c,x+98,188,21,7,accent);glow(c,x+107,192,32,'#73b7ff94');
      } else {
        for(let j=0;j<10;j++) rect(c,x-23+j*12,189,3,46,night);
        for(let j=0;j<6;j++) line(c,x+46+j*18,238,x+37+j*18,256,accent+'84',8);
      }
    }
    if(i>=6 && i<=9) {
      for(let j=0;j<3;j++) {
        const u=x-14+j*51,y=119+(j%2)*30;
        line(c,u+18,y,u+18,y-48,night,11);line(c,u+18,y-48,u+62,y-48,night,11);
        rect(c,u,y,38,264-y,night);rect(c,u+3,y+7,32,243-y,i===6?'#373e44':'#1c3042');
        rect(c,u+6,y+29,26,210-y,accent+'39');
        for(let k=0;k<4;k++) rect(c,u+10+k*5,207-Math.floor(Math.sin(k+u)*18),3,4,accent+'87');
        if(i===6) for(let k=0;k<5;k++) rect(c,u,y+17+k*19,38,3,night);
        else {
          glow(c,u+19,193,31,accent+'58');
          poly(c,[[u+10,193],[u+12,173],[u+22,165],[u+26,174],[u+21,199],[u+13,205]],'#16142c');
          rect(c,u+13,175,8,2,accent);rect(c,u+6,y+9,2,228-y,accent+'68');
        }
        rect(c,u-2,y,42,5,steel);textAt(c,'0'+(j+i),u+19,y+16,9,accent);
      }
    }
  }
}
