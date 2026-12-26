import { hairDyes, facePiece } from './accessories.js';
import { rect, surface } from './paint.js';
import { fabrics, tailorHead } from './fashion.js';

// 角色頭部以腳底為原點，所有造型的下巴對齊。帽尖留白來自各款頭飾的第一列畫素。
export const chinHeight=21;
const hatInset={fox:8,moon:0,pilot:12,sprout:2,rabbit:0,tide:8};
export function dollHeight(hat) {
  return chinHeight+(Object.hasOwn(hatInset,hat)?60-hatInset[hat]:42);
}

// 以同一個帽尖位置推算搬運物底部與操控提示，不改變物件的放置判定。
export function dollLayout(hat,itemHeight=0) {
  const top=dollHeight(hat),scale=.75;
  const cargo=top+3;
  const hint=(itemHeight?cargo+Math.ceil(itemHeight*scale):top)+10;
  return {cargo,hint,scale};
}

// 每行以整數畫素填滿，斜邊保持階梯狀。只在建立頭部圖層時繪製。
function oval(c,x,y,rx,ry,color) {
  for(let j=-ry;j<=ry;j++) {
    const half=Math.floor((rx+.5)*Math.sqrt(1-(j/(ry+.5))**2));
    rect(c,x-half,y+j,2*half+1,1,color);
  }
}
function tuft(c,color,points) {
  const rows=points.map(p=>p[1]);
  for(let y=Math.min(...rows);y<Math.max(...rows);y++) {
    const cuts=[];
    for(let i=0;i<points.length;i++) {
      const [a,b]=points[i],[x2,y2]=points[(i+1)%points.length];
      if((b>y)!==(y2>y)) cuts.push(Math.round(a+(x2-a)*(y+.5-b)/(y2-b)));
    }
    cuts.sort((a,b)=>a-b);
    for(let i=0;i<cuts.length;i+=2) rect(c,cuts[i],y,cuts[i+1]-cuts[i],1,color);
  }
}
const ink='#211b36',defaultHair=['#9183ac','#d7d5ef','#fff9ef'];
function hood(c,v) {
  // 貓耳、兜帽滾邊與左邊的耳機。
  for(const flip of [false,true]) {
    c.save();
    if(flip) {c.translate(48,0);c.scale(-1,1);}
    tuft(c,ink,[[3,1],[6,0],[10,1],[21,10],[3,20],[2,8]]);
    tuft(c,v.o,[[5,2],[8,2],[18,10],[5,16],[4,8]]);
    tuft(c,v.h,[[5,2],[8,2],[16,9],[7,5],[5,11]]);
    tuft(c,v.u,[[7,6],[14,11],[7,15]]);
    tuft(c,'#ff9374',[[8,9],[13,12],[8,14]]);
    c.restore();
  }
  oval(c,23,22,23,18,ink);
  oval(c,23,22,21,16,v.r);
  oval(c,24,20,21,14,v.o);
  oval(c,25,18,19,11,v.y);
  oval(c,26,14,15,6,v.h);
  oval(c,26,17,16,7,v.y);
  rect(c,9,12,4,2,'#fff9ef');rect(c,7,14,2,2,v.h);rect(c,37,12,3,1,'#fff9ef');
  oval(c,26,26,20,14,ink);
}
function dollEye(c,x,closed,red) {
  const colors={k:ink,b:'#3b385b',i:'#21537a',t:'#2aadb7',a:'#76fce7',w:'#ffffff'};
  if(red) Object.assign(colors,{b:'#660535',i:'#ce003b',t:'#ff2344',a:'#ffb077'});
  const rows=closed?['.kk..kk','..kkkk.']:[
    '.kkkkk.','kkkkkkk','bwwkkkb','iwwkkki','ikkkkki','tikkkit','ttiiwat','baaaatb','.bbbbk.'
  ];
  rows.forEach((row,j)=>[...row].forEach((key,i)=>{
    if(colors[key]) rect(c,x+i,(closed?29:25)+j,1,1,colors[key]);
  }));
}
function dollFace(c,v,closed,[hairShade,silver,cream],red) {
  // 略偏向前方的圓臉、耳側碎髮與腮紅。
  oval(c,26,26,20,15,ink);
  oval(c,26,26,18,13,hairShade);
  oval(c,28,27,16,13,'#a45559');
  oval(c,29,28,15,11,'#ffb18d');
  oval(c,29,29,15,10,'#ffe0be');
  oval(c,30,30,14,9,'#ffeaca');
  for(const x of [18,41]) {
    oval(c,x,34,3,1,'#ff9d92');
    rect(c,x-1,34,1,1,'#ffddd0');rect(c,x+1,34,1,1,'#ffddd0');
  }
  for(const x of [19,35]) {
    if(!closed) oval(c,x+3,29,4,4,'#fffbf5');
    dollEye(c,x,closed,red);
  }
  if(!closed) {
    rect(c,18,25,3,1,ink);rect(c,40,25,3,1,ink);
    rect(c,21,28,1,1,'#f8fff8');rect(c,37,28,1,1,'#f8fff8');
  }
  rect(c,28,35,1,1,'#814052');rect(c,29,36,3,1,'#814052');rect(c,32,35,1,1,'#814052');

  // 銀白髮束依序蓋上額頭，保留雙眼與嘴角。
  const lock=(color,...points)=>tuft(c,color,points);
  lock('#644963',[7,24],[10,18],[19,14],[31,13],[40,16],[45,19],[47,28],[41,24],[38,21],[39,25],[33,23],[31,21],[26,25],[27,22],[18,28],[18,25],[15,31],[16,37],[11,34]);
  lock(silver,[8,24],[11,18],[19,15],[31,14],[40,17],[44,19],[45,25],[36,19],[38,24],[33,22],[31,19],[28,23],[28,20],[19,26],[20,22],[15,28],[14,35],[11,32]);
  lock(cream,[10,22],[14,17],[22,15],[33,15],[41,18],[44,22],[36,18],[37,22],[33,20],[31,17],[29,21],[29,18],[21,24],[22,20],[16,25],[13,30],[14,21]);
  lock('#ffffff',[16,18],[28,15],[24,18],[19,19],[20,18],[16,20]);
  lock(hairShade,[10,28],[14,24],[12,31],[16,36],[17,39],[12,37],[9,34]);
  lock(cream,[13,28],[14,33],[17,37],[14,36],[12,33]);
  lock(silver,[13,22],[17,20],[16,24],[18,23],[15,29],[13,33],[12,26]);
  lock(cream,[13,22],[16,21],[14,26],[16,24],[13,30]);
  oval(c,6,28,6,7,ink);oval(c,6,28,4,5,'#344766');
  oval(c,5,28,3,4,v.g);oval(c,5,28,2,3,v.t);
  rect(c,4,26,2,2,v.c);rect(c,5,25,2,1,cream);
}

// 同一張臉共用於場上、頭像與試衣間，時裝沿用原圖的整數兩倍大小。
export function makeDollHead(v,hat='',closed=false,hair='',face='',red=false) {
  const colors=hairDyes[hair]||defaultHair;
  const [hairShade,silver]=colors;
  const dressed=Object.hasOwn(fabrics,hat);
  const c=dressed?surface(68,60):surface(48,42);
  c.save();
  if(dressed) {
    c.translate(10,18);
    oval(c,25,21,20,15,ink);
    oval(c,25,21,18,13,hairShade);
    oval(c,25,21,17,12,silver);
  } else hood(c,v);
  dollFace(c,v,closed,colors,red);
  facePiece(c,face);
  c.restore();
  if(dressed) c.drawImage(tailorHead(hat),0,0,68,60);
  return c.canvas;
}
