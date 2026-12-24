import { practiceBlade } from './sword.js';
import { rect, line, poly } from './paint.js';
import { fabrics } from './fashion.js';

const trim='#171730';
export const hairDyes={
  fox:['#932c38','#e9623d','#ffb558'],moon:['#4c328d','#9173d5','#d0b5ff'],
  pilot:['#804336','#c27942','#ffd17a'],sprout:['#217767','#47bb92','#beffd4'],
  rabbit:['#b25286','#f298bd','#ffe0ec'],tide:['#2a528d','#609ad0','#acf0ff'],
};
function gem(c,x,y,size,outer,inner) {
  rect(c,x-size,y-size+1,2*size+1,2*size-1,outer);
  rect(c,x-size+1,y-size,2*size-1,2*size+1,outer);
  rect(c,x-size+1,y-size+1,2*size-1,2*size-1,inner);
  rect(c,x-size+1,y-size+1,Math.max(1,size-1),1,'#fffbed');
}
// 髮尾先於頭部繪製，髮束顏色與瀏海共用。
export function ponytail(c,id,t,stride) {
  if(!hairDyes[id]) return;
  const [dark,mid,light]=hairDyes[id];
  const swing=Math.round(Math.sin(5*t)*(1+stride));
  if(id==='fox' || id==='sprout') {
    for(const dir of id==='fox'?[-1]:[-1,1]) {
      for(let j=0;j<4;j++) {
        const x=dir*(16+j)+(j%2-1)*2-j*stride,y=-31+j*5+swing;
        gem(c,x,y,4,trim,dark);
        rect(c,x-2,y-2,4,4,mid);rect(c,x-2,y-2,3,1,light);
      }
      gem(c,dir*19-2-stride*3,-13+swing,2,trim,'#ffd46a');
    }
  } else if(id==='rabbit') {
    for(const x of [-20,20]) {
      gem(c,x,-43+swing,7,trim,dark);gem(c,x,-45+swing,5,mid,light);
      gem(c,x,-36+swing,3,trim,'#70eaed');
    }
  } else if(id==='pilot') {
    for(let j=0;j<3;j++) poly(c,[[-14,-39+j*4],[-26,-33+j*4],[-12,-29+j*4]],j%2?dark:mid);
  } else {
    const x=(id==='moon'?-23:-29)-stride*4;
    const y=(id==='moon'?-10:-17)+swing;
    poly(c,[[-9,-51],[-22,-47],[x,-30],[x-4,y],[x+3,y-3],[-12,y],[-6,-32]],trim);
    poly(c,[[-10,-49],[-21,-46],[x+2,-28],[x-2,y-3],[x+4,y-6],[-13,y-3],[-9,-32]],dark);
    line(c,-19,-43,x+1,y-8,mid,4);line(c,-18,-40,x+2,y-13,light,2);
    if(id==='tide') gem(c,-22,-40,4,trim,'#ffb947');
  }
}
// 臉飾使用頭部局部座標。眼鏡中央留空以保留眨眼。
export function facePiece(c,id) {
  if(id==='fox') {
    for(const dir of [-1,1]) for(let j=0;j<2;j++) {
      const x=30+dir*12;
      line(c,x,33+j*2,x-dir*4,34+j*2,'#d83246');
    }
    rect(c,29,24,2,3,'#ba243b');rect(c,28,25,4,1,'#ea4858');
  } else if(id==='pilot'||id==='moon') {
    const rim=id==='pilot'?'#69394b':'#c57829';
    for(const x of id==='pilot'?[22,38]:[22]) {
      for(const d of [-1,1]) {
        rect(c,x-4,29+6*d,9,1,rim);rect(c,x+5*d,24,1,11,rim);
      }
      rect(c,x-3,23,5,1,'#ffe775');rect(c,x-5,26,1,3,'#fffacc');
    }
    if(id==='pilot') {rect(c,27,27,7,2,rim);rect(c,12,26,5,2,rim);}
    else {line(c,17,31,14,36,'#e99130');gem(c,14,36,2,'#764270','#ffda63');}
  } else if(id==='sprout') {
    poly(c,[[16,25],[9,24],[9,19],[14,20],[17,16],[21,17],[20,21]],'#19503c');
    line(c,12,21,14,23,'#8eed52',2);line(c,17,21,19,18,'#b6ff67',2);
    gem(c,16,24,2,'#c55726','#ffdf60');
  } else if(id==='rabbit') {
    for(const x of [18,40]) {
      rect(c,x-2,33,2,2,'#ff3769');rect(c,x+1,33,2,2,'#ff3769');
      rect(c,x-1,34,3,2,'#ff5583');rect(c,x,36,1,1,'#e23864');
    }
  } else if(id==='tide') {
    line(c,12,23,34,32,trim,2);gem(c,22,29,6,trim,'#2d4669');
    rect(c,21,26,2,6,'#ffbd51');rect(c,19,28,6,2,'#ffdf78');
  }
}
// 武器以握柄為原點朝右繪製，待機與揮擊共用同一款外觀。
export function handWeapon(c,id) {
  if(id==='practiceBlade') return practiceBlade(c);
  const f=fabrics[id]||fabrics.pilot;
  const shaft=(color,shine)=>{
    rect(c,-4,-3,34,6,trim);rect(c,-3,-2,32,4,color);rect(c,-2,-2,30,1,shine);
    gem(c,-4,0,3,trim,shine);
  };
  shaft(f.d,f.b);
  if(id==='fox') {
    poly(c,[[9,0],[25,-13],[32,-8],[35,0],[32,8],[25,13]],trim);
    poly(c,[[11,0],[25,-11],[31,-7],[33,0],[31,7],[25,11]],f.m);
    for(const y of [-8,-4,0,4,8]) line(c,12,0,30-Math.abs(y)/2,y,f.l,2);
    gem(c,21,0,3,f.d,f.b);
  } else if(id==='moon') {
    poly(c,[[33,-10],[25,-10],[19,-5],[19,5],[25,10],[33,10],[27,4],[26,-3]],trim);
    poly(c,[[30,-9],[23,-6],[20,0],[23,6],[30,9],[25,3],[25,-3]],f.b);
    gem(c,31,0,3,f.d,f.l);rect(c,30,-5,2,10,f.h);rect(c,27,-1,8,2,f.h);
  } else if(id==='pilot'||id==='hammer') {
    rect(c,20,-11,13,22,trim);rect(c,22,-10,9,20,id==='hammer'?'#607b96':f.m);
    for(const y of [-11,7]) {
      rect(c,19,y,15,5,trim);rect(c,20,y+1,13,3,id==='hammer'?'#c4d7e4':f.l);
    }
    gem(c,26,0,4,trim,id==='hammer'?'#ffe277':f.a);
    if(id==='pilot') gem(c,26,0,2,f.a,f.b);
  } else if(id==='sprout') {
    for(const [x,y] of [[21,0],[26,5],[26,-5],[31,0]]) gem(c,x,y,5,trim,'#fff1b1');
    gem(c,26,0,4,'#ac4f28','#ffaf38');
    line(c,14,-1,11,-7,f.d,4);line(c,14,0,12,-6,f.l,2);
  } else if(id==='rabbit') {
    for(const y of [-6,0,6]) line(c,27,-1,34,y,'#218255',3);
    poly(c,[[3,0],[25,-7],[30,-4],[30,4],[25,7]],trim);
    poly(c,[[6,0],[25,-6],[29,-3],[29,3],[25,6]],'#ff813d');
    line(c,14,-1,25,-4,'#ffd66c',2);
    for(const x of [15,21,26]) rect(c,x,1,2,2,'#cc4934');
  } else {
    rect(c,5,-7,4,15,trim);rect(c,6,-6,2,13,'#ffcc50');
    poly(c,[[9,-4],[29,-4],[36,0],[29,4],[9,4]],trim);
    poly(c,[[9,-3],[29,-3],[34,0],[29,3],[9,3]],id==='tide'?f.l:'#97b2d2');
    rect(c,9,-2,20,2,'#fffde7');
    if(id==='tide') for(const d of [-1,1]) {
      line(c,28,0,25,d*7,trim,4);line(c,25,d*7,21,d*5,trim,4);
      line(c,29,0,26,d*7,f.b,2);line(c,26,d*7,22,d*5,f.b,2);
    }
  }
}
