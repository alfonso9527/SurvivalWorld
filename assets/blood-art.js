import { glow, line, poly, rect, seed, surface } from './paint.js';
import { readBlood } from '../src/blood-state.js';
import { bloodTier } from '../src/blood-data.js';

// 以手部為錨點，前後手分別按出招相位伸展。手套與身上時裝仍取自紙娃娃。
export function bloodClaws(c,p,t,hand) {
  for(const side of [-1,1]) {
    const reach=p.swing?Math.sin(Math.PI*Math.min(1,p.swing/.23))*(side===(p.combo?1:-1)?1:.28):0;
    const x=side*11+reach*13,y=-13+Math.sin(t*5+side)*1.5-reach*7;
    c.save();c.translate(x,y);c.rotate(side===1?.5-reach*1.1:2.14+reach);
    glow(c,5,0,12,'#fb0f509a');
    for(const j of [-1,0,1]) {
      const end=13+reach*6-Math.abs(j)*2;
      poly(c,[[1,j*3-3],[end-4,j*4-3],[end,j*4-6],[end-2,j*4],[3,j*3+2]],'#430c2f');
      line(c,2,j*3-1,end-4,j*4-2,'#f62759',2);
      line(c,end-5,j*4-1,end-1,j*4-5,'#ffd7ad');
    }
    c.restore();hand(x,y);
  }
}
const rubyRows=[
  '           g           ',
  '          gwg          ',
  '    g     grg     g    ',
  '   gwg   grwrg   gwg   ',
  'g   rg   grrrg   gr   g',
  'wg  grg grrprrg grg  gw',
  'grg grrggrrpprggrrg grg',
  ' grggrrrrgggggrrrrggrg ',
  ' grrrpgggwwwwwgggprrrg ',
  '  ggggwwgrrwrrgwwgggg  ',
  '  gprrgggrwprrgggrrpg  ',
  '  gggggggrrpprggggggg  ',
  '    pppppgggggppppp    '
];
function bloodCrown(c,x,y,t) {
  const colors={p:'#601037',g:'#ff8146',w:'#fff5b6',r:'#ec0a44'};
  y=Math.round(y+Math.sin(t*4)*1.4);
  glow(c,x,y+6,26,'#ff154dac');
  rubyRows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++) if(colors[row[i]]) rect(c,x+i-11,y+j+1,1,1,'#370628');
  });
  rubyRows.forEach((row,j)=>{
    for(let i=0;i<row.length;i++) if(colors[row[i]]) rect(c,x+i-11,y+j,1,1,colors[row[i]]);
  });
  for(const side of [-1,1]) rect(c,x+side*7,y-1+Math.sin(t*5)*2,1,2,'#ffd382');
}
// 月面細節只繪製一次。用固定種子生成火山口及金色熔岩帶，避免每幀閃動。
let lunarDisc;
function moonTexture() {
  if(lunarDisc) return lunarDisc;
  const c=surface(112,112),rng=seed(626);
  for(let j=-54;j<=54;j++) for(let i=-54;i<=54;i++) {
    const r=Math.hypot(i,j);
    if(r>54) continue;
    const shade=Math.floor(3+2*Math.sin(i*.13+j*.09)+Math.sin(j*.3-i*.06)+rng()*2-(i+j)*.022);
    const col=r>53?'#ffdb91':r>51?'#ff7150':shade<2?'#740930':shade<4?'#a00a39':shade<6?'#cb1639':'#ee303e';
    rect(c,i+56,j+56,1,1,col);
  }
  for(let i=0;i<58;i++) {
    const a=rng()*6.28,r=rng()*42,x=56+Math.cos(a)*r,y=56+Math.sin(a)*r,size=rng()*7;
    for(let j=-size;j<=size;j++) {
      const w=Math.sqrt(size*size-j*j);
      rect(c,x-w,y+j,2*w,1,'#3d002637');
      rect(c,x+w,y+j,1,1,'#ff835e62');
    }
  }
  for(let j=0;j<9;j++) {
    const a=j*2.4;
    let x=56,y=56;
    for(let n=1;n<=5;n++) {
      const dx=56+Math.cos(a)*n*10+rng()*6-3,dy=56+Math.sin(a)*n*10+rng()*6-3;
      line(c,x,y,dx,dy,'#61062b',2);line(c,x,y,dx,dy,'#ffad6e');x=dx;y=dy;
    }
  }
  lunarDisc=c.canvas;return lunarDisc;
}
function moonSky(c,m,x,y) {
  const age=m.clock-m.moon.start,delta=m.clock-m.beatTime,burst=m.beat===13;
  const beat=Math.max(0,1-delta/.24),fade=burst?Math.max(0,1-delta/.65):Math.min(1,age*4);
  c.save();c.globalAlpha=fade;
  rect(c,x-1300,y-600,2600,1150,'#1f061fbb');
  glow(c,x,y,188,'#ed114aae');
  const r=49+beat*5+(burst?delta*85:0);
  c.drawImage(moonTexture(),x-r,y-r,r*2,r*2);
  for(let j=0;j<13;j++) {
    const a=j*Math.PI*2/13-Math.PI/2,lit=j<m.beat;
    const dx=x+Math.cos(a)*(r+6),dy=y+Math.sin(a)*(r+6);
    poly(c,[[dx,dy-3],[dx+2,dy],[dx,dy+3],[dx-2,dy]],lit?'#fff1bb':'#ab3449');
    if(burst) {
      const nx=Math.cos(a),ny=Math.sin(a);
      poly(c,[[dx,dy],[dx-ny*7,dy+nx*7],[x+nx*(100+delta*360),y+ny*(100+delta*360)]],'#ffba94bc');
    }
  }
  for(let i=0;i<48;i++) {
    const a=age*.3+i*2.4,d=(age*60+i*43)%126;
    rect(c,x+Math.cos(a)*(d+50),y+Math.sin(a)*(d+50),1+i%2,2,'#ffac70ce');
  }
  c.translate(x,y);c.scale(1+beat*.3,1+beat*.3);
  glow(c,0,0,28,'#ff8092');
  poly(c,[[-15,-4],[-12,-11],[-5,-12],[0,-7],[5,-12],[12,-11],[15,-4],[12,3],[0,15],[-12,3]],'#510429');
  poly(c,[[-12,-4],[-10,-9],[-5,-9],[0,-4],[6,-9],[11,-8],[12,-3],[9,2],[0,12],[-10,2]],'#ff174a');
  line(c,-10,-5,-7,-8,'#fff9d3',2);line(c,9,1,0,10,'#ff996b',2);
  c.restore();
}
function bloodSteel(c,x,y,n,angle) {
  c.save();c.translate(x,y);c.rotate(angle);
  const gold='#ffba62',ruby='#ed2053';
  line(c,0,-11,0,10,'#601034',3);line(c,1,-12,1,10,gold);
  if(n===4) {
    poly(c,[[0,-15],[7,-7],[4,0],[7,7],[0,15],[10,8],[8,0],[10,-8]],ruby);
    line(c,0,0,12,0,gold);
  } else if(n===2 || n===3) {
    poly(c,[[-4,-9],[3,-13],[12,-10],[17,n===3?3:-3],[7,-5],[-4,-5]],ruby);line(c,-4,-10,11,-10,gold);
    if(n===2) poly(c,[[0,-9],[-10,-13],[-10,-3],[0,-6]],ruby);
  } else {
    poly(c,[[1,-20],[-3,-7],[1,n===1?-3:3],[5,-7]],ruby);
    line(c,1,-19,-2,-7,'#fff5cb');line(c,-4,n===1?-5:3,6,n===1?-5:3,gold,2);
  }
  c.restore();
}
export function bloodBack(c,p,t,hero,center) {
  const m=readBlood(p.blood);
  if(!m) return;
  const b=m.buff;
  if(m.moon) moonSky(c,m,center,114);
  if(b.bnFlight && bloodTier(p)<9) {
    for(const side of [-1,1]) for(let n=0;n<(p.blood.sp.bnWings?3:1);n++) {
      c.save();c.translate(p.x,p.y-22);c.scale(side,1);c.rotate(n*.56+Math.sin(t*8)*.17);
      poly(c,[[2,1],[19,-23],[39,-31],[33,-15],[31,-20],[25,-8],[22,-14],[15,-4],[11,-8]],'#8f1043');
      line(c,5,-2,20,-24,'#ff2856',2);line(c,20,-24,39,-31,'#ffa37b');
      c.restore();
    }
  }
  const sea=m.waves.find(q=>['bnDomain','bnSea','bnRealm'].includes(q.key));
  if(sea || b.bnRealm) {
    const x=sea?.x??p.x;
    glow(c,x,p.y,Math.min(sea?.range??480,480),'#ff004dee',.09);
    for(let j=0;j<22;j++) {
      const h=(t*57+j*17)%56;
      rect(c,x+Math.sin(j*45)*135,p.y-h,2,6,'#ff587599');
    }
  }
  if(b.bnCopies || b.bnPuppet) {
    c.save();c.globalAlpha=.34;
    const count=b.bnCopies?12:1;
    for(let i=0;i<count;i++) {
      const a=i*6.283/count+t*.65;
      hero(c,{...p,x:p.x+Math.cos(a)*99,y:p.y-32+28*Math.sin(a),color:3},t,false);
    }
    c.restore();
  }
  if(b.bnArms) for(let n=0;n<5;n++) {
    const a=t*1.4+n*1.2566;
    bloodSteel(c,p.x+Math.cos(a)*54,p.y-36+Math.sin(a)*24,n,a+1.57);
  }
  if(p.blood.sp.bnScent) for(const o of m.field.enemies) if(o.hp>0 && o.hp<o.max) {
    const y=o.y-(o.big?75:44);
    poly(c,[[o.x,y-7],[o.x+3,y-2],[o.x,y+1],[o.x-3,y-2]],'#ff3457');
  }
}
export function bloodAvatar(c,p,t,hero,walk,stride,center) {
  const m=readBlood(p.blood),b=m?.buff||{};
  const crown=bloodTier(p)===9 && (b.bnAncestor || m?.moon);
  const rise=m?.moon?Math.min(1,(m.clock-m.moon.start)*3,m.beat===13?Math.max(0,1-(m.clock-m.beatTime)*2):1)*31:0;
  c.save();c.translate(p.x,p.y-rise);
  if(b.bnMist) c.globalAlpha=.45;
  if(b.bnGod) c.scale(1.4,1.4);
  if(b.bnWall && m.shield) {
    c.beginPath();c.ellipse(0,-24,26,34,0,0,Math.PI*2);c.strokeStyle='#ff607f';c.lineWidth=2;c.stroke();
  }
  hero(c,{...p,x:0,y:0},t,false,walk,stride);
  if(crown && !p.carry) bloodCrown(c,0,-66,t);
  c.restore();
  if(m) bloodTrails(c,m,center);
}
export function bloodTrails(c,m,center) {
  for(const v of m.trails) {
    const f=v.left/.31,x=v.to,y=v.ty;
    c.save();c.globalAlpha=Math.min(1,f*1.5);
    if(v.key==='bnMoon' || v.key==='bnRealm' || v.key==='bnChain') {
      const moon=v.key==='bnMoon';
      c.beginPath();c.moveTo(moon?center:v.x,moon?114:v.y);
      c.quadraticCurveTo(x+Math.sin(v.index*5)*48,y-80,x,y);
      c.strokeStyle='#f4184bab';c.lineWidth=3;c.stroke();c.strokeStyle='#ffe2a9';c.lineWidth=1;c.stroke();
    }
    if(['bnRain','bnSpike','bnDisaster','bnLance'].includes(v.key)) {
      const h=v.key==='bnSpike'?-1:1;
      poly(c,[[x-4,y-h*64],[x+4,y-h*64],[x,y+h*12]],'#fb124a');line(c,x,y-h*61,x,y,'#ffd795');
    } else if(v.key==='bnBats') {
      for(let j=0;j<3;j++) {
        c.save();c.translate(x+(v.x-x)*f*1.4+13*j,y+Math.sin(f*7+j*2.1)*14);
        const wing=6*Math.sin(f*17+j);
        poly(c,[[-12,wing],[-5,-4],[0,0],[6,-4],[12,wing],[7,1],[5,4],[3,3],[0,7],[-4,3],[-7,4]],'#380926');
        line(c,-10,wing,-5,-4,'#ff4772');line(c,5,-4,10,wing,'#ff4772');
        rect(c,-1,0,3,1,'#ffba65');c.restore();
      }
    } else if(v.key==='bnStorm' || v.key==='bnScythe') {
      c.translate(x,y);c.rotate(f*4+v.index*2.4);
      const scythe=v.key==='bnScythe',r=scythe?50:24;
      for(let n=0;n<(scythe?1:3);n++) {
        bloodSteel(c,r,0,scythe?3:0,0);
        c.beginPath();c.arc(0,0,r,-1.4,.2);
        c.strokeStyle='#ff315a';c.lineWidth=3;c.stroke();c.rotate(2.094);
      }
    } else if(v.key==='bnArms') bloodSteel(c,x,y,v.weapon,Math.PI);
    else {
      c.translate(x,y);c.rotate((v.index%2?1:-1)*(.6+f*.45));
      const r=v.key==='bnScythe'?62:25;
      for(const j of [-1,0,1]) {
        const dy=j*6;
        poly(c,[[-r,dy+6],[-6,dy-3],[r,dy-5],[2,dy+1]],'#ff193f');
        line(c,-12,dy+1,12,dy-4,'#ffc6a4');
      }
    }
    c.restore();
  }
}
