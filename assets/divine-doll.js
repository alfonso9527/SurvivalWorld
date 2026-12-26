import { glow, line, poly, rect } from './paint.js';

// 冠飾、儺面與胸甲共用同一套 28 格像素原稿。左右半臉對稱，眼神隨角色面向偏移。
const godGilt='#ffd269',godIvory='#fff6c5',godUmber='#965124',godInk='#0b1125';
const godPaint={
  wukong:['#d63b39','#712133','#ffab31','#d97b2b','#ffda9b'],
  yang:['#5878b6','#25345e','#b6efff','#96b6cc','#ffe5c1'],
  nezha:['#e83850','#7f173d','#ffac91','#28203f','#ffdfb7'],
  guan:['#139071','#0d4050','#8ffcca','#1b3840','#ef7150'],
  xing:['#a63528','#422131','#fcb553','#654352','#913d30']
};
function shrineMask(c,id,crest) {
  const [a,b,h,hair,skin]=godPaint[id],wu=id==='wukong',yang=id==='yang',na=id==='nezha',yu=id==='guan',axe=id==='xing';
  const box=(x,y,w,z,k)=>rect(c,x,y,w,z,k);
  for(const dir of [-1,1]) {
    c.save();c.scale(dir,1);
    if(na) {
      box(6,-10,5,6,godInk);box(5,-9,7,4,godInk);box(7,-9,3,2,'#675578');box(10,-7,2,2,a);
      box(9,-4,4,2,godGilt);box(11,-3,2,7,a);box(10,3,2,4,b);
    }
    if(wu || yang || axe) {
      const horn=axe?'#ac7563':yang?h:godGilt;
      poly(c,[[4,-1],[6,-7],[13,-11],[12,-4],[9,2]],godInk);
      poly(c,[[6,-2],[7,-6],[12,-10],[11,-5],[9,0]],horn);
      line(c,7,-5,11,-8,godIvory);line(c,7,-2,10,-5,godUmber);
      if(axe) {box(12,-10,1,4,godGilt);box(10,-8,1,4,godInk);}
    }
    box(0,-7,6,16,godInk);box(4,-5,5,11,godInk);box(8,-2,2,7,godInk);
    box(0,-6,5,14,hair);box(2,-4,6,10,hair);box(5,-2,4,5,hair);
    if(wu) {box(8,0,4,5,godUmber);box(9,1,2,3,skin);}
    box(0,-2,6,10,skin);box(4,-1,3,6,skin);box(1,7,3,2,skin);
    box(0,9,4,1,godInk);
    if(wu || axe) {
      box(0,-1,2,6,a);box(5,0,2,5,a);box(4,4,2,2,b);box(2,5,3,1,a);
      box(2,3,4,1,h);
    }
    if(yu) {
      box(0,-8,6,6,b);box(0,-7,6,3,a);box(5,-6,3,4,a);
      box(2,-6,1,2,h);box(6,-5,1,2,h);
      box(7,-3,3,2,godGilt);box(8,-1,1,7,b);box(7,5,2,4,a);
      box(0,7,5,5,godInk);box(0,10,3,2,hair);
      if(crest) {box(0,10,4,6,godInk);box(0,14,3,5,godInk);line(c,3,9,1,15,'#244552');}
    }
    if(!na) {
      box(0,-4,9,3,godInk);box(0,-4,8,2,yang?h:godGilt);box(2,-4,5,1,godIvory);
      box(6,-3,2,2,godUmber);box(6,-2,1,1,godGilt);
    }
    if(yang || wu || yu) {
      box(0,-8,3,4,godUmber);box(0,-10,2,5,godGilt);box(0,-11,1,4,godIvory);
      box(1,-7,2,2,wu?a:yu?h:'#54b3da');
    }
    if(na) {
      line(c,1,-6,5,-2,hair,2);box(5,-2,2,3,hair);box(6,1,2,5,hair);box(7,5,1,3,godGilt);
      box(4,4,2,1,'#ff9488');
    }
    if(axe) {box(0,4,5,5,godInk);box(3,6,1,3,godIvory);box(1,5,1,2,godGilt);box(1,9,2,2,godUmber);}
    // 眉骨與眼白
    box(2,1,4,2,godInk);box(1,1,2,1,godInk);box(5,0,2,1,godInk);
    box(2,2,3,1,axe?'#ff952e':godIvory);box(2,2,1,1,axe?godIvory:yang?'#1389bb':wu?'#ee5722':godInk);
    if(!axe) {box(0,6,2,1,godInk);box(0,4,1,1,'#a85437');}
    if(yu) {box(1,5,3,2,godInk);box(4,6,2,3,godInk);box(3,3,3,1,'#ac3325');}
    if(wu) {box(3,7,1,1,godIvory);box(0,5,1,1,skin);}
    box(0,-5,2,4,na?a:godInk);box(0,-4,1,2,yang?'#68ffff':na?godGilt:a);
    if(yang) {box(0,-5,1,5,godIvory);box(0,-3,1,1,'#1884ef');}
    c.restore();
  }
}
export function drawMaskIcon(c,g) {
  c.save();c.clearRect(0,0,56,50);c.translate(28,24);c.scale(2,2);shrineMask(c,g.id,false);c.restore();
}
export function godArm(c,id,angle,x=11,y=-15,scale=1) {
  const [a,b,h]=godPaint[id];
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  const rod=id==='wukong',blade=id==='guan',axe=id==='xing';
  rect(c,-2,-31,4,51,godInk);rect(c,-1,-30,2,49,rod?'#e43729':b);
  rect(c,0,-27,1,44,rod?'#ff8752':h);
  for(const i of [-27,-23,-18,12,16]) rect(c,-2,i,4,2,godGilt);
  if(rod) for(const i of [-39,15]) {
    rect(c,-3,i,6,11,godUmber);rect(c,-2,i+1,4,9,godGilt);rect(c,-1,i,2,9,godIvory);
    for(const j of [2,7]) rect(c,-3,i+j,6,1,godUmber);
  } else if(axe || blade) {
    const edge=axe?[[-4,-31],[5,-33],[12,-39],[17,-31],[15,-20],[9,-16],[3,-24],[-5,-24]]:
      [[-4,-27],[-3,-38],[7,-52],[8,-41],[11,-33],[8,-24],[2,-20]];
    poly(c,edge,godInk);c.scale(.9,.99);poly(c,edge,godIvory);c.scale(.84,1);poly(c,edge,h);
    poly(c,[[-2,-28],[5,-32],[8,-36],[8,-26],[4,-24]],b);
    rect(c,-3,-30,7,6,godUmber);rect(c,-2,-29,5,3,godGilt);rect(c,0,-28,2,2,a);
  } else {
    for(const side of [-1,1]) {
      c.save();c.scale(side,1);
      if(id==='yang') poly(c,[[1,-26],[3,-36],[7,-42],[6,-33],[3,-27]],h);
      poly(c,[[0,-49],[4,-34],[1,-30],[0,-30]],godIvory);
      line(c,0,-43,1,-32,h,1);line(c,1,-29,7,-21,a,2);line(c,7,-21,5,-16,a,1);
      c.restore();
    }
    rect(c,-4,-31,8,3,godGilt);
  }
  rect(c,-4,-3,8,6,godInk);rect(c,-3,-2,6,4,a);rect(c,-2,-2,4,1,godGilt);c.restore();
}
export function deityDoll(c,id,t,m,walk=0,arms=false) {
  const [a,b,h]=godPaint[id],na=id==='nezha',axe=id==='xing',wu=id==='wukong';
  const phase=Math.min(1,Math.max(0,(m.t-m.cast)*3.8));
  const swing=m.cast>0 && phase<1?Math.sin(phase*Math.PI):0;
  const turn=.44+2.08*swing-.98*m.charge;
  // 風中飄帶、尾羽與足下火輪
  for(const v of [-1,1]) {
    for(let i=0;i<24;i++) {
      const y=-21+i*.53+v*3+Math.sin(t*6-i*.23+v)*3;
      rect(c,-6-i,y,2,na?4:3,na?'#ff3347':v>0?b:a);rect(c,-6-i,y,1,1,v===1?godGilt:h);
      if(wu) rect(c,v*5-i,-46-Math.sin(i*.12)*15+Math.sin(t*6-i*.1)*2-v*3,2,3,i%4?godGilt:a);
    }
    const x=v*(5+walk*4),y=Math.min(0,v*walk*5);
    rect(c,x-4,y-9,8,9,godInk);rect(c,x-3,y-7,6,4,b);rect(c,x-3,y-3,7,2,godGilt);
    if(na) {
      glow(c,x,y,12,'#ff6335b3');
      for(let j=0;j<12;j++) rect(c,x+Math.cos(t*11+j*.53)*5,y+Math.sin(t*11+j*.53)*4,2,2,j%3?godGilt:'#ff5230');
    }
    if(arms) {godArm(c,id,v*1.3+Math.sin(t*5)*.23,v*15,-18,.72);godArm(c,id,v*.58+Math.cos(t*7)*.24,v*11,-27,.6);}
  }
  poly(c,[[-10,-25],[10,-25],[14,-7],[8,-5],[0,-9],[-11,-5]],godInk);
  rect(c,-9,-25,18,17,b);rect(c,-7,-21,14,10,a);
  for(let j=0;j<3;j++) for(let i=-2;i<=2;i++) {
    const y=-22+j*4-Math.abs(i);rect(c,i*3-1,y,3,3,i===0?godGilt:b);rect(c,i*3-1,y,2,1,h);
  }
  for(const v of [-1,1]) {
    const x=11*v;rect(c,x-5,-25,10,10,godInk);rect(c,x-4,-24,8,7,b);
    rect(c,x-4,-23,8,3,godGilt);rect(c,x-3,-23,6,1,godIvory);rect(c,x-2,-20,4,2,a);
    line(c,x-2,-16,x-5,-6,godGilt,2);
  }
  rect(c,-9,-13,18,3,godUmber);rect(c,-3,-14,6,5,godGilt);rect(c,-1,-13,2,3,h);
  if(axe) {
    rect(c,-15,-32,30,10,godInk);rect(c,-13,-31,26,7,b);
    for(const v of [-1,1]) line(c,v*10,-30,v*15,-39,godGilt,2);
    rect(c,-20,-24,10,21,godInk);rect(c,-19,-23,8,18,godUmber);rect(c,-18,-22,6,15,b);rect(c,-17,-19,4,5,godGilt);
  }
  c.save();c.translate(1,axe?-21:-34);c.scale(1.18,1.18);shrineMask(c,id,true);c.restore();
  godArm(c,id,turn,11+swing*6,-15);
}
