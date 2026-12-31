import { bloodPose } from './blood-motion.js';
import { bloodThrone, bloodKingdom } from './blood-throne.js';
import { moonSky } from './blood-moon.js';
import { bloodRend, bloodStream, bloodGate, bloodPulseHeart, bloodAura } from './blood-flow.js';
import { dollHeight } from './doll.js';
import { BASE } from '../src/data.js';
import { glow, line, poly, rect } from './paint.js';
import { readBlood } from '../src/blood-state.js';
import { bloodTier } from '../src/blood-data.js';

// 以手部為錨點，前後手分別按出招相位伸展。手套與身上時裝仍取自紙娃娃。
export function bloodClaws(c,p,t,hand) {
  for(const side of [-1,1]) {
    const reach=p.swing?Math.sin(Math.PI*Math.min(1,p.swing/.23))*(side===(p.combo?1:-1)?1:.28):0;
    const x=side*11+reach*13,y=-13+Math.sin(t*5+side)*1.5-reach*7;
    c.save();c.translate(x,y);c.rotate(side===1?.5-reach*1.1:2.14+reach);
    if(reach>.15){
      for(const d of [-4,0,4])poly(c,[[10,d+2],[20,d-4],[26+8*reach,d-9],[20,d]],'#fe345eaa');
    }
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
export function bloodFrame(p,mid,w,zoom,lift) {
  const width=w/zoom+4,top=BASE-BASE/zoom-lift-2,compact=w<340;
  const side=p.x<mid-width*.29?1:-1;
  const mx=mid+side*(compact?0:Math.min(148,w*.23)/zoom);
  const my=top+(compact?88:115)/zoom;
  const pose=bloodPose(p,readBlood(p.blood));
  const heroTop=p.y-(pose?.rise||0)-(pose?.moon?75:114);
  return {mid,mx,my,compact,top,left:mid-width/2,width,zoom,floor:BASE,pose,heroTop,heroX:p.x};
}
export function bloodBack(c,p,t,hero,frame) {
  const m=readBlood(p.blood);
  if(!m) return;
  const b=m.buff;
  const q=frame.pose;
  if(q?.realm) bloodKingdom(c,p,q,frame);
  if(q?.moon) moonSky(c,m,q,frame);
  if(b.bnFlight && bloodTier(p)<9) {
    for(const side of [-1,1]) for(let n=0;n<(p.blood.sp.bnWings?3:1);n++) {
      c.save();c.translate(p.x,p.y-22);c.scale(side,1);c.rotate(n*.56+Math.sin(t*8)*.17);
      poly(c,[[2,1],[19,-23],[39,-31],[33,-15],[31,-20],[25,-8],[22,-14],[15,-4],[11,-8]],'#8f1043');
      line(c,5,-2,20,-24,'#ff2856',2);line(c,20,-24,39,-31,'#ffa37b');
      c.restore();
    }
  }
  const sea=m.waves.find(q=>['bnDomain','bnSea','bnRealm'].includes(q.key));
  if(sea && !b.bnRealm) {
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
  if(q?.arms && !q.moon) for(let n=0;n<5;n++) {
    const a=(n-2)*.79;
    const x=p.x+Math.sin(a)*(54+q.throne*18),y=p.y-q.rise-32-Math.cos(a)*(65+q.throne*41)+Math.sin(t*4+n)*3;
    bloodGate(c,x,y,t,n);
    const active=m.trails.find(v=>v.key==='bnArms' && v.weapon===n);
    const dir=active?Math.atan2(active.ty-y,active.to-x)+Math.PI/2:.42*a;
    if(active) {
      const progress=1-active.left/.31;
      const u=Math.min(1,progress*1.36);
      const dx=active.to-x,dy=active.ty-y-36*Math.sin(Math.PI*u);
      c.save();c.globalAlpha*=1-progress;
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx*u*.5,y+(dy-50)*u*.5,x+dx*u,y+dy*u);
      c.strokeStyle='#ff2a51';c.lineWidth=2;c.stroke();
      bloodSteel(c,x+dx*u,y+dy*u,n,dir);c.restore();
    }
    c.save();c.globalAlpha*=active?1-active.left/.31:1;
    bloodSteel(c,x,y,n,dir);c.restore();
  }
  if(p.blood.sp.bnScent) for(const o of m.field.enemies) if(o.hp>0 && o.hp<o.max) {
    const y=o.y-(o.big?75:44);
    poly(c,[[o.x,y-7],[o.x+3,y-2],[o.x,y+1],[o.x-3,y-2]],'#ff3457');
  }
}
export function bloodAvatar(c,p,t,hero,walk,stride,frame) {
  const m=readBlood(p.blood),b=m?.buff||{};
  const q=frame.pose;
  if(q?.crown && !q.moon && m.echoes) for(const e of m.echoes) {
    const opacity=1-(q.t-e.at)/.25;
    if(opacity<=0 || Math.abs(e.x-p.x)<4 || Math.abs(e.x-p.x)>98) continue;
    c.save();c.globalAlpha=opacity*.32;
    hero(c,{...p,x:e.x,y:e.y-q.rise,dir:e.dir,bloodPose:q,color:3,seated:false},t,false,walk,stride);
    glow(c,e.x,e.y-q.rise-32,43,'#ff003c');c.restore();
  }
  if(m) bloodTrails(c,m,frame,p);
  // 騎乘時不另外套用血裔浮空／王座高度；放大以鞍面為中心。
  c.save();c.translate(p.x,p.y-(p.seated?0:q?.rise||0));
  if(b.bnGod) {
    if(p.seated)c.translate(0,-5);
    c.scale(1.4,1.4);
    if(p.seated)c.translate(0,5);
  }
  if(b.bnWall && m.shield) {
    c.beginPath();c.ellipse(0,-24,26,34,0,0,Math.PI*2);c.strokeStyle='#ff607f';c.lineWidth=2;c.stroke();
  }
  if(q) {if(!p.seated)bloodThrone(c,q);bloodAura(c,q);}
  c.save();c.globalAlpha*=1-(q?.mist||0)*.75;
  hero(c,{...p,x:0,y:0,bloodPose:q},t,false,walk,stride);
  c.restore();
  if(q?.crown) {
    c.save();c.translate(-6*p.dir*q.chin,-dollHeight(p.look?.hat)-14+q.chin*2);
    c.scale(q.crown*1.18,q.crown*1.18);bloodCrown(c,0,0,t);c.restore();
  }
  if(q) bloodPulseHeart(c,q);
  c.restore();
}
export function bloodTrails(c,m,frame,p) {
  for(const v of m.trails) {
    const f=v.left/.31,x=v.to,y=v.ty;
    if(p && m.moon && (v.key!=='bnMoon' || m.beat===13 || m.beat===12 && f<.54)) continue;
    c.save();c.globalAlpha=Math.min(1,f*1.5);
    if(p && frame.pose && !m.moon && (v.key==='basic' || v.key==='bnDrain' || v.key==='bnBite')) {
      bloodStream(c,v,frame.pose,p);
    }
    if(v.key==='bnMoon' || v.key==='bnRealm' || v.key==='bnChain') {
      const moon=v.key==='bnMoon';
      c.beginPath();c.moveTo(moon?frame.mx:v.x,moon?frame.my:v.y);
      c.quadraticCurveTo(x+Math.sin(v.index*5)*48,y-80,x,y);
      c.strokeStyle='#f4184bab';c.lineWidth=3;c.stroke();c.strokeStyle='#ffe2a9';c.lineWidth=1;c.stroke();
    }
    if((v.key==='basic' && frame.pose?.tier>=6 && p) || ['bnRip','bnEdge','bnBite'].includes(v.key)) bloodRend(c,v);
    else if(['bnRain','bnSpike','bnDisaster','bnLance'].includes(v.key)) {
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
    } else if(v.key==='bnArms') {
      glow(c,x,y,19*f,'#ff3155');
      for(let j=0;j<6;j++) {
        const a=j*1.047+v.weapon;
        line(c,x+Math.cos(a)*6,y+Math.sin(a)*6,x+Math.cos(a)*(24-f*13),y+Math.sin(a)*(24-f*13),'#ffde86');
      }
    }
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
