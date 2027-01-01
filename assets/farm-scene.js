import { GOODS } from '../src/data.js';
import { BAY, DECK, deckOf } from '../src/building.js';
import { farmKinds } from '../src/farm-data.js';
import { rect, line, fade } from './paint.js';
import { bayKey } from '../src/farm-bays.js';

// 76 × 56 原生畫素。底座固定，葉片、雞的頭與腳、魚鰭各自運動。
const farmInk='#171727',farmWood='#9b5135';
function farmStar(c,x,y,t) {
  const r=Math.round(3*Math.sin(t));
  if(r<1) return;
  rect(c,x-r,y,r*2+1,1,'#ffcc55');
  rect(c,x,y-r,1,r*2+1,'#ffe996');
  rect(c,x-1,y-1,3,3,'#fffbc6');
}
function farmTimber(c,x,y,w,h) {
  rect(c,x,y,w,h,farmInk);
  rect(c,x+1,y+1,w-2,h-2,farmWood);
  rect(c,x+1,y+1,w-2,2,'#edac62');
  rect(c,x+1,y+3,w-2,1,'#cc7141');
  for(let i=4;i<w-7;i+=14) rect(c,x+i,y+4,5,1,'#70352e');
}
function farmBed(c,straw) {
  for(const x of [7,61]) rect(c,x,49,8,6,farmInk);
  farmTimber(c,4,31,68,18);
  rect(c,4,37,68,12,farmInk);
  rect(c,6,36,64,12,straw?'#ba732d':'#57302b');
  for(let i=0;i<3;i++) {
    const x=7+i*21;
    rect(c,x,35,19,10,straw?'#dca040':'#8b462e');
    rect(c,x+3,34,13,3,straw?'#f3c767':'#ae6941');
    for(let j=0;j<11;j++) rect(c,x+(j*7+i)%16,36+(j*3+i)%9,straw?4:2,1,
      j%2?(straw?'#ffdf7c':'#e89651'):(straw?'#94512f':'#532438'));
    rect(c,x+1,44,17,2,straw?'#af682c':'#633028');
  }
  farmTimber(c,2,46,72,8);
  for(const x of [4,65]) {
    rect(c,x,45,7,10,farmInk);rect(c,x+1,46,5,8,'#566575');
    rect(c,x+1,46,5,2,'#a5bcc1');rect(c,x+2,49,2,2,'#ffdb84');
  }
}
// 葉片從莖節長出，逐列繪製鋸齒邊與葉脈。薄荷為對生闊葉，胡蘿蔔為羽狀細葉。
function farmLeaf(c,x,y,dx,height,mint) {
  const n=Math.round(height);
  if(n<2) return;
  const palette=mint?['#103d40','#158969','#48d99b','#adffd0']:['#19382a','#388334','#85cf36','#dcfa69'];
  for(let j=0;j<=n;j++) {
    const f=j/n,k=Math.round(dx*f),w=Math.round(Math.sin(f*Math.PI)*Math.min(n*.43,mint?5:3))+
      (!mint && j%4<2 && j>2 && j<n?1:0);
    rect(c,x+k-w-1,y-j,2*w+3,1,palette[0]);
    rect(c,x+k-w,y-j,2*w+1,1,palette[f>.66?2:1]);
    if(w>0) rect(c,x+k-w,y-j,w,1,palette[2]);
    if(j%3===0 && w>1) rect(c,x+k,y-j,w,1,palette[3]);
  }
  line(c,x,y,x+dx,y-n,palette[3]);
}
function farmCrops(c,id,left,t,age) {
  farmBed(c,false);
  if(!id) return;
  if(id==='wheat') {
    for(let i=0;i<7;i++) {
      const x=12+8*i,y=39-i%2*4;
      const height=Math.round((3-left)*8*Math.min(1,.55+age*.5)),dx=Math.round(2*Math.sin(2*t+i));
      line(c,x,y,x+dx,y-height,left?'#8cd059':'#e6aa39',2);
      for(const d of [-1,1]) {
        line(c,x,y-3,x+5*d,y-8,'#86b346',2);
        if(left<2) for(let j=0;j<3;j++) rect(c,x+dx+2*d,y-height+3*j,3,3,left?'#b3ca53':'#ffda68');
      }
    }
    return;
  }
  const mint=id==='mint',phase=farmKinds[id].trips-left;
  for(let i=0;i<3;i++) {
    const x=16+21*i,y=40-(i%2)*3;
    const u=Math.min(1,Math.max(0,(age-.16*i)/1.35)),rise=1-(1-u)**3;
    const sway=Math.round(1.6*Math.sin(t*2+i*1.4));
    rect(c,x-7,y,14,2,'#45212a');
    if(!phase && u<.09) {
      rect(c,x-2,y-3,4,3,'#f3c57e');continue;
    }
    const root=!mint && !left?Math.round(10*rise):0;
    if(root) {
      rect(c,x-6,y-root,12,root+1,'#712b26');rect(c,x-4,y-root-2,8,root+3,'#b74325');
      rect(c,x-5,y-root+1,10,root,'#f37021');rect(c,x-4,y-root,7,root,'#ff9b28');
      rect(c,x-3,y-root,5,2,'#ffe277');
      if(root>6) {rect(c,x-5,y-root+4,4,1,'#be3b23');rect(c,x+2,y-2,3,1,'#db4a20');}
    }
    if(root>4) {
      rect(c,x-4,y+1,8,2,'#cb5020');rect(c,x-3,y+1,4,2,'#f88623');
      rect(c,x-2,y+3,4,1,'#db581d');
      rect(c,x-6,y+2,3,1,'#b35c33');rect(c,x+4,y+2,3,1,'#b35c33');
    }
    const base=y-root,scale=i===1?1:.84;
    const height=Math.round((mint?[0,12,22][phase]+[12,10,11][phase]*rise:phase?13+11*rise:14*rise)*scale);
    if(height<2) continue;
    const tip=x+sway;
    line(c,x-1,base,tip-1,base-height+2,'#18643b',3);
    line(c,x,base,tip,base-height+2,'#b4eb68');
    const pairs=mint?Math.ceil(height/11):1;
    for(let j=0;j<pairs;j++) {
      const h=height-j*10,leaf=Math.min(mint?10:15,h*.7);
      for(const sign of [-1,1]) farmLeaf(c,x+Math.round(sway*j/pairs),base-j*10-1,
        sign*Math.round(leaf*(mint?.92:.62))+sway,leaf+(sign===1?1:0),mint);
    }
    farmLeaf(c,tip,base-height+Math.min(height,11),sway,Math.min(height,11),mint);
    if(!left && mint && u>.55) {
      for(let j=0;j<3;j++) rect(c,tip-2+j%2,base-height-j*2,4-j,2,j===2?'#ffe9ff':'#bf90fa');
    }
    if(u>0 && u<.7) for(const sign of [-1,1]) rect(c,x+sign*(3+u*8),y-10*Math.sin(u*4),2,2,'#ffcd75');
  }
}

function farmFence(c) {
  for(const y of [25,32]) farmTimber(c,5,y,66,6);
  for(const x of [6,26,46,66]) {
    rect(c,x-1,19,6,22,farmInk);rect(c,x,18,4,21,'#aa623d');
    rect(c,x,18,2,20,'#ffce82');rect(c,x+1,17,2,2,'#ffdb90');
    for(const y of [26,33]) rect(c,x+1,y,2,2,'#634142');
  }
  farmBed(c,true);
}
const farmFur={d:farmInk,w:'#fff9dd',s:'#e3c09f',a:'#ad715d',r:'#fa5142',b:'#a62936',y:'#ffce43',l:'#fff791',o:'#e8802b',f:'#fffef4',t:'#a9dce6'};
function farmSprite(c,rows,x,y) {
  rows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++) if(row[i]!=='.') rect(c,x+i,y+j,1,1,farmFur[row[i]]);
  });
}
const farmWing=[
  'dd....ddddd...','dwd.ddwwwwwdd.','dswdwwffffwwsd','.dwwfffffffwsd','.dswwwwwwwwssd',
  '..dwsddddwwssd','..dsdwffwdwsad','...ddwwwsdsaad','....dsssadadd.','.....dddddd...'
];
const farmHead=[
  '...dd.dd..','..drrdrrd.','..drrrbbd.','.ddwwwddd.','dwwffffwd.','dwwfffwddd',
  'dwwffdwdyod','dswwwwwddd','dswwwwsdbd','.dwwsssdrd','..dwwdd.d.'
];
const farmPullet=[
  '...dddd...','..dwwwwd..','.dwfffwwd.','dwwffffwd.','dwwffdwddd',
  'dswffwwdyo','dswwwwwdd.','dswwwwsd..','.dwwsssd..','..dwwdd...'
];
const farmChick=[
  '....ddd..','..ddllld.','.dlllllld','dyllyldld','dyyyyyydoo','dylllyyd.',
  '.dlyyyod.','..dooood.','...dddd..'
];
function farmHen(c,left,t,age) {
  farmFence(c);
  const adult=left===0 && age>.35,young=left===farmKinds.hen.trips || (left===1 && age<.35);
  const cycle=(t%5)/5,walk=cycle<.40 || (cycle>=.5 && cycle<.90);
  const x=31+Math.round(12*Math.sin(2*Math.PI*cycle-Math.PI/2));
  const peck=walk?0:Math.round(6*Math.sin(cycle*10*Math.PI)**2);
  const hop=age<.85?Math.round(8*Math.abs(Math.sin(age*8))*(1-age/.85)):0;
  const y=42-(walk?Math.round(Math.abs(Math.sin(t*11))*2):0)-hop;
  rect(c,x-11,42,22,2,'#753b2d');
  c.save();c.translate(x,y);c.scale(cycle<.5?1:-1,1);
  for(const sign of [-1,1]) {
    const dx=walk?Math.round(Math.sin(t*12)*2)*sign:0;
    line(c,sign*3,-5,sign*3+dx,0,'#8f4022',2);
    rect(c,sign*3+dx,0,4,2,'#ffae32');
  }
  if(young) {
    c.scale(2,2);farmSprite(c,farmChick,-4,-10+Math.floor(peck/3));
  } else {
    c.scale(2,2);
    farmSprite(c,farmWing,-9,-11);
    const offset=Math.floor(peck*.85);
    farmSprite(c,adult?farmHead:farmPullet,0,(adult?-17:-15)+offset);
    if(t%3.1<.13) rect(c,5,-11+offset,2,1,'#ce9676');
  }
  c.restore();
  if(adult && age>.65) {
    rect(c,50,43,16,2,'#8c4327');
    for(const [ex,ey] of [[55,38],[62,40]]) {
      rect(c,ex-2,ey-4,5,9,'#a05a31');rect(c,ex-3,ey-2,7,6,'#e9b78a');
      rect(c,ex-2,ey-3,5,6,'#ffedbc');rect(c,ex-1,ey-3,2,4,'#ffffff');
    }
  }
}
const farmKoi=[
  '.....ddddd.....','....dorroodd...','..ddwwrrwwwdd..','.dwwrwwwwrrwwd.',
  'dwwrrwwrrrrrwwd','dwddwwwwrrwwwwd','drdfwwrwwwwttd.','.dwwwwrrorrtd..',
  '..ddtttooodd...','....dddoood....','.......ddd.....'
];
function farmPond(c,left,t,age) {
  rect(c,2,11,72,42,farmInk);
  fade(c,4,13,68,37,'#2479a1','#0a294a');
  for(let i=0;i<5;i++) {
    const x=8+(i*19)%55;
    for(let j=0;j<6;j++) rect(c,x+Math.sin(t*2+j*.5)*j*.55,46-j*2,3,3,j%2?'#53c5a9':'#138689');
  }
  for(let i=0;i<10;i++) {
    const x=7+(i*19)%60,y=44-((t*9+i*11)%25);
    rect(c,x,y,3,3,'#8aeeff');rect(c,x+1,y+1,2,2,'#2d99bb');
  }
  for(let i=0;i<21;i++) rect(c,4+i*3,14+Math.sin(t*3+i*.7),4,3,i%6?'#54d7ed':'#cbfeff');
  const mature=left===0,a=t*1.52;
  const x=38+Math.round((mature?9:19)*Math.sin(a)),y=31+Math.round(3*Math.sin(2*a)-Math.max(0,1-age)*5);
  c.save();c.translate(x,y);
  const size=mature && age>.35?2:1;
  c.scale(Math.cos(a)>0?-size:size,size);
  const flick=Math.round(2*Math.sin(t*9));
  for(const sign of [-1,1]) {
    line(c,5,0,10,sign*3+flick,'#af3725',3);
    line(c,6,0,10,sign*3+flick,'#ffab37',2);
  }
  farmSprite(c,farmKoi,-8,-5);
  line(c,-1,1,1,3+Math.round(Math.sin(t*6)),'#f88c32',2);
  c.restore();
  for(const dx of [5,66]) rect(c,dx,18,3,26,'#99edff55');
  for(let i=0;i<20;i++) rect(c,4+i*3,44+i%3,5,5,i%2?'#41839b':'#255471');
  for(const yy of [9,47]) {
    rect(c,1,yy,74,7,farmInk);rect(c,3,yy+1,70,4,'#3c627e');
    rect(c,3,yy+1,70,1,'#86d9da');
    for(const xx of [5,66]) rect(c,xx,yy+2,4,2,'#ffbf5b');
  }
}

function farmCow(c,left,t,age) {
  farmFence(c);
  const size=1-.12*left-.08*Math.max(0,1-age);
  c.save();c.translate(36+Math.round(4*Math.sin(t)),41);c.scale(size,size);
  const r=(...args)=>rect(c,...args);
  for(const i of [-15,-8,6,13]) {
    const foot=i+Math.round(1.5*Math.sin(t*3+i));
    r(foot,-9,5,9,'#f2dfbd');r(foot,-3,5,3,farmInk);
  }
  r(-19,-26,37,20,farmInk);r(-17,-25,34,17,'#fff6db');
  r(-17,-24,9,10,'#403647');r(-12,-17,9,5,'#403647');
  r(2,-25,8,11,'#403647');r(-5,-10,12,5,'#ffad98');
  line(c,-19,-23,-21+3*Math.sin(t*4),-12,farmInk,2);
  c.translate(11,Math.round(Math.sin(t*3.5)));
  r(-2,-35,4,6,'#ffda75');r(14,-35,4,6,'#ffda75');
  r(-6,-29,28,6,'#573849');r(-3,-31,22,19,farmInk);r(-1,-30,18,16,'#f8eccc');
  r(0,-29,7,10,'#534052');r(0,-19,16,8,'#f5998a');
  for(const i of [3,12]) {
    r(i,-25,2,t%4<.15?1:4,'#10192c');r(i,-16,2,2,'#74383a');
  }
  c.restore();
}
export function drawFarmTile(c,group,tile,t,age) {
  const {id,left}=tile;
  if(group==='plot') farmCrops(c,id,left,t,age);
  else if(id==='fish') farmPond(c,left,t,age);
  else if(id==='cow') farmCow(c,left,t,age);
  else if(id==='hen') farmHen(c,left,t,age);
  else farmFence(c);
  if(id && !left) {
    farmStar(c,10,9,t*4);
    farmStar(c,65,6,t*4+Math.PI);
    rect(c,32,50,12,2,'#92ff9d');
  }
}

// 鏡頭與預覽各有獨立的出場時鐘。只在畫面首次看見這一階段時播放長高動畫。
export function farmPainter() {
  const starts=new WeakMap();
  return (c,group,tile,t)=>{
    if(!starts.has(tile)) starts.set(tile,t);
    drawFarmTile(c,group,tile,t,Math.max(0,t-starts.get(tile)));
  };
}

// 只調整顯示。優先找能擺下整組設施的地板，家具太密時仍保留原艙的後排畫面。
export function farmFootprints(level,bay,items,count) {
  const center=100-bay*BAY,left=center-80,right=center+80;
  const occupied=[];
  for(const o of items) {
    if(deckOf(o)!==level || (o.rise||0)%DECK>=56) continue;
    const margin=GOODS[o.type].w/2+3;
    if(o.x+margin>left && o.x-margin<right) occupied.push([o.x-margin,o.x+margin]);
  }
  const place=(a,b,n)=>{
    const width=Math.min(76,Math.floor((b-a-2*(n-1))/n));
    const start=Math.round((a+b-width*n-2*(n-1))/2);
    return Array.from({length:n},(_,i)=>({x:start+i*(width+2),width}));
  };
  if(!occupied.length) return place(left,right,count);
  occupied.sort((a,b)=>a[0]-b[0]);
  const gaps=[];
  let edge=left;
  for(const [a,b] of occupied) {
    if(a-edge>=48) gaps.push([edge,a]);
    edge=Math.max(edge,b);
  }
  if(right-edge>=48) gaps.push([edge,right]);
  if(count===2 && gaps.length===2) return gaps.flatMap(([a,b])=>place(a,b,1));
  const [a,b]=gaps.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]))[0]??[left,right];
  return b-a>=count*48+2*(count-1)?place(a,b,count):place(left,right,count);
}
export function farmBoxes(scene,level,bay,items=[]) {
  const key=bayKey(level,bay),site=scene?.layout[key],align=scene?.align?.[key];
  if(!site) return [];
  const groups=['plot','pen'].filter(group=>site[group]);
  if(align?.plot===1 || align?.pen===-1) groups.reverse();
  let bounds=farmFootprints(level,bay,items,groups.length);
  const side=align?.[groups[0]];
  if(groups.length===1 && side) {
    const pair=farmFootprints(level,bay,items,2),choice=pair[side===-1?0:1];
    if(items.every(o=>deckOf(o)!==level || (o.rise||0)%DECK>=56 || Math.abs(o.x-choice.x-choice.width/2)>=(GOODS[o.type].w+choice.width)/2+2)) bounds=[choice];
  }
  return groups.map((group,i)=>({...bounds[i],group,key}));
}
export function drawFarmBay(c,scene,level,bay,ground,items=[]) {
  const site=scene?.layout[bayKey(level,bay)];
  if(!site) return;
  farmBoxes(scene,level,bay,items).forEach(({group,x,width})=>{
    const scale=width/76;
    // 以地板為原點縮放，底座最後一列永遠緊貼腳底線。
    rect(c,x,ground,width,2,'#090d19ae');
    c.save();
    c.translate(x,ground);
    c.scale(scale,scale);
    c.translate(0,-56);
    rect(c,5,54,66,2,farmInk);
    rect(c,9,54,58,1,'#4a4750');
    scene.paint(c,group,site[group],scene.time);
    c.restore();
  });
}
