import { deityArmor, deityFace, deityWeapon, divineSheetPending, weaponReach } from './divine-sheet.js';
import { edgeRibbon } from './attack-motion.js';
import { shrinePose } from './divine-motion.js';
import { godFire, inkRibbon, inkStroke, inkStar } from './divine-ink.js';
import { glow, line, poly, rect } from './paint.js';
import { foldedRiderLegs } from './rider-pose.js';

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
  c.save();c.clearRect(0,0,56,50);c.translate(28,25);
  if(!deityFace(c,g.id,true)){
    c.scale(2,2);shrineMask(c,g.id,false);
    // 萬神錄與神明列只在內容變動時重畫，首次解碼後補繪仍顯示同一面具的格子。
    const img=divineSheetPending(),canvas=c.canvas;
    if(img && canvas?.dataset?.mask===g.id)img.addEventListener('load',()=>{
      if(canvas.isConnected && canvas.dataset.mask===g.id)drawMaskIcon(c,g);
    },{once:true});
  }
  c.restore();
}
export function godArm(c,id,angle,x=11,y=-15,scale=1,lit=false) {
  const [a,b,h]=godPaint[id];
  c.save();c.translate(x,y);c.rotate(angle);c.scale(Math.min(1.35,scale),scale);
  if(lit) glow(c,2,-32,20,godFire[id][1]+'92');
  const rod=id==='wukong',blade=id==='guan',axe=id==='xing';
  if(deityWeapon(c,id)){
    if(lit){
      const x=axe?17:blade?8:0,y=axe?-30:blade?-45:-weaponReach[id]+2;
      inkStar(c,x,y,4.5,godFire[id][2],.27);
    }
    c.restore();
    c.save();c.translate(x,y);c.rotate(angle);
    gripGuard(c,a,h);c.restore();return;
  }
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
  if(lit) {
    const [rim,hot,edge]=godFire[id];
    if(axe || blade) {
      inkStroke(c,axe?[[11,-38],[16,-31],[14,-21],[10,-18]]:[[7,-50],[8,-41],[10,-33],[8,-25]],edge,1.6);
      inkStroke(c,[[0,-26],[5,-26],[7,-31],[4,-29]],hot,1.3);
    } else rect(c,-1,rod?-39:-48,2,rod?10:15,edge);
    inkStar(c,axe?12:blade?7:0,blade?-50:axe || rod?-38:-47,5,edge);
    rect(c,-2,5,1,11,rim);
  }
  rect(c,-4,-3,8,6,godInk);rect(c,-3,-2,6,4,a);rect(c,-2,-2,4,1,godGilt);c.restore();
}
// 角色軀幹以腰帶為轉軸，靴底留在地面。每隻手先算持兵點，再連接手肘與肩甲。
function gripGuard(c,a,h){
  poly(c,[[-4,-2],[-2,-4],[3,-3],[4,1],[2,4],[-3,3]],godInk);
  rect(c,-3,-2,6,4,a);rect(c,-3,-2,6,1,godGilt);rect(c,-2,-1,2,1,h);
}
function divineLimb(c,x,y,xx,yy,paint,arm) {
  const [,b,h]=paint,k=arm?3:-3;
  const joint=[(x+xx)/2+k,(y+yy)/2+(arm?4:-1)];
  inkStroke(c,[[x,y],joint,[xx,yy]],godInk,7);
  inkStroke(c,[[x,y],joint,[xx,yy]],b,5);
  inkStroke(c,[joint,[xx,yy]],paint[0],3.5);
  rect(c,joint[0]-3,joint[1]-2,6,3,godUmber);
  rect(c,joint[0]-2,joint[1]-2,5,1,godGilt);
  rect(c,joint[0],joint[1]-2,2,2,h);
}
function godHelm(c,id,t,pulse) {
  const [a,b,h]=godPaint[id],wu=id==='wukong',yu=id==='guan',na=id==='nezha';
  if(wu) for(const sign of [-1,1]) {
    const plume=Array.from({length:22},(_,i)=>[sign*6-i*1.54,-7-i*2.1+i*i*.101+sign*i*.22+Math.sin(i*.34-t*6)*1.4]);
    inkRibbon(c,plume,1.7,[b,a,godGilt]);
    for(let j=2;j<20;j+=4) rect(c,plume[j][0],plume[j][1]-1,2,3,h);
    inkStar(c,...plume.at(-1),3,godGilt);
  }
  if(id==='yang' || yu) {
    const tail=Array.from({length:13},(_,i)=>[-4-i*1.8,-3+i*.8+Math.sin(t*5-i*.35)*2]);
    inkRibbon(c,tail,3,[godInk,b,h]);
    inkRibbon(c,tail.map(([x,y])=>[x+4,y+4]),2,[b,a,h]);
  }
  if(deityFace(c,id)){
    if(id==='yang')inkStar(c,7,3,1.4+pulse*3,'#c6ffff');
    if(pulse>.14){
      const [x,y]=wu?[5,7]:yu?[5,-1]:na?[2,6]:id==='yang'?[4,8]:[0,0];
      c.save();c.globalAlpha*=pulse*.84;
      inkStroke(c,[[x,y],[x-8*pulse,y-.3],[x-16*pulse,y-2]],godFire[id][1],1);
      inkStar(c,x,y,3,godFire[id][2]);c.restore();
    }
    return;
  }
  c.save();c.scale(1.13,1.12);shrineMask(c,id,true);c.restore();
  if(yu) for(let j=0;j<3;j++) inkStroke(c,[[j-2,10],[j-3,17],[j*1.5-7+Math.sin(t*5)*2,23-j]],j===1?'#35626a':godInk,2);
  if(na) {
    rect(c,-2,-7,4,3,godGilt);rect(c,-1,-7,2,4,'#ff324a');
    for(const v of [-1,1]) {rect(c,v*10-1,-8,3,2,godGilt);rect(c,v*10-1,-9,2,1,godIvory);}
  }
  // 斜眉、側視瞳孔及眼尾的戰紋，讓頭部與武器方向一致。
  for(const v of [-1,1]) {
    rect(c,v*4-2,1,5,3,godInk);rect(c,v*4-2,2,4,1,pulse?godFire[id][2]:godIvory);
    rect(c,v*4+1,2,1,2,godInk);
    inkStroke(c,[[v*2,1],[v*6,-.5]],godInk,1.5);
    if(pulse) inkStroke(c,[[v*4,2],[v*4-8*pulse,.4]],godFire[id][1],1);
    if(wu || yu) rect(c,v*6-1,4,2,1,godUmber);
  }
  if(id==='yang') inkStar(c,0,-2,3+pulse*3,'#a5ffff');
}
function godShield(c,x,y,angle) {
  c.save();c.translate(x,y);c.rotate(angle);
  for(const [s,col] of [[1,godInk],[.91,godGilt],[.81,godUmber],[.68,'#491c2b']]) {
    poly(c,[[-11,-9],[-7,-14],[0,-11],[8,-14],[11,-5],[9,7],[0,15],[-10,8]].map(([u,v])=>[u*s,v*s]),col);
  }
  for(const d of [-1,1]) {
    c.save();c.scale(d,1);
    poly(c,[[0,-9],[8,-11],[7,-5],[2,-2],[0,-3]],'#7d3a22');
    poly(c,[[0,-7],[7,-10],[5,-6],[1,-4]],'#e7892c');
    inkStroke(c,[[0,-6],[6,-9],[5,-7]],godIvory,1);
    inkStroke(c,[[8,-4],[8,5],[3,9],[5,4]],godGilt,1);
    poly(c,[[1,-2],[7,-5],[5,-1],[2,0]],'#ff651b');
    inkStroke(c,[[2,-2],[5,-3]],godIvory,1);
    poly(c,[[2,5],[6,3],[5,-1],[4,2]],godIvory);
    for(const y of [-9,5])rect(c,8,y,1,2,godIvory);
    c.restore();
  }
  poly(c,[[0,-9],[2,-4],[0,2],[-2,-4]],godGilt);
  poly(c,[[0,4],[2,6],[0,12],[-2,6]],godGilt);
  inkStar(c,0,2,3,'#fff4ae');c.restore();
}
export function deityDoll(c,id,t,m,walk=0,arms=false,lag=0,seated=false) {
  const paint=godPaint[id],[a,b,h]=paint,na=id==='nezha',axe=id==='xing',wu=id==='wukong',yu=id==='guan';
  const {pose,progress,step,v:action}=shrinePose(m,id,t,lag);
  const [px,py,turn,hx,hy,angle,spread,length]=pose;
  // 騎乘時腰部貼住鞍面，神兵及手臂仍沿用各招式的持兵點。
  const x=seated?px*.2:px,y=seated?0:py,tilt=seated?turn*.35:turn,hip=y-12;
  const pulse=Math.sin(progress*Math.PI),jump=Math.min(0,y+(na?0:5));
  if(action && progress>0 && progress<.84 && (lag===0 || lag===.065)){
    const duration=action.basic?action.period:action.life;
    c.save();c.globalAlpha*=Math.min(1,pulse*1.8);
    edgeRibbon(c,f=>{
      const arm=shrinePose(m,id,t,lag+Math.min(.092,duration*.25,duration*progress)*(1-f)).pose;
      const u=Math.sin(arm[5]),v=-Math.cos(arm[5]),d=(weaponReach[id]-(axe?9:yu?4:0))*arm[7];
      const side=(axe?15:yu?8:0)*Math.min(1.35,arm[7]);
      return [arm[3]+u*d-v*side,arm[4]+v*d+u*side,u,v];
    },godFire[id][1],axe?14:9);
    c.restore();
  }
  const scarf=na?['#a40c47','#ff3359','#ffad87']:[b,a,yu?'#75ffd0':godGilt];
  for(const dir of [-1,1]) {
    const fabric=Array.from({length:18},(_,i)=>[x-3-i*(na?2.65:2.15),hip-10+dir*4+i*(na?0:.53)+Math.sin(t*5-i*.31+dir)*i*(na?.64:.29)-pulse*i*.54]);
    inkRibbon(c,fabric,na?2.4:dir===1?3.8:5,scarf,.06);
    if(!na) inkStroke(c,fabric.slice(6),h,1);
    if(seated) continue;
    const stepOut=action?Math.max(0,x)*.34:0;
    const q=dir*(spread+walk*5)+stepOut,foot=Math.min(0,dir*walk*6)+jump;
    divineLimb(c,x+dir*3,hip,q,foot-3,paint,false);
    c.save();c.translate(q,foot);
    poly(c,[[-5,-9],[3,-8],[4,-5],[8,-4],[7,0],[-5,0]],godInk);
    poly(c,[[-4,-8],[2,-7],[3,-4],[6,-3],[5,-2],[-3,-2]],b);
    poly(c,[[-5,-9],[3,-9],[2,-6],[0,-4],[-4,-6]],godGilt);
    inkStroke(c,[[-3,-8],[1,-7],[2,-8]],h,1.2);
    inkStroke(c,[[-3,-2],[5,-2],[7,-4]],godGilt,1.4);
    c.restore();
    if(na) {
      glow(c,q,foot,14,'#ff673baf');
      c.save();c.translate(q,foot);c.rotate(t*10);
      for(let i=0;i<8;i++) {
        c.rotate(Math.PI/4);poly(c,[[-2,-4],[1,-7],[6,-8],[2,-4]],i%2?godGilt:'#ff4623');
      }
      c.strokeStyle='#ffffb1';c.lineWidth=1.4;c.beginPath();c.arc(0,0,4,0,2*Math.PI);c.stroke();c.restore();
    }
  }
  // 後兩對手與主手錯開出擊，六臂各有護腕和握點。
  if(wu && m.sage>=2) {
    for(const dir of m.sage===3?[-1,1]:[-1]) {
      const swing=dir*(1.11+Math.sin(t*5+dir)*.15+pulse*.59);
      const gx=x+dir*(17+pulse*6),gy=hip-11+dir*2-pulse*7;
      for(const q of [0,10]) divineLimb(c,x+dir*6,hip-7,gx-Math.sin(swing)*q,gy+Math.cos(swing)*q,paint,true);
      godArm(c,id,swing,gx,gy,.84,!!pulse);
      if(m.sage===3) {
        c.save();c.translate(x+dir*18,hip-26+Math.sin(t*6+dir));c.scale(dir*.73,.76);
        c.rotate(.24);godHelm(c,id,t+dir*.13,pulse);c.restore();
      }
    }
  }
  if(arms && na) for(const dir of [-1,1]) for(const j of [0,1]) {
    const k=t*5+dir*1.4+j*2;
    const wave=Math.sin(Math.PI*Math.max(0,Math.min(1,(progress-j*.12-(dir<0?.07:0))/.68)));
    const turn=dir*(.72+j*.76+wave*.24)+Math.sin(k)*.11;
    const xx=x+dir*(18+j*3+5*wave)+Math.cos(k)*2,yy=hip-16+j*11+Math.sin(k)*3-wave*4;
    divineLimb(c,x,hip-8,xx,yy,paint,true);
    godArm(c,id,turn,xx,yy,.56+.14*wave,wave>.4);
  }
  // 蓄力提兵時長柄從肩後掠過，出招在身前完成，避免刀身抹過五官。
  const behind=hx<11 && Math.sin(angle)<.2 && Math.cos(angle)>.05;
  if(behind)godArm(c,id,angle,hx,hy,length,progress<1 || !!m.charge);
  c.save();c.translate(x,hip);c.rotate(tilt);
  if(!deityArmor(c,id))fallbackPlate(c,paint,axe);
  c.save();c.translate(axe?0:1,axe?-19:yu?-27:-28);c.rotate(-tilt*.66);
  godHelm(c,id,t,pulse);c.restore();c.restore();
  if(seated) foldedRiderLegs(c,{d:b,m:a},{d:b,m:a,b:godGilt,h:godIvory});
  const shield=step==='bash' || step==='shield'?Math.max(0,1-Math.abs(progress-.31)*4.4):0;
  const ox=axe?x-18+shield*43:hx-Math.sin(angle)*14,oy=axe?hip-5-shield*4:hy+Math.cos(angle)*14;
  divineLimb(c,x-8+tilt*8,hip-7,ox,oy,paint,true);
  if(axe)godShield(c,ox,oy,-.15-tilt+shield*.58);
  divineLimb(c,x+9+tilt*8,hip-8,hx,hy,paint,true);
  if(!behind)godArm(c,id,angle,hx,hy,length,progress<1 || !!m.charge);
  else {c.save();c.translate(hx,hy);gripGuard(c,a,h);c.restore();}
  if(!axe){c.save();c.translate(ox,oy);c.rotate(angle);gripGuard(c,a,h);c.restore();}
}
function fallbackPlate(c,[a,b,h],axe){
  const width=axe?14:10;
  poly(c,[[-width,-13],[width,-13],[width+3,6],[6,8],[0,5],[-width,8]],godInk);
  for(const dir of [-1,1]) {
    c.save();c.scale(dir,1);
    poly(c,[[0,-12],[width,-13],[width-2,0],[width+1,5],[6,6],[0,2]],b);
    poly(c,[[0,-10],[width-2,-11],[7,-1],[2,0]],a);
    inkStroke(c,[[0,-5],[width-3,-11],[width,-11]],h,1.6);
    for(let i=0;i<3;i++) {
      const v=i*3;
      inkStroke(c,[[1,v-7],[5,v-9],[7,v-9]],dir>0?godGilt:godUmber,1.4);
      rect(c,4+i,2,2,3,i===1?godGilt:a);
    }
    const u=width-1;
    poly(c,[[u-4,-13],[u+3,-15],[u+9,-11],[u+7,-10],[u+9,-5],[u+2,-4],[u-4,-7]],godInk);
    poly(c,[[u-3,-12],[u+3,-14],[u+7,-10],[u+2,-8],[u-3,-9]],godGilt);
    rect(c,u-1,-12,5,2,godIvory);rect(c,u,-10,5,3,a);rect(c,u+2,-9,2,2,h);
    if(axe) {inkStroke(c,[[u,-13],[u+5,-19],[u+4,-24]],godUmber,4);inkStroke(c,[[u,-14],[u+5,-19],[u+4,-25]],godGilt,1.5);}
    c.restore();
  }
  rect(c,-9,-2,18,4,godUmber);rect(c,-8,-2,16,1,godGilt);
  poly(c,[[-4,0],[0,-4],[4,0],[0,4]],godGilt);rect(c,-1,-1,3,3,h);
}
