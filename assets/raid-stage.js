import { BASE } from '../src/data.js';
import { clockCenter } from '../src/raid-data.js';
import { raidRooms } from '../src/raid-rooms.js';
import { surface, fade, rect, glow, seed } from './paint.js';

// 各房間的地面材質、邊條與燈色。保留腳下的亮邊作為跳躍落點。
const raidFloors=[
  ['#443250','#ca8745'],['#393541','#e3984a'],['#115075','#6ceef1'],
  ['#632337','#ffbd75'],['#502534','#ff7134'],['#466080','#bcf6ff'],
  ['#68618d','#ffdd91'],['#391e4a','#ebb679'],['#332953','#c79cfe'],
  ['#1b3649','#6fe3cf']
];

function raidApron(c,n,world) {
  const [base,edge]=raidFloors[n],y=BASE+13;
  const accent=n===9 && world?['','#ff9258','#a5a1ff'][world]:raidRooms[n].color;
  const rng=seed(398+n*39+world);
  const tile=(x,v,w,h,color)=>rect(c,x,y+v,w,h,color);
  fade(c,0,y,1440,85,base,'#060815');
  for(let i=-12;i<=12;i++) {
    const x=clockCenter+i*64-32;
    tile(x,3,64,2,'#050918');tile(x,6,1,80,'#03081e');
    tile(x+1,6,1,80,edge+'52');tile(x+4,8,57,1,edge+'7a');
    if(n===7) {
      for(let k=0;k<4;k++) {
        tile(x+k*16+1,4,14,19,'#d2b9aa');tile(x+k*16+2,4,12,15,'#fff0da');
        if((4*i+k+98)%7!==2 && (4*i+k+98)%7!==6) tile(x+k*16+12,4,7,12,'#160e24');
      }
    } else if(n===5 || n===2) {
      for(let j=0;j<16;j++) {
        const len=4+Math.floor(rng()*25);
        tile(x+j*4,4,4,len,edge+'57');tile(x+j*4,4,1,len,accent+'95');
      }
    } else if([1,4,9].includes(n)) {
      for(const a of [5,54]) {
        tile(x+a,11,4,4,'#060d1b');tile(x+a,11,3,2,'#d3d6d7');
      }
      tile(x+14,10,36,11,'#0a0a16');
      for(let k=0;k<6;k++) tile(x+16+k*6,12,3,6,accent+(i%3?'72':'e5'));
      if(n===1) for(let j=0;j<8;j++) tile(x+8-j,25+j,32,1,edge+'83');
    } else {
      for(const s of [-1,1]) for(let j=0;j<10;j++) {
        tile(x+32+s*j,7+j,2,2,edge);tile(x+32+s*j,27-j,2,2,edge);
      }
      tile(x+30,15,6,5,accent);tile(x+31,15,3,2,'#fff4d7');
      tile(x+4,16,16,1,edge);tile(x+46,16,15,1,edge);
    }
    tile(x+1,35,62,2,edge+'5b');tile(x,38,64,3,'#08091a');
    if(i%2===0) glow(c,x+32,y+15,56,accent+'53',.47);
  }
  for(let j=0;j<900;j++) tile(rng()*1440,3+rng()*69,1+rng()*5,1,rng()>.5?'#ffffff13':'#03082338');
  tile(0,0,1440,1,edge);tile(0,1,1440,2,base);tile(0,3,1440,1,'#090815');
  fade(c,0,y+6,1440,76,'#05072111','#030616ef');
}

export function raidIllustration(img,n,world) {
  const c=surface(1440,360);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  // 長寬比不變，兩側向外延展供超寬螢幕與撿裝鏡頭使用。
  const w=750,h=BASE+14,x=clockCenter-w/2;
  c.drawImage(img,x,0,w,h);
  c.save();c.scale(-1,1);
  c.drawImage(img,-x,0,w,h);c.drawImage(img,-x-2*w,0,w,h);
  c.restore();
  fade(c,0,0,1440,BASE,'#03051c85','#070c2366');
  fade(c,0,BASE-38,1440,51,'#03061200','#08081890');
  const vignette=c.createLinearGradient(0,0,1440,0);
  for(const [p,alpha] of [[0,'fc'],[.2,'a0'],[.39,'00'],[.61,'00'],[.8,'a0'],[1,'fc']]) {
    vignette.addColorStop(p,'#040418'+alpha);
  }
  rect(c,0,0,1440,h,vignette);
  raidApron(c,n,world);
  return c.canvas;
}
