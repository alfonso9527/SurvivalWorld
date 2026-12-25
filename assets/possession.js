import { rect, line, glow } from './paint.js';

// 以紙娃娃腳底為原點。羽片、角冠和獸紋用同一組整數像素筆刷，跟隨轉向、起伏和施法。
const pactOutline='#171732';
const firePlume=['#832557','#e03c43','#ff7831','#ffdc75','#fffac2'];
const snowPlume=['#374685','#597dba','#98caff','#dcf6ff','#ffffff'];
const goldHorn=['#73374b','#bc6233','#efa740','#ffdf80','#fffbc0'];
function spiritPixels(c,x,y,rows,palette) {
  for(let j=0;j<rows.length;j++) {
    const row=rows[j];
    for(let i=0;i<row.length;i++) {
      const n=row[i];
      if(n!=='.') rect(c,x+i,y+j,1,1,n==='x'?pactOutline:palette[Number(n)]);
    }
  }
}
// 分層長翎。翼尖隨振翼時間分別抬起，攻擊時展翼。
function spiritPlume(c,x,y,dx,dy,width,ink) {
  for(let i=0;i<=dx;i++) {
    const t=i/dx;
    const h=Math.round(y+dy*t+Math.sin(t*Math.PI)*-5);
    const w=Math.round(width*Math.sin(Math.PI*t)**.72);
    rect(c,x+i,h-w-1,1,w*2+3,pactOutline);
    rect(c,x+i,h-w,1,w*2+1,ink[t>.85?2:0]);
    if(w) rect(c,x+i,h-w,1,Math.ceil(w*1.5),ink[t>.63?3:1]);
    if(w>1) rect(c,x+i,h-w,1,w,ink[t>.56?4:2]);
    if(t>.15&&t<.95) rect(c,x+i,h,1,1,ink[3]);
    if(w>2&&i%7===2) rect(c,x+i,h+1,1,w-1,ink[0]);
  }
}
function spiritWing(c,t,strike,white,flame) {
  const lift=Math.round(6*Math.sin(t*4.3)+strike*9);
  // 鶴的霜羽和鳳凰的金紅焰羽可以分別出現。
  if(white) for(let n=0;n<5;n++) spiritPlume(c,9,-24,48-n*5,-14+n*8-lift,5,snowPlume);
  if(flame) for(let n=0;n<4;n++) spiritPlume(c,10,-26,54-n*5,-40+n*8-lift,5,firePlume);
  for(let n=0;n<4;n++) spiritPlume(c,8,-24,30-n*4,-16+n*6-Math.round(lift*.5),4,!flame||n>1&&white?snowPlume:firePlume);
  if(flame) {
    for(let j=0;j<6;j++) {
      const progress=(t*1.05+j*.39)%1;
      const x=36+j*4+progress*7,y=-34-j*4-lift-progress*14;
      rect(c,x,y,2,2,progress<.65?'#ffcf57':'#ff7145');
      rect(c,x,y-2,1,2,'#ff9a49');
    }
  }
}
function spiritRibbon(c,t,stride) {
  // 七彩馬的鬃毛沿背部向後散成七縷。
  const colors=['#ff6776','#ffa741','#ffe57c','#6efbb8','#55e9f9','#7a92ff','#c091ff'];
  for(let j=6;j>=0;j--) for(let i=0;i<45-j;i++) {
    const x=-9-i-stride*i*.25,y=-22+Math.sin(t*5-i*.16+j*.1)*(2+i*.07)+i*.13+j*1.65;
    rect(c,x,y,2,i<36?3:1,colors[j]);
  }
}
function serpentTrain(c,t) {
  for(let i=62;i>0;i--) {
    const d=1-i/77,x=-5-i,y=-8+Math.sin(t*3+i*.14)*4-Math.max(0,i-40)*1.35;
    const w=Math.ceil(4*d);
    rect(c,x,y-w-1,2,w*2+3,pactOutline);
    rect(c,x,y-w,2,w*2+1,'#14516a');
    rect(c,x,y-w,2,w+1,i%6===1?'#a0ffe1':'#39c6a1');
    if(i>38 && i%5===2) rect(c,x,y-1,2,2,'#edffb4');
    if(w>=2) rect(c,x,y+w-1,2,1,'#edcf7a');
  }
}
export function possessionBack(c,p,t,bob,stride) {
  const ids=p.pack.possession.ids,has=n=>ids.includes(n);
  c.save();c.translate(0,-bob);
  glow(c,0,-31,59,'#4ef8df4a');
  if(has(3)) serpentTrain(c,t);
  if(has(4)) spiritRibbon(c,t,stride);
  for(const dir of [-1,1]) {
    c.save();c.scale(dir,1);
    if(has(2)||has(9)) spiritWing(c,t,Math.sin(Math.PI*Math.min(1,p.swing/.34)),has(2),has(9));
    // 夔牛的藍色雷角及分叉電弧。
    if(has(7)) {
      spiritPixels(c,18,-60,[
        '..........xx','.........x4x','........x43x','.......x432x','.....xx432x.',
        '...xx44321x.','xxx443321x..','x4332210x...','x22110xx....','x00xxx......'
      ],['#2d3c86','#355cd4','#308cff','#68eeff','#edffff']);
      const v=Math.round(2*Math.sin(20*t+dir));
      line(c,29,-56,35+v,-52,'#60bdff');line(c,35+v,-52,33,-50,'#f6fcff');
      line(c,33,-50,37-v,-47,'#60bdff');
    }
    c.restore();
  }
  c.restore();
}
function pactEar(c,dark) {
  spiritPixels(c,10,-69,[
    '...........xxx','.........xx32x','.......xx4321x','.....xx433211x','...xx43332010x',
    '..x44332x0010x','.x43332x52110x','x43322x55210x.','x3321x652110x.','x211x552110x..',
    'x110x52100x...','x00x1100xx....','.xx000xx......','...xxx........'
  ],dark?['#221839','#3a2c60','#56427d','#9c79ca','#dfceff','#fb456c','#ffb5b1']:
    ['#39578b','#729cd4','#bcdbec','#eefaff','#ffffff','#61e9ff','#affbff']);
}
function dragonAntler(c) {
  spiritPixels(c,3,-78,[
    '.............xx...','............x4x...','...........x43x...','......x....x32x...',
    '.....x4x..x431x...','.....x32x.x32x....','.....x432x431x..xx','......x43321x.xx4x',
    '.......x4321xx432x','........x3224331x.','...xx...x324321x..','..x43xxx43211xx...',
    '...x43343210x.....','....xx43210x......','....x43210x.......','...x43210x........',
    '..x43210x.........','.x43210x..........','x43210x...........','x210xx............'
  ],goldHorn);
}
function ramSpiral(c) {
  spiritPixels(c,17,-48,[
    '....xxxxxx....','..xx444433xx..','.x4433333321x.','x432111122210x','x3210xxx01210x',
    'x321x...x0110x','x321x.x3x.010x','x321x.x42x00x.','x3210x.321xx..','.x3210x221x...',
    '..x322211x....','...xx110x.....','.....xxx......'
  ],['#532538','#994b42','#df8d50','#ffc574','#fff3bd']);
}
export function possessionCrown(c,p,t,hx) {
  const ids=p.pack.possession.ids,has=n=>ids.includes(n);
  c.save();c.translate(hx,0);
  for(const dir of [-1,1]) {
    c.save();c.scale(dir,1);
    if(has(dir<0?0:1)) pactEar(c,dir<0);
    if(has(8)) ramSpiral(c);
    // 窮奇的虎斑和爪甲，保留臉部表情。
    if(has(5)) {
      for(let j=0;j<3;j++) {
        line(c,14+j,-24+j*3,10+j,-22+j*3,pactOutline,3);
        line(c,14+j,-24+j*3,10+j,-22+j*3,j===1?'#ff9044':'#ffda86',1);
      }
    }
    if(has(10)) dragonAntler(c);
    c.restore();
  }
  if(has(6)) {
    // 玉兔的月牙與雙耳垂飾。
    glow(c,0,-56,13,'#82ffea94');
    spiritPixels(c,-6,-64,[
      '.xx.....xx...','.x4x...x4x...','.x43x.x34x...','..x42x24x....','...x333x.....',
      '..x4x.x4x....','.x43x..xx....','x431x.....xx.','x431x.....x4x','x4321x...x43x',
      '.x4321xxx43x.','..x4433332x..','...xx443xx...','.....xxx.....'
    ],['#16416c','#198fa5','#44d9c3','#a2fce1','#fffeed']);
    rect(c,0,-51,2,3,'#ffdf6c');glow(c,1,-49,4+Math.sin(t*5),'#ffe998a0');
  }
  c.restore();
}
