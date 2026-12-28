import { glow, poly, rect } from './paint.js';
import { inkStar, inkStroke, inkBeam, inkSweep, inkCrater, inkBurst, godFire, godOut } from './divine-ink.js';
import { heavenEye, jadeDragon } from './divine-finish.js';
import { deityDoll } from './divine-doll.js';

const fullCircle=Math.PI*2;
function firePetal(c,r,width,tilt) {
  c.save();c.rotate(tilt);c.scale(width,r);
  poly(c,[[0,0],[-.85,-.34],[-.93,-.69],[-.41,-.78],[0,-1],[.92,-.61],[.82,-.29]],'#b41442');
  poly(c,[[0,0],[-.63,-.36],[-.61,-.6],[0,-.99],[.74,-.53],[.52,-.26]],'#ff5627');
  poly(c,[[0,0],[-.52,-.4],[0,-.76],[.03,-.57],[.44,-.46]],'#ffc23b');
  poly(c,[[0,0],[-.14,-.21],[0,-.62],[.24,-.32]],'#fff8bc');
  c.restore();
}
// 依序點亮八道天門或九瓣業火。只標示最近一次有效命中的敵人。
function markedFoe(c,m,t) {
  const o=m.focus;
  if(!o || !(o.hp>0)) return;
  const d=m.marks.get(o),n=d?.stacks;
  if(!n) return;
  const eye=m.tag==='yang',size=eye?8:9,hot=eye?n>=24:n>=9;
  const r=(o.big?57:36)+2*Math.sin(t*5);
  c.save();c.translate(o.x,o.y-(o.big?45:29));c.rotate(t*(eye?.54:-.45));
  for(let i=0;i<size;i++) {
    c.rotate(fullCircle/size);
    c.save();c.translate(0,-r);
    if(i*(eye?3:1)>=n) rect(c,-1,-3,2,6,'#fff8c479');
    else if(eye) {
      glow(c,0,0,12,'#3fa7ffe0');
      for(let j=0;j<3 && j+i*3<n;j++) rect(c,-5,-4+j*4,10,2,j===1?'#f8fcff':'#59ebff');
      inkStroke(c,[[-7,1],[0,-9],[7,1]],'#d3fbff',1);
    } else firePetal(c,hot?22:14,hot?7:5,.26);
    c.restore();
  }
  if(hot) for(let i=0;i<3;i++) inkSweep(c,0,0,r+10,i*fullCircle/3,1.55,2,godFire[m.tag]);
  c.restore();
}
function jadeOrbs(c,p,m,t) {
  for(let i=0;i<(m.souls||0);i++) {
    const phase=fullCircle*i/3+t*1.7,x=p.x+Math.cos(phase)*45,y=p.y-45+Math.sin(phase)*27;
    inkSweep(c,p.x,p.y-45,45,phase-1,1,4,godFire.guan,0,.6);
    glow(c,x,y,17,'#36facdbb');
    inkStar(c,x,y,9,'#9effe3',phase);
    inkStar(c,x,y,5,'#fffba9',phase+.4);
  }
}
function warShield(c,p,m) {
  const k=m.t-(m.guard??-1),pulse=k<.45?1-k/.45:0,roar=m.roar>m.t;
  if(!roar && !m.drum && !pulse) return;
  c.save();c.translate(p.x,p.y-31);
  if(pulse) inkBurst(c,24*p.dir,0,k/.45,godFire.xing,.9,8);
  c.rotate(m.t*.45);
  for(let i=0;i<6;i++) {
    c.rotate(fullCircle/6);
    const bright=i<(m.drum||0);
    c.save();c.translate(0,-42-pulse*18);
    if(bright || roar) glow(c,0,0,15,'#ff792993');
    poly(c,[[-8,-6],[8,-6],[7,5],[0,10],[-7,5]],bright?'#ffe38a':'#944323');
    poly(c,[[-6,-4],[6,-4],[5,4],[0,8],[-5,4]],bright?'#a6331d':'#371932');
    inkStroke(c,[[-4,0],[0,4],[4,0]],bright?'#fff5c9':'#bf6034',2);
    c.restore();
  }
  c.restore();
}
export function traitAura(c,p,m,t) {
  if(m.tag==='yang'||m.tag==='nezha') markedFoe(c,m,t);
  if(m.tag==='guan') jadeOrbs(c,p,m,t);
  if(m.tag==='xing') warShield(c,p,m);
}
// 被動有獨立軌跡與命中點，不搶走玩家正在播放的出招動作。
export function traitFlash(c,v,r) {
  const k=v.key,fire=godFire[v.weapon],u=godOut(r),arc=Math.sin(Math.PI*r);
  c.save();c.scale(v.dir,1);
  switch(k) {
    case 'spear':case 'twinSpear':case 'verdict': {
      const full=k==='verdict';
      if(full) heavenEye(c,0,-92,23+20*arc,r);
      if(k==='twinSpear') {
        c.save();c.globalAlpha*=.65;c.translate(-92+66*u,-17);c.scale(.84,.84);
        deityDoll(c,'yang',r,{t:r,actions:[{basic:true,at:0,life:1,period:1,combo:1}]});
        c.restore();
      }
      for(let j=-1;j<=1;j++) {
        const dx=(full?j*97:-109)*(1-u),dy=(full?-133:j*36-28)*(1-u);
        inkBeam(c,dx,dy,full?-j*73*u:85*u,full?58*u:(27-j*34)*u,full?8:4,fire);
      }
      inkStar(c,0,0,23*arc,fire[2],r);
      break;
    }
    case 'ringEcho':case 'twinWheel':case 'bloom':
      if(k==='bloom') {
        c.save();c.translate(0,28);c.scale(1,.76);
        for(let i=-4;i<=4;i++) firePetal(c,(48+72*arc)*(1-Math.abs(i)*.05),15,i*(.12+.3*u));
        c.restore();
      }
      for(const dir of [-1,1]) {
        inkSweep(c,dir*(k==='twinWheel'?41:12)*u,0,18+37*u,dir*r*7,4.9,5,fire,.5*dir,.72);
      }
      inkBurst(c,0,0,r,fire,1,8);
      break;
    case 'dragonGate':case 'jadeBlade':case 'dragonFang':
      if(k==='dragonGate' || k==='dragonFang') jadeDragon(c,-84+194*u,18-22*u,r,k==='dragonGate'?.9:.54);
      for(const dir of [-1,1]) inkSweep(c,0,5,42+55*u,-2.3+u,3.7,8,fire,dir*.74,.32);
      inkBeam(c,-102,58,118,-66,5*arc,fire);
      break;
    case 'warDrum':case 'warAxe':
      inkCrater(c,0,31,r,fire,k==='warAxe'?1.3:.76);
      for(let i=0;i<6;i++) {
        c.rotate(fullCircle/6);
        inkBeam(c,0,-8,0,-(k==='warAxe'?154:72)*u,6*arc,fire);
      }
      inkBurst(c,0,0,r,fire,1,9);
      break;
  }
  c.restore();
}
