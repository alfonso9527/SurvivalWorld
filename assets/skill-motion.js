import { artEase, artLimit, legendDial, legendSpire, legendRing } from './legend-brush.js';
import { glow, poly, rect } from './paint.js';
import { godFire } from './divine-ink.js';
import { godWeapon } from '../src/divine-data.js';
import { pactColor } from './pact-cast.js';
import { reaperArts } from '../src/reaper-data.js';
import { bloodArts } from '../src/blood-data.js';
import { swordArts } from '../src/sword-data.js';
import { assassinArts } from '../src/assassin-data.js';
import { bowArts } from '../src/bow-data.js';
import { divineArts } from '../src/divine-data.js';
import { finalBlade } from '../src/blade-routes.js';

// 使用已通過施放條件的角色動作。空欄、缺資源、被打斷或冷卻中的按鍵不建立特效。
export function skillGesture(p){
  const key=p.career?.fx,flash=p.career?.flash;
  if(!key || !(flash>0) || p.carry || p.guild)return null;
  const q=artLimit(1-flash/.42),pulse=Math.sin(Math.PI*q),reach=artEase(q*2.6)*(1-artEase((q-.5)*2));
  if(p.pack){
    const color=pactColor({key});
    if(color)return {key,q,pulse,reach,color,kind:'pact'};
  }
  if(p.swordplay && swordArts[key] && key!==finalBlade)
    return {key,q,pulse,reach,kind:'blade',color:swordArts[key].radial?'#ffd987':'#8befff'};
  if(p.legion && reaperArts[key] && key!=='nrEnd')
    return {key,q,pulse,reach,kind:'grave',color:'#65eaff'};
  if(p.bow && bowArts[key] && key!=='sunShot')
    return {key,q,pulse,reach,kind:'bow',color:bowArts[key].color};
  if(p.blood && bloodArts[key] && key!=='bnMoon')
    return {key,q,pulse,reach,kind:'blood',color:'#ff2c58'};
  if(p.assassin && assassinArts[key] && key!=='deathList')
    return {key,q,pulse,reach,kind:'shade',color:'#ec68ff'};
  if(p.divine && divineArts[key] && divineArts[key].slot!==4)
    return {key,q,pulse,reach,kind:'god',color:godFire[godWeapon(p).id][1]};
  return null;
}
// 短招只在施術者附近補上運力、揮出和消散三段，保留原技能的落點及作用範圍。
export function skillAccent(c,p,g,lift){
  if(!g)return;
  const {q,color,kind,reach,pulse,key}=g;
  c.save();c.translate(p.x,p.y-lift-21);c.scale(p.dir,1);
  c.globalAlpha*=Math.min(1,2.4*pulse);
  if(kind==='blade'){
    const up=swordArts[key].radial;
    for(let j=0;j<3;j++){
      c.save();c.translate(7,0);c.rotate((up?-1:1)*(-1.35+reach*1.7+j*.16));c.scale(1,.55);
      legendRing(c,47+j*10,j===1?'#fff2af':color,2,-1.25,1.72);
      legendSpire(c,40+j*10,0,.55,16,3,color);c.restore();
    }
  }else if(kind==='pact'){
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3+q*1.7,r=23+(1-reach)*16;
      const x=13+r*Math.cos(a),y=r*Math.sin(a);
      legendSpire(c,x,y,a,8,3,color);
    }
  }else if(kind==='bow'){
    for(const s of [-1,1]){
      c.save();c.scale(1,s);
      for(let j=0;j<4;j++)legendSpire(c,-9,-4+j*5,-2.58-j*.21+reach*.38,18+reach*(34-5*j),4,color);
      c.restore();
    }
  }else if(kind==='blood'){
    for(let j=0;j<9;j++){
      const a=j*2.4+q*1.65,d=(1-q)*46;
      const x=19+d*Math.cos(a),y=-8+d*Math.sin(a);
      glow(c,x,y,8,'#ff135378');
      poly(c,[[x-3,y],[x,y-8],[x+3,y],[x,y+3]],color);
      rect(c,x,y-2,1,2,'#ffecab');
    }
  }else if(kind==='shade'){
    for(let j=0;j<8;j++){
      const x=21+q*48-j*12,y=Math.sin(j*5)*18;
      legendSpire(c,x,y,Math.PI-.22,33+8*(j%2),2,j%2?color:'#ff3d74');
    }
  }else if(kind==='grave'){
    legendDial(c,0,18,27+16*reach,-q*1.6,7,color,.25);
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const x=s*(30+j*8),y=12-13*q;
      legendSpire(c,x,y,-1.57+s*.26,12+reach*(36-j*10),4,color);
    }
  }else if(kind==='god'){
    for(let j=0;j<5;j++){
      const a=-2.1+j*.71+q*.68;
      c.save();c.translate(-12,0);c.rotate(a);
      legendSpire(c,28+q*13,0,0,15,4,color);
      rect(c,40,0,8,1,'#ffe299');c.restore();
    }
  }
  c.restore();
}
