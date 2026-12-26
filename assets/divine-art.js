import { godScene } from '../src/divine-combat.js';
import { godById, godWeapon, hasMask } from '../src/divine-data.js';
import { godArm, deityDoll, drawMaskIcon } from './divine-doll.js';
import { glow, rect, line, textAt, poly } from './paint.js';

export function paintMasks(root) {
  for(const node of root.querySelectorAll('canvas[data-mask]')) drawMaskIcon(node.getContext('2d'),godById[node.dataset.mask]);
}
function divineRing(c,x,y,r,color,t,ratio=1) {
  c.save();c.translate(x,y);c.scale(1,ratio);c.rotate(t);
  for(const size of [r,Math.max(r*.55,r-4)]) {
    c.strokeStyle=color;c.lineWidth=1.2;c.beginPath();c.arc(0,0,size,0,Math.PI*2);c.stroke();
  }
  if(r<8) {c.restore();return;}
  for(let j=0;j<12;j++) {
    c.rotate(Math.PI/6);
    rect(c,-1,-r-3,2,7,'#ffecab');
    if(j%2) poly(c,[[-3,-r-2],[0,-r-10],[3,-r-2],[0,-r+1]],color);
  }
  c.restore();
}
function divineEye(c,x,y,r,t) {
  c.save();c.translate(x,y);glow(c,0,0,r*1.7,'#16caff66',.6);
  for(const [f,col] of [[1,'#779bca'],[.94,'#0e2d50'],[.77,'#fff9d6']])
    poly(c,[[-r*f,0],[-r*.45*f,-r*.27*f],[0,-r*.35*f],[r*.45*f,-r*.27*f],[r*f,0],[0,r*.31*f]],col);
  divineRing(c,0,0,r*.24,'#0d719e',t*2);rect(c,-2,-r*.2,4,r*.36,'#1a3f60');
  c.restore();
}
function godBeast(c,x,y,t,dir,horse,scale) {
  c.save();c.translate(x,y);c.scale(dir*scale,scale);
  const base=horse?'#862739':'#1d304d',rim=horse?'#ff965e':'#80e5ff';
  const neck=horse?12:3;
  for(const v of [-1,1]) {
    const stride=Math.sin(t*12)*4*v;
    for(const i of [-1,1]) {
      line(c,i*6,-8,i*8+stride,-3,base,3);line(c,i*8+stride,-3,i*9+stride,0,rim,2);
    }
  }
  line(c,-8,-9,-13,-12,rim,3);line(c,-13,-12,-17,-16+Math.sin(t*9)*3,base,3);
  rect(c,-9,-11,18,7,base);rect(c,-7,-11,15,2,rim);
  line(c,4,-10,7,-11-neck,base,6);line(c,6,-11,9,-10-neck,rim,2);
  rect(c,6,-14-neck,8,7,base);rect(c,12,-11-neck,5,4,base);rect(c,11,-12-neck,2,1,'#fff19e');
  poly(c,[[6,-13-neck],[5,-19-neck],[11,-14-neck]],rim);rect(c,6,-9-neck,3,3,'#ffdf70');
  c.restore();
}
function skyDragon(c,t) {
  for(let i=48;i>=0;i--) {
    const u=i*.093+t*2,x=Math.cos(u)*69,y=-80+Math.sin(u)*24+i*.58;
    rect(c,x-3,y-3,7,6,'#0e605d');rect(c,x-2,y-3,4,2,'#86febb');
    if(!(i%3)) rect(c,x,y-5,2,3,'#ffcf67');
    if(!i) {rect(c,x-6,y-6,14,12,'#218e78');line(c,x-5,y-5,x-9,y-13,'#ffdf74',2);rect(c,x+2,y-4,4,2,'#fff');rect(c,x+6,y,8,4,'#ffce6b');}
  }
}
export function godBack(c,s,p,field,t) {
  const m=godScene(p),a=p.divine,g=godWeapon(p);
  if(hasMask(p,'wukong')) {
    for(const o of [...(field.sites??[]),...(field.blocks??[]),...(field.objects??[])]) {
      if(o.done || o.hp===0 || !o.secret && !/box|chest|trap|hidden|cache|vault/i.test(o.type??'')) continue;
      const y=(o.y??p.y)-36+Math.sin(5*t)*2;
      glow(c,o.x,y,12,'#ffd86577');textAt(c,'◆',o.x,y,10,'#ffde80');
    }
  }
  if(!m) return;
  const x=p.x,y=p.y,f=a.form,asc=f===3,h=g.color;
  if(f) {
    glow(c,x,y-29,65,h+'44');
    divineRing(c,x,y-2,32+f*5,h,t,.22);
    for(let i=0;i<16;i++) {
      const v=(t*42+i*11)%80;
      rect(c,x+Math.cos(i+t*1.4)*28,y-v,1,v<50?3:1,h);
    }
    if(f>=2 || m.b.giant) {
      c.save();c.translate(x-p.dir*(asc?51:39),y-18+Math.sin(t*3)*4);c.scale(p.dir,1);
      const scale=asc || m.b.giant?2.96:2.05;
      glow(c,0,-77,109,h+'4d');
      divineRing(c,0,-scale*28,scale*20,h+'af',-t*.34);
      if(g.id==='yang' && asc) divineEye(c,25,-144,55,t);
      if(g.id==='guan') skyDragon(c,t);
      c.scale(scale,scale);c.globalAlpha=asc?.8:.52;
      deityDoll(c,g.id,t,m,0,g.id==='nezha' || m.b.arms);
      c.restore();
    }
  }
  const foe=field.enemies.find(o=>o.hp>0);
  if((f && g.id==='yang') || m.b.hound) {
    const xx=foe?foe.x-33+Math.sin(t*7)*11:x-29*p.dir;
    godBeast(c,xx,foe?.y??y,t,foe?Math.sign(foe.x-xx)||1:p.dir,false,f>=2?1.65:1);
  }
  if(m.b.horse) godBeast(c,x,y,t,p.dir,true,1.48);
  if(m.copies.length) for(let i=0;i<Math.min(6,m.copies.length);i++) {
    const dx=(i%2?1:-1)*(29+Math.floor(i/2)*17)+Math.sin(t*5+i)*6;
    c.save();c.translate((foe?.x??x)+dx,foe?.y??y);const k=asc?1.03:.68;
    c.scale(-Math.sign(dx)*k,k);c.globalAlpha=.69;deityDoll(c,'wukong',t,m,Math.sin(t*10+i));c.restore();
  }
}
export function godDoll(c,s,p,t,walk,regular,drawAbyss,drawRaidActor) {
  const m=godScene(p),g=godWeapon(p);
  if(p.carry || !m) return regular();
  if(m.b.copy) {
    const o={...m.copy,x:p.x,y:p.y,dir:p.dir,hurt:0};
    if(s.duel?.raid) {c.save();c.translate(p.x,p.y);c.scale(.54,.54);c.translate(-p.x,-p.y);drawRaidActor(c,o,s.duel,t);c.restore();}
    else drawAbyss(c,o,t);
    return;
  }
  if(!p.divine.form) regular();
  c.save();c.translate(p.x,p.y-(m.b.horse?16:0));c.scale(p.dir,1);
  if(p.divine.form) deityDoll(c,g.id,t,m,walk,g.id==='nezha' && p.divine.form===3 || m.b.arms);
  else godArm(c,g.id,.44+(p.swing?Math.sin(Math.min(1,p.swing/.26)*Math.PI)*2.2:0)-m.charge,11,-15,.84);
  c.restore();
}
export function godFront(c,p,field,t) {
  const m=godScene(p),g=godWeapon(p),h=g.color;
  for(const o of field.enemies) if(o.hp>0) {
    const y=o.y-(o.big?91:53),tag=m?.marks.get(o);
    if(hasMask(p,'yang')) textAt(c,Math.ceil(o.hp)+' / '+o.max,o.x,y,8,'#bff7ff');
    if(hasMask(p,'wukong') && !o.alert && !o.big) textAt(c,'◇',o.x,y-9,9,'#ffdf80');
    if(tag?.eye>m?.t || p.divine.form===3 && g.id==='yang') divineEye(c,o.x,y-14,16,t);
  }
  if(!m) return;
  if(m.t-m.change<.7 && (p.divine.form || m.depart)) {
    const r=(m.t-m.change)/.7;
    c.save();c.globalAlpha=1-r;
    divineRing(c,p.x,p.y-10-90*r,22+40*r,h,t,.35);
    for(let i=-3;i<=3;i++) line(c,p.x+i*8,p.y,p.x+i*8,p.y-100-r*42,h,i?1:4);
    c.restore();
  }
  for(const v of m.fx) {
    const r=(m.t-v.at)/v.life,x=v.x,y=v.y-29,d=v.dir,k=v.key;
    c.save();c.globalAlpha=Math.min(1,2*(1-r));c.translate(x,y);
    if(k==='gdRay' || k==='gdEye') {
      if(k==='gdEye') divineEye(c,0,-56,38,t);
      else {
        glow(c,0,0,42,'#91ffffaa');rect(c,-8,-196,16,218,'#49bfff7e');rect(c,-3,-196,6,215,'#f4ffff');
        for(let i=-2;i<=2;i++) line(c,i*18,-135,i*4,12,'#96f9ff',1);
      }
    } else if(k==='gdLotus' || k==='gdWheel' || k==='gdRing') {
      if(k==='gdRing') divineRing(c,(v.from-x)*(1-r),-22*Math.sin(Math.PI*r),11,'#ffd777',t*10);
      else {
        for(let i=0;i<9;i++) {
          c.rotate(Math.PI*2/9);const len=60*(1-r)+14;
          poly(c,[[0,0],[-11,len*.7],[0,len],[12,len*.6]],'#ff394ba3');line(c,0,0,0,len,'#ffcc50',2);
        }
        glow(c,0,0,20+r*80,'#fff1b9d9');
      }
    } else if(['gdGiant','gdEnd','gdRift'].includes(k)) {
      godArm(c,k==='gdGiant'?'wukong':'xing',Math.PI*(.1+Math.min(1,r*2)*.85),0,-90,2.7);
      for(let j=0;j<12;j++) {
        const dx=(j-6)*19*r;
        line(c,dx,28,dx+Math.sin(j)*23,14-Math.sin(r*Math.PI)*((j%4)*11),h,3);
      }
      glow(c,0,26,130,h+'ce',.35);
    } else if(['gdStop','gdFear','gdCry','gdBody','gdArms','gdArmy','gdChange'].includes(k)) {
      divineRing(c,v.from-x,2,12+r*75,h,t);
    } else if(k==='gdDragon' || k==='gdDuel' || k==='gdReturn') {
      skyDragon(c,t);line(c,-d*110,32,d*110,-32,'#faffce',3);line(c,-105,18,105,-18,h,2);
    } else {
      if(k!=='swing') line(c,v.from-x,6,0,-5,k==='gdSilk'?'#ff274a':h,3);
      c.scale(d,1);c.rotate((r-.5)*1.5);
      for(let j=0;j<8;j++) {
        c.strokeStyle=j===3?'#fffbdc':h+'a0';c.lineWidth=1.3;
        c.beginPath();c.arc(-22,5,24+j,-1.65+r,.2+r);c.stroke();
      }
    }
    c.restore();
  }
}
