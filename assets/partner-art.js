import { petOf, mountOf, mounted } from '../src/partner-data.js';
import { petPositions } from '../src/pet-work.js';
import { beastPosition } from '../src/mount-battle.js';
import { BASE } from '../src/data.js';

import { partnerFigure } from './partner-fallback.js';
import { partnerFrame, partnerSheet, stampPartner, partnerSeats } from './partner-atlas.js';
import { stridePartner, flutterPartner, soarDragon, dragonFlightLift } from './partner-motion.js';

export function paintPartner(canvas,o){
  const c=canvas.getContext('2d'),f=partnerFrame(o.id),img=partnerSheet(f);
  const w=canvas.width,h=canvas.height;
  c.clearRect(0,0,w,h);
  if(!img?.naturalWidth){
    if(img && !img.complete)img.addEventListener('load',()=>{
      if(canvas.isConnected && canvas.dataset.pal===o.id)paintPartner(canvas,o);
    },{once:true});
    partnerFigure(c,o,w/2,h*.88,.4,1,Math.min(w/42,h/32));return;
  }
  const size=Math.min((w-4)/f.w,(h-4)/f.h);
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.translate((w-size*f.w)/2,(h-size*f.h)/2);c.scale(size,size);
  stampPartner(c,img,f);c.restore();
}

const petFlight={p02:20,p04:21,p05:15,p12:24,p14:19,p23:26,p24:21,p25:17};
const petFeet={p00:191,p01:198,p03:194,p10:185,p11:196,p13:202,p15:195,p20:195,p21:195,p22:190};
const petGlints={p02:[138,51],p03:[168,151],p04:[176,140],p05:[157,133],p11:[168,153],p12:[134,138],
  p13:[135,107],p14:[171,96],p15:[156,154],p23:[66,172],p24:[154,135],p25:[146,51]};
function partnerGlint(c,x,y,t,color){
  const k=Math.sin(t);
  if(k<.5)return;
  c.save();c.globalAlpha*=2*k-1;c.fillStyle=color;
  c.fillRect(x-3,y,7,1);c.fillRect(x,y-4,1,9);c.fillStyle='#fff';c.fillRect(x-1,y-1,3,3);c.restore();
}
function companionShade(c,x,y,w){
  c.save();c.fillStyle='rgba(16,12,34,.32)';c.beginPath();c.ellipse(x,y,w,3,0,0,Math.PI*2);c.fill();c.restore();
}
function petPortrait(c,pet,x,y,t,dir,stride,gait,load){
  const id=pet.id,f=partnerFrame(id),img=partnerSheet(f),flight=petFlight[id]??0;
  if(!img?.naturalWidth){
    partnerFigure(c,pet,x,y-flight,t,dir,1,stride,flight,0,load);return;
  }
  const size=(pet.group===2?38:pet.i>=2?35:32)/f.w;
  const step=(1-Math.cos(gait*2))*.5;
  const lift=flight?flight+Math.sin(t*4)*3:step*stride*(id==='p01'?10:5);
  const base=petFeet[id]??201;
  companionShade(c,x,y,11);
  c.save();c.translate(x,y-lift);c.scale(dir,1);
  c.save();c.scale(size,size);c.translate(-104,-base);
  flutterPartner(c,img,f,id,t);c.restore();
  const spot=petGlints[id];
  if(spot)partnerGlint(c,(spot[0]-104)*size,(spot[1]-base)*size,t*4+pet.i,pet.group===2?'#aeedff':'#ffe28a');
  if(load){
    c.fillStyle='#653224';c.fillRect(-18,-34,12,10);c.fillStyle='#ffcc63';c.fillRect(-17,-33,10,8);
    c.fillStyle='#fff2b4';c.fillRect(-13,-33,2,8);c.fillRect(-17,-31,10,2);
  }
  c.restore();
}
// 隨神龍騰空的風紋；足底的地面陰影仍留在原位置。
function dragonWake(c,t){
  c.save();c.lineCap='round';
  for(let i=0;i<3;i++){
    const u=(t*.65+i/3)%1,x=-37-u*31,y=-4+i*5+Math.sin(t*3+i)*2;
    c.globalAlpha=(1-u)*.52;c.strokeStyle=i===1?'#fae5a3':'#9eeaff';c.lineWidth=1.4;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+13,y-6,x+25,y);c.stroke();
  }
  c.restore();
}
function mountPortrait(c,m,x,y,t,dir,stride,gait,jump,flash){
  const id=m.id,f=partnerFrame(id),img=partnerSheet(f),dragon=id==='w5';
  const flight=dragon?dragonFlightLift(t):0;
  if(!img?.naturalWidth){
    if(dragon){
      if(!jump)companionShade(c,x,y,35);
      c.save();c.translate(x,y-flight);c.scale(dir,1);dragonWake(c,t);c.restore();
    }
    partnerFigure(c,m,x+dir*6,y-flight,t,dir,3,dragon?0:stride,dragon||jump,flash);
    return 35+(id==='t4'?10:0)+flight;
  }
  const [seat,top,feet,width]=partnerSeats[id],z=width/f.w;
  const drift=dragon?flight:id==='t4'?11+Math.sin(t*2.6)*3:jump?0:stride*(1-Math.cos(gait*2))*1.4;
  const height=(feet-top)*z+drift;
  if(!jump)companionShade(c,x,y,width*.32);
  c.save();c.translate(x,y-drift);c.scale(dir,1);
  if(dragon){
    c.save();c.scale(width/136,1);dragonWake(c,t);c.restore();
  }
  if(id==='t4'){
    c.save();c.scale(width/125,width/125);c.translate(-31,-44);c.rotate(t*.45);c.globalAlpha*=.86;
    c.scale(.42,.42);c.translate(-160,-106);stampPartner(c,img,partnerFrame('clock'));c.restore();
  }
  c.save();c.scale(z,z);c.translate(-seat,-feet);
  if(dragon)soarDragon(c,img,f,t);
  else stridePartner(c,img,f,id,gait,stride,jump);
  c.restore();
  if(m.group===4 || m.i>=2){
    const tone=m.group===4?'#ffe699':['','','#97f4ff','#ffa444','#88fffa','#b4edff'][m.i];
    for(let j=0;j<4;j++){
      const u=(t*.72+j*.25)%1;
      const dx=-width*.31-u*(12+stride*11)+Math.sin(8*u+j)*7,dy=-9-u*36;
      partnerGlint(c,dx,dy,Math.PI*u,tone);
    }
  }
  c.restore();
  return height-5;
}
export function drawPartners(c,s,p,t,stride,gait=t*13,cam=0,width=Infinity){
  if(!p.partners || s.travel || s.dead)return 0;
  const poses=petPositions(p),b=p.partners,m=mountOf(p);
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  // 直向畫面讓跟隨中的夥伴分列前後，外出工作的夥伴仍畫在實際位置。
  const r=mounted(p),seat=partnerSeats[m?.id],visible=seat && (r || m.attack);
  const behind=p.dir>0?p.x-cam:cam+width-p.x;
  let back=visible?seat[0]*seat[3]/320+18+(r?0:44):36;
  let ahead=visible?(320-seat[0])*seat[3]/320+17:36;
  const gap=width<450?35:40;
  for(let g=0;g<3;g++){
    const pet=petOf(p,g);
    if(!pet)continue;
    const v=poses?.[g],aim=v?.target && !p.guild && !s.duel;
    // 兩側都不足時選擇可見空間較大的一邊，避免較長的坐騎把第三隻寵物推出畫面。
    const lead=back+19>behind && (width-behind-ahead>behind-back);
    const x=aim?v.x:p.x+(lead?ahead:-back)*p.dir;
    if(!aim){if(lead)ahead+=gap;else back+=gap;}
    petPortrait(c,pet,x,aim?BASE:p.y,t+g,aim?Math.sign(x-p.x)||1:p.dir,aim?1:stride,
      (aim?t*13:gait)+g*1.7,g===2 && b.freight.length);
  }
  c.restore();
  if(!m)return 0;
  const v=beastPosition(p);
  if(!r && !m.attack)return 0;
  const x=r?p.x:v?.x??p.x-p.dir*51,y=r?p.y:v?BASE:p.y,dir=r?p.dir:v?.dir??p.dir;
  const phase=v?.flash??0,flight=m.id==='w5'?dragonFlightLift(t):0;
  c.save();
  if(phase>0){
    const colors=['#ff937d','#ffe3a1','#80eaff','#ff9356','#df99ff','#78ffff'];
    c.globalAlpha=Math.min(1,phase*5);c.fillStyle=colors[m.i];
    c.shadowBlur=6;c.shadowColor=c.fillStyle;
    for(let i=0;i<=38;i++){
      const u=i/38;
      const px=Math.round(x+(v.tx-x)*u),py=Math.round(y-25-flight+(v.ty-y+25+flight)*u-Math.sin(u*Math.PI)*(10+phase*60));
      c.fillRect(px,py,4,2);if(!(i%3))c.fillRect(px-3,py+(i%5-2)*4,2,2);
    }
    c.font='bold 12px sans-serif';c.textAlign='center';c.fillText(v.skill,x,y-78-flight);
  }
  c.restore();
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  const active=v?.target && !phase;
  const height=mountPortrait(c,m,x,y,t,dir,r?stride:active?1:stride,active && !r?t*13:gait,r && !p.grounded,phase);
  if(m.attack){
    c.fillStyle='#162133';c.fillRect(x-17,y-flight+2,34,4);
    c.fillStyle='#79edbe';c.fillRect(x-16,y-flight+3,Math.ceil(32*b.mounts[m.id].hp),2);
  }
  c.restore();
  return r?height:0;
}
