import { traitFlash } from './divine-chain-art.js';
import { sageFlash } from './wukong-art.js';
import { divineArts } from '../src/divine-data.js';
import { rect, glow, poly, textAt } from './paint.js';
import { godClamp, godOut, godFire, inkStar, inkBeam, inkSweep, inkStroke, inkRibbon, inkBurst, inkCrater } from './divine-ink.js';
import { jadeDragon, heavenEye, shrineFinal } from './divine-finish.js';

function shrineSwing(c,v,s,colors) {
  const r=s/v.life,u=godOut(s/v.period),j=v.staffStep??v.combo%3,id=v.weapon;
  const range=Math.max(54,Math.min(130,Math.abs(v.x-v.from)+18));
  c.save();c.translate(v.from,v.fy-18);c.scale(v.dir,1);c.globalAlpha*=1-r*r;
  if(id==='yang' || id==='nezha') {
    for(let i=0;i<3;i++) {
      const f=godOut((r-i*.105)*2);
      if(f<=0) continue;
      const dy=(i-1)*16*(j%2?-1:1);
      inkBeam(c,5+21*r,-dy*.4,range*f,dy-8,4.5-i*.65,colors);
      inkStar(c,range*f,dy-8,6*(1-r),colors[2],.53);
    }
    if(id==='nezha' && j===2) inkSweep(c,6,0,range,-2.6+u*2.1,3.5,5,colors,-.11,.31);
  } else if(id==='wukong') {
    if(j===3) {
      inkSweep(c,4,9,range,-2.5+u*1.9,2.27,8,colors,0,1.1);
      inkCrater(c,range,15,(r-.28)/.65,colors,.74);
    } else if(j===2) {
      for(let sign of [-1,1]) inkSweep(c,0,-6,range+15,(1+sign)*1.57+u*3,2.7,7,colors,.1,.28);
    } else {
      inkSweep(c,2,-3,range,-2.36+u,2.36,6,colors,-.03,j===1?-.74:.74);
      inkBeam(c,14,-4,range*u,-6+(j?1:-1)*Math.cos(u*3)*14,3,colors);
    }
  } else if(id==='guan') {
    const charge=v.charge/.85;
    inkSweep(c,14+u*range*.52,-9,76+charge*50, -2.1+u*.55,2.24,7+charge*9,colors,.06,v.combo%2?-1:1);
    if(charge>.35) inkBeam(c,-46,18,range+120,-60,8*charge,colors);
  } else {
    if(v.combo%2) {
      inkSweep(c,5,-6,range,-2.36+u*2,3.2,7,colors,.1,.37);
      inkBeam(c,0,0,range,0,6,colors);
    } else {
      inkSweep(c,6,0,range,-2.8+u,2.4,8,colors);
      inkCrater(c,range-24,18,r,colors,.61);
    }
  }
  c.restore();
}
function shrineDash(c,v,r,colors) {
  const dx=v.end-v.from,dy=v.fy-20;
  for(let j=0;j<7;j++) {
    const y=dy-27+j*6+Math.sin(j*12)*4;
    inkBeam(c,v.from+dx*r*.63,y,v.end+v.dir*(13+j*3),y-5,2+j%3,colors);
  }
  if(v.key==='gdCloud') for(let i=0;i<6;i++) {
    const x=v.from+dx*i/6;
    inkSweep(c,x,dy+18-r*15,11+i*2,i+r*4,5.5,2,colors,0,.5);
  }
  if(v.key==='gdHorse' || v.key==='gdRam') inkCrater(c,v.end,v.fy,r,colors,.84);
  if(v.key==='gdWheel') for(let j=0;j<4;j++) inkBurst(c,v.from+dx*j/3,dy,(r-.12*j)*1.6,colors,.93,8);
}
function shrineSeal(c,x,y,mark,r,colors) {
  c.save();c.translate(x,y);const d=godOut(r*4);c.scale(d,d);
  glow(c,0,0,64,colors[0]+'c8');
  for(let i=0;i<2;i++) inkSweep(c,0,0,40+8*i,Math.PI*i+r*6,4.7,2,colors);
  textAt(c,mark,1,2,32,'#16132e');textAt(c,mark,0,0,32,colors[2]);c.restore();
}
function shrineSkill(c,v,s,colors) {
  const k=v.key,r=s/v.life,u=godOut(r),x=v.x,y=v.y-33;
  c.save();c.globalAlpha*=1-r*r;
  if(v.end!==v.from) shrineDash(c,v,r,colors);
  switch(k) {
    case 'gdCloud': inkSweep(c,v.end,v.fy-19,54,u*4,4.8,5,colors,.12,.65);break;
    case 'gdArmy':
      for(const sign of [-1,0,1]) inkBeam(c,x+sign*76,y-63+Math.abs(sign)*44,x,y,6,colors);
      inkBurst(c,x,y,r,colors,1.1);break;
    case 'gdStop': shrineSeal(c,x,y-12,'定',r,colors);break;
    case 'gdChange': shrineSeal(c,v.from,v.fy-42,'鎮',r,colors);break;
    case 'gdEye': heavenEye(c,x,y-62,38*u+1,s);break;
    case 'gdFlash':
      for(let i=0;i<4;i++) if(s>=i*.065) inkBeam(c,x-87,y-29+i*15,x+96,y+24-i*15,3,colors);
      break;
    case 'gdHound':
    case 'gdBody':
      for(let i=0;i<3;i++) {
        const j=i-1;
        if(k==='gdHound') inkSweep(c,x-48+j*12,y,58,-1.8+u*1.2,1.84,3,colors,.4,1.32);
        else inkBeam(c,v.from+j*56,v.fy,v.from+j*22,v.fy-122*u,4.6,colors);
      }
      break;
    case 'gdRing':
      inkSweep(c,x,y,57,-s*12,4,4,colors,.45,.58);
      break;
    case 'gdSilk': {
      const band=Array.from({length:42},(_,i)=>[x+Math.cos(i*.37-s*13)*(54-18*r),y-39+i*1.85+Math.sin(i*.37-s*13)*9]);
      inkRibbon(c,band,4,['#c00048','#ff3862','#ffde9f']);break;
    }
    case 'gdWheel': inkSweep(c,v.end,y,67,s*11,5.2,7,colors);break;
    case 'gdArms':
      for(let i=0;i<6;i++) {
        const a=i*1.047+s*2;
        inkBeam(c,v.from,v.fy-31,v.from+Math.cos(a)*90*u,v.fy-31+Math.sin(a)*63*u,4,colors);
      }
      break;
    case 'gdHorse': inkSweep(c,v.end,y,93,-2+u,2.5,6,colors,.2,.63);break;
    case 'gdReturn':
      if(s<.42) inkStar(c,v.from-34*v.dir,v.fy-23,7+31*s,colors[2],.3);
      else inkSweep(c,v.from,y,123,(s-.42)*9,3.8,12,colors,-.31,.44);
      break;
    case 'gdFear': shrineSeal(c,x,y-12,'威',r,colors);break;
    case 'gdDragon': jadeDragon(c,x+42*u,y-14,s,.84);break;
    case 'gdRift':
      for(let i=0;i<4;i++) inkCrater(c,v.from+v.dir*(28+49*i),v.fy,(s-.09*i)*2.15,colors,.54);
      break;
    case 'gdRam': inkBeam(c,v.from,y,v.end+33*v.dir,y,17,colors);break;
    case 'gdCry': shrineSeal(c,v.from,v.fy-59,'戰',r,colors);break;
    case 'gdSpin':
      for(let i=0;i<3;i++) inkSweep(c,v.from,v.fy-14-i*19,112-i*11,s*19+i*1.8,4.3,7,colors,.14,.24);
      break;
  }
  c.restore();
}
// 被動連擊使用窄軌跡，避免和玩家按下 O 的主演出互相覆蓋。
export function divineStrikes(c,m,id) {
  const colors=godFire[id];
  for(const v of m.fx.slice(-8)) {
    const r=(m.t-v.at)/v.life;
    c.save();c.globalAlpha*=.82*(1-r);c.translate(v.x,v.y-31);
    sageFlash(c,v,r);
    traitFlash(c,v,r);
    if(v.key==='gdRay') inkBeam(c,11,-110,0,27,4, godFire.yang);
    if(v.key==='gdDuel') inkBeam(c,-87,30,89,-68,8,godFire.guan);
    if(v.key==='dog') inkSweep(c,-30,-9,42,-1.4+r*.7,1.5,4,godFire.yang,.45);
    if(v.key==='gdRing') {
      const dx=(v.from-v.x)*(1-r),dy=-Math.sin(r*Math.PI)*27+(v.from-v.x)*.23;
      inkBeam(c,dx-22*v.dir,dy+4,dx,dy,3,godFire.nezha);
      c.strokeStyle='#fff095';c.lineWidth=2;c.beginPath();c.arc(dx,dy,6,0,Math.PI*2);c.stroke();
    }
    c.restore();
  }
  for(const v of m.actions) {
    const age=m.t-v.at;
    if(v.basic) shrineSwing(c,v,age,godFire[v.weapon]);
    else if(!v.ultimate) shrineSkill(c,v,age,godFire[divineArts[v.key].god]);
  }
  for(const v of m.actions) if(v.ultimate) shrineFinal(c,v,m.t-v.at);
  for(const v of m.impacts.slice(-5)) {
    const k=(m.t-v.at)/.24;
    inkBurst(c,v.x,v.y-(v.big?39:17),k,colors,Math.min(.9,.38+.1*v.count),7);
  }
}
export function divineInscription(c,v,age,w,zoom,inset) {
  if(age>=1.04) return;
  const colors=godFire[v.weapon],name=v.key==='gdGiant'?'大鬧天宮':divineArts[v.key].name;
  // 題字留在視野外側，避開中央的傷害數字和星門光柱。
  const k=Math.max(.74,zoom);
  c.save();c.translate(w/2+Math.min(w*.39,174)*v.dir,257-151*zoom-inset+8*godOut(age*3));c.scale(k,k);
  c.globalAlpha*=godClamp((1.04-age)/.34);
  const length=godOut(age*5)*(name.length*18+20);
  c.save();c.transform(1,0,-.09,1,0,0);
  for(let i=0;i<9;i++) {
    const x=i*3.4-8;
    rect(c,x,i%3*4,4,Math.max(0,length-(i*7%15)),'#0c0c19ef');
  }
  inkStar(c,3,3,5,colors[2]);rect(c,-12,15,1,length,colors[1]);rect(c,21,7,1,length*.8,colors[1]);c.restore();
  c.font='900 18px "Noto Serif CJK TC","Songti TC",serif';c.textAlign='center';c.textBaseline='middle';
  [...name].forEach((ch,i)=>{
    if(i*18+13>length) return;
    c.fillStyle=colors[2];c.fillText(ch,4-1.6*i,15+i*18);
  });
  if(age>.22) {rect(c,-16,length-16,11,13,'#b32928');textAt(c,'神',-10,length-9,9,'#ffecc2');}
  c.restore();
}
