import { heavenStage } from './legend-arts.js';
import { traitAura } from './divine-chain-art.js';
import { sageArmy, sageAura, sageStaff } from './wukong-art.js';
import { sageWeak } from '../src/wukong.js';
import { sageFocus } from '../src/wukong-data.js';
import { divineStrikes, divineInscription } from './divine-strikes.js';
import { shrinePose } from './divine-motion.js';
import { heavenEye, jadeDragon } from './divine-finish.js';
import { godFire, godOut, inkBeam, inkStar, inkSweep, inkBurst, inkStroke, inkRibbon } from './divine-ink.js';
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
function godBeast(c,x,y,t,dir,horse,scale) {
  c.save();c.translate(x,y);c.scale(dir*scale,scale);
  const hide=horse?'#962638':'#233d66',shade=horse?'#481634':'#111932',rim=horse?'#ff8240':'#76ebff';
  const pace=t*(horse?14:17),h=horse?7:0;
  const leg=(sign,side)=>{
    const u=pace+side*1.8+sign*.84;
    const a=sign*8,b=a+Math.sin(u)*5,foot=b+Math.cos(u)*4,lift=Math.min(0,Math.sin(u)*5);
    const pts=[[a,-7-h],[b,-4-h*.5+lift],[foot,lift]];
    inkStroke(c,pts,'#100f21',4);inkStroke(c,pts,side===1?hide:shade,2.5);
    rect(c,foot-1,lift-2,4,2,rim);rect(c,b-1,-6-h*.5+lift,3,2,side===1?'#ffcc65':shade);
  };
  for(const i of [-1,1]) leg(i,-1);
  c.translate(0,-h+Math.sin(pace)*1.4);
  const tail=Array.from({length:11},(_,j)=>[-8-j*1.9,-9-j*.55+Math.sin(t*10-j*.39)*j*.49]);
  inkRibbon(c,tail,horse?3.6:2.4,[shade,hide,rim]);
  poly(c,[[-13,-12],[-9,-16],[1,-14],[11,-17],[15,-10],[10,-4],[-9,-5],[-13,-8]],shade);
  poly(c,[[-12,-12],[-9,-15],[1,-12],[11,-16],[10,-8],[2,-6],[-8,-8]],hide);
  inkStroke(c,[[-11,-13],[-8,-15],[3,-13],[8,-15]],rim,1.4);
  for(let i=0;i<3;i++) poly(c,[[9,-14-i*3],[1-i*2,-12-i*4+Math.sin(t*13+i)*2],[12,-18-i*4]],i%2?hide:rim);
  if(horse) {
    poly(c,[[4,-13],[9,-24],[14,-26],[15,-17],[10,-6]],hide);
    rect(c,-7,-16,12,7,'#285959');rect(c,-7,-12,12,2,'#ffcf68');
  }
  c.save();c.translate(12,horse?-23:-15);
  poly(c,[[-6,2],[-5,-9],[0,-5],[3,-8],[5,-2],[11,1],[10,5],[5,6],[0,5],[-4,8]],shade);
  poly(c,[[-5,1],[-4,-6],[1,-1],[5,-1],[9,2],[7,4],[2,3],[0,6]],hide);
  inkStroke(c,[[-4,-7],[-1,-3],[4,-1],[7,2]],rim,1.4);
  rect(c,2,0,3,1,'#fffba8');rect(c,7,4,3,1,'#fff3cd');
  inkStroke(c,[[-6,1],[-3,6],[0,7]],'#ffcf68',2);
  if(!horse) inkBeam(c,3,0,-16,-3,1.1,godFire.yang);
  c.restore();c.restore();
  c.save();c.translate(x,y);c.scale(dir*scale,scale);
  for(const i of [-1,1]) leg(i,1);
  c.restore();
}
// 正式副本結算後戰鬥時鐘停止，拾取階段只保留神像待機，避免招式蓋住掉落物。
function shrineStage(s,p) {
  const m=godScene(p);
  return m && s.duel?.result?{t:m.t,change:-1,actions:[],copies:[],b:{},fx:[],charge:0}:m;
}
export function godBack(c,s,p,field,t) {
  const m=shrineStage(s,p),a=p.divine,g=godWeapon(p);
  if(hasMask(p,'wukong')) {
    for(const o of [...(field.sites??[]),...(field.blocks??[]),...(field.objects??[])]) {
      if(o.done || o.hp===0 || !o.secret && !/box|chest|trap|hidden|cache|vault/i.test(o.type??'')) continue;
      const y=(o.y??p.y)-36+Math.sin(5*t)*2;
      glow(c,o.x,y,12,'#ffd86577');textAt(c,'◆',o.x,y,10,'#ffde80');
    }
  }
  if(!m) return;
  const x=p.x,y=p.y,f=a.form,asc=f===3,h=g.color,colors=godFire[g.id],age=m.t-m.change;
  const final=m.actions.findLast(v=>v.ultimate);
  const born=m.actions.length?1:godOut(age*2.7);
  if(final) {
    heavenStage(c,final,m.t-final.at);
    const r=(m.t-final.at)/final.life;
    c.save();c.globalAlpha*=Math.sin(Math.PI*r)*.56;
    glow(c,final.x,final.y-62,380,'#040420',.78);
    glow(c,final.x,final.y-38,152,colors[0]+'91');
    c.restore();
  }
  sageArmy(c,p,m,field,t);
  if(f) {
    glow(c,x,y-29,65,h+'44');
    divineRing(c,x,y-2,32+f*5,h,t,.22);
    for(let i=0;i<16;i++) {
      const v=(t*42+i*11)%80;
      rect(c,x+Math.cos(i+t*1.4)*28,y-v,1,v<50?3:1,h);
    }
    if(age<.65 && !m.depart) {
      const grow=godOut(age*3),fade=1-(age/.65)**2;
      c.save();c.globalAlpha*=fade;
      glow(c,x,y-81,102,colors[1]+'c9',1.45);
      for(let i=0;i<12;i++) {
        const dx=(i%2?1:-1)*(20+7*i)*grow;
        inkBeam(c,x+dx*.32,y,x+dx,y-(106+i*23%100)*grow,1+i%4,colors);
        inkStar(c,x+dx,y-(106+i*23%100)*grow,3+i%5,colors[2],i);
      }
      divineRing(c,x,y-49-grow*34,12+59*grow,colors[1],age*3);
      c.restore();
    }
    sageAura(c,p,m,t);
    traitAura(c,p,m,t);
    if(f>=2 || m.b.giant) {
      const pose=shrinePose(m,g.id,t,.065),pulse=Math.sin(pose.progress*Math.PI);
      // 直向窄螢幕讓法相升至肩後，預留盾緣、後擺刀尖和六臂的寬度。
      const compact=c.canvas?.width<445;
      const scale=(asc || m.b.giant?2.65:1.97)*(.74+.26*born)*(compact?.82:1);
      const rear=compact?23:asc?65:49;
      c.save();c.translate(x-p.dir*(rear-pulse*8),y-(compact?48:22)+Math.sin(t*3)*4+(1-born)*34);c.scale(p.dir,1);
      c.globalAlpha*=born;
      glow(c,0,-72,128,colors[0]+'85');
      divineRing(c,0,-scale*28,scale*22,h+'c9',-t*.34);
      for(let i=0;i<8;i++){
        const theta=t*.45+i*Math.PI/4;
        inkStar(c,Math.cos(theta)*scale*22,-scale*28+Math.sin(theta)*scale*22,4+i%2*3,colors[2],theta);
      }
      if(g.id==='yang' && asc) heavenEye(c,0,-scale*64,scale*13,t);
      if(g.id==='guan' && (m.b.dragon || m.charge>.3)) jadeDragon(c,54,-112,t,.68);
      if(pulse>.15 && !pose.v?.basic) {
        c.save();c.globalAlpha*=.68*pulse;
        inkSweep(c,12,-48,121,-2.2+pose.progress,2.65,9,colors,.03,pose.step==='rise'?-.67:.61);
        c.restore();
      }
      c.scale(scale,scale);c.globalAlpha*=asc?.94:.7;
      deityDoll(c,g.id,t,m,0,g.id==='nezha' || m.b.arms,.065);
      c.restore();
    }
  }
  sageStaff(c,m);
  const foe=field.enemies.find(o=>o.hp>0);
  if((f && g.id==='yang') || m.b.hound) {
    const leap=m.fx.findLast(v=>v.key==='dog'),q=leap?Math.sin(Math.PI*(m.t-leap.at)/leap.life):0;
    const xx=foe?foe.x-(49-q*31)*p.dir:x-29*p.dir;
    godBeast(c,xx,(foe?.y??y)-q*29,t,p.dir,false,f>=2?1.65:1);
  }
  if(m.b.horse) godBeast(c,x,y,t,p.dir,true,1.48);
  if(m.copies.length) for(let i=0;i<Math.min(6,m.copies.length);i++) {
    const dx=(i%2?1:-1)*(29+Math.floor(i/2)*17)+Math.sin(t*5+i)*6;
    c.save();c.translate((foe?.x??x)+dx,foe?.y??y);const k=asc?1.03:.68;
    c.scale(-Math.sign(dx)*k,k);c.globalAlpha=.69;deityDoll(c,'wukong',t+i*.124,m,Math.sin(t*10+i),false,.026*i);c.restore();
  }
}
export function godDoll(c,s,p,t,walk,regular,drawAbyss,drawRaidActor) {
  const m=shrineStage(s,p),g=godWeapon(p);
  if(p.carry || !m) return regular();
  const {pose}=shrinePose(m,g.id,t);
  if(!p.divine.form) {
    if(p.seated) regular();
    else {
      c.save();c.translate(p.x+pose[0]*p.dir*.53,p.y+pose[1]*.52);c.rotate(pose[2]*p.dir*.52);
      c.translate(-p.x,-p.y);regular();c.restore();
    }
  }
  c.save();c.translate(p.x,p.y-(m.b.horse && !p.seated?16:0));c.scale(p.dir,1);
  if(g.id==='guan' && m.charge) {
    glow(c,9,-23,38,'#26ffc294');
    for(let i=0;i<7;i++) {
      const a=i*.898+t*7,d=(1-Math.min(1,m.charge))*56;
      inkBeam(c,9+Math.cos(a)*d,-23+Math.sin(a)*d,9,-23,2,godFire.guan);
    }
  }
  if(m.sage===3 && sageFocus(p.divine)>=100) {
    const {pose:v}=shrinePose(m,g.id,t);
    c.save();c.translate(v[3],v[4]);c.rotate(v[5]);
    for(let i=0;i<9;i++) {
      const y=(i-5)*7;
      inkBeam(c,0,y,Math.sin(i+t*9)*5,y-9-(i*7+t*35)%14,3,godFire.wukong);
    }
    c.restore();
  }
  if(p.divine.form) deityDoll(c,g.id,t,m,walk,g.id==='nezha' && p.divine.form===3 || m.b.arms,0,p.seated);
  else godArm(c,g.id,pose[5],pose[3]*.88,pose[4],pose[7]*.88,!!p.swing);
  c.restore();
}
// 三炷香在腳邊升起，餘燼與金煙只在本次祈願期間繪製。
function incenseGlow(c,p,age) {
  if(!(age>=0 && age<1.15))return;
  const r=age/1.15;
  c.save();c.translate(p.x,p.y-4);
  c.globalAlpha=Math.min(1,age*12,(1-r)*3);
  divineRing(c,0,0,20+30*r,'#f7bc52',age,.23);
  c.translate(p.dir*21,-4-9*r);
  glow(c,0,-18,30,'#ffae3875',1.3);
  for(const n of [-1,0,1]){
    const x=n*5,y=-30+Math.abs(n)*4;
    line(c,n*3,-6,x,y,'#772832',2);
    line(c,x,y,x,y+9,'#efbe63');
    rect(c,x,y-2,2,3,'#ff673b');rect(c,x,y-2,2,1,'#ffffcd');
    for(let i=0;i<24;i++){
      const f=(i/24+r)%1;
      const drift=n*f*7+Math.sin(10*f+n+7*r)*(1+f*4);
      rect(c,x+drift,y-3-f*(20+23*r),2,2,f>.7?'#ffe9ac52':'#fff2bfaa');
    }
  }
  for(const d of [-1,1]){
    rect(c,d*5-1,-1,3,3,'#ac5d30');
    rect(c,d*10-1,-9,3,5,'#d38d3d');
  }
  rect(c,-8,-7,17,7,'#83302b');rect(c,-10,-9,21,3,'#ffcc68');
  rect(c,-6,-2,13,2,'#d58a37');rect(c,-2,-6,5,4,'#ffde79');
  c.restore();
}
export function godFront(c,p,field,t) {
  const m=godScene(p),g=godWeapon(p),h=g.color;
  for(const o of field.enemies) if(o.hp>0) {
    const y=o.y-(o.big?91:53),tag=m?.marks.get(o);
    if(hasMask(p,'yang')) textAt(c,Math.ceil(o.hp)+' / '+o.max,o.x,y,8,'#bff7ff');
    if(hasMask(p,'wukong')) {
      if(sageWeak(o,m?.duel) || tag?.stopped>m?.t) textAt(c,'◆ 弱點',o.x,y-12,9,'#ffdd70');
      else if(!o.alert && !o.big) textAt(c,'◇',o.x,y-9,9,'#ffdf80');
    }
    if(tag?.pinned>m?.t) textAt(c,(tag.crack>m.t?'鎮壓 ':'定身 ')+(tag.pinned-m.t).toFixed(1),o.x,y-24,9,'#a1fff3');
    if(tag?.eye>m?.t || p.divine.form===3 && g.id==='yang') heavenEye(c,o.x,y-14,16,t);
  }
  if(!m) return;
  if(m.t-m.change<.7 && (p.divine.form || m.depart)) {
    const r=(m.t-m.change)/.7;
    c.save();c.globalAlpha=(1-r)*(m.actions.length?.32:1);
    const colors=godFire[g.id];
    divineRing(c,p.x,p.y-10-90*r,22+40*r,h,t,.35);
    inkBurst(c,p.x,p.y-18,r,colors,1.45,20);
    for(const dir of [-1,1]) inkSweep(c,p.x,p.y-8-r*29,29+47*r,t*4+dir*1.57,3.5,3.6,colors,dir*.23,.34);
    for(let i=-3;i<=3;i++) line(c,p.x+i*8,p.y,p.x+i*8,p.y-100-r*42,h,i?1:4);
    c.restore();
  }
  divineStrikes(c,m,g.id);
  if(!p.divine.form)incenseGlow(c,p,m.t-m.prayer);
}
export function godCaption(c,p,w,zoom,inset) {
  const m=godScene(p),v=m?.actions.findLast(o=>o.ultimate || o.staff);
  if(v) divineInscription(c,v,m.t-v.at,w,zoom,inset);
}
