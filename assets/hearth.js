import { rect, glow, line } from './paint.js';

// 爐火僅反映庫存火力，畫面更新不推進遊戲時間。
export function drawHearth(c,lit,t,clear=true) {
  if(clear) c.clearRect(0,0,100,72);
  const box=(x,y,w,h,color)=>rect(c,x,y,w,h,color);
  box(12,63,76,5,'#080f1a');
  box(20,12,60,48,'#222333');
  for(let i=0;i<6;i++) for(let j=0;j<4;j++) {
    const x=21+15*j,y=13+8*i;
    box(x,y,14,7,['#754740','#925846','#814d42'][(j+i)%3]);
    box(x,y,14,1,'#bf8060');
  }
  box(13,7,75,7,'#4c3032');box(13,6,75,5,'#bb7846');box(13,6,75,2,'#f0b26d');
  box(32,25,36,37,'#d09965');box(29,29,42,33,'#9e6851');
  box(32,31,36,30,'#171422');box(36,27,28,7,'#171422');
  box(15,60,70,5,'#675259');box(15,59,70,2,'#d59e73');
  if(lit) {
    glow(c,50,49,36,'#fa701f99');
    for(let i=0;i<5;i++) {
      const x=40+i*5,h=Math.round(10+(2-Math.abs(i-2))*5+3*Math.sin(t*7+i*3));
      for(let j=0;j<h;j+=2) {
        const w=Math.ceil(5*(1-j/h));
        box(x-w+Math.sin(t*6+j*.3)*2,54-j,w*2,2,j>h*.68?'#ff6027':j>h*.3?'#ffab2b':'#ffea85');
      }
    }
    for(let i=0;i<4;i++) box(40+6*i+Math.sin(t*4+i)*2,46-(t*12+i*4)%16,1,2,'#ffd86a');
  }
  for(const d of [-1,1]) {
    line(c,50+d*11,51,50-d*8,55,'#502d23',4);
    line(c,50+d*11,51,50-d*8,55,lit?'#f18a32':'#966345',1);
  }
  box(37,0,26,5,'#455769');box(34,0,32,2,'#a3c2c4');
}
