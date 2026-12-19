import { drawGait } from './enemy-strides.js';
import { bestiary, beastKind } from '../src/enemy-types.js';
import { crownCue, crownZones } from '../src/crown.js';
import { glow, rect, poly, textAt, line } from './paint.js';
import { foe } from './actors.js';

// 裁框為原稿座標，最後一欄為身體中心。撲擊、舉劍時不讓中心跟著武器偏移。
const abyssFrames={
  lynx:[.186,56,[6,51,322,265,177],[348,96,654,265,496],[674,54,1019,239,836]],
  bat:[.185,78,[8,336,327,544,178],[408,369,591,574,506],[665,360,986,551,854]],
  mole:[.186,58,[7,647,311,861,144],[343,673,671,866,501],[677,614,1018,859,839]],
  ape:[.246,78,[3,907,309,1173,152],[354,900,631,1168,484],[654,932,1021,1179,813]],
  king:[.267,107,[4,1214,338,1520,150],[346,1181,620,1520,490],[628,1276,1024,1514,794]]
};
let abyssSheet;
export function abyssTexture() {
  if(typeof Image==='undefined') return null;
  if(!abyssSheet) {
    abyssSheet=new Image();
    abyssSheet.src='assets/enemies/abyss.webp?v=160';
  }
  return abyssSheet;
}

function showZone(c,x,end,y,h,color,progress,burst) {
  const w=end-x;
  rect(c,x,y-h,w,h,color+'23');
  rect(c,x,y-4,w,4,'#321c39');
  rect(c,x+w*(1-progress)/2,y-4,w*progress,3,color);
  for(const edge of [x,end-2]) {
    rect(c,edge,y-h,2,h,color+'aa');
    rect(c,edge,y-h,2,6,'#fff6ce');
  }
  if(!burst && h>90) {
    for(const center of [x+8,end-8]) {
      poly(c,[[center-5,y-h+4],[center,y-h+13],[center+5,y-h+4]],color);
    }
    rect(c,x,y-h,w,2,color);
  }
  if(burst) {
    for(let i=0;i<w;i+=13) {
      const tip=y-h*burst*(i%2?.69:1);
      poly(c,[[x+i,y],[x+i+7,tip],[x+Math.min(i+13,w),y]],color);
      line(c,x+i,y,x+i+7,tip,'#fffbe6');
    }
  }
}

function warning(c,m,key,type) {
  if(!(m.wind || m.burst)) return;
  const {x,y,dir}=m;
  if(m.duel) {
    const move=crownCue(m);
    if(move) for(const [a,b] of crownZones(m)) {
      showZone(c,a,b,y,move.height,move.color,1-m.wind/move.wind,m.burst/.28);
    }
  } else if(key==='king' && (m.target==='shock' || m.shockFlash && m.burst)) {
    showZone(c,x-156,x+156,y,25,'#ff947a',1-m.wind/.92,m.burst/.22);
  } else if(type.travel) {
    const a=m.aimX,r=type.radius;
    showZone(c,a-r,a+r,y,type.height,type.color,1-m.wind/type.wind,m.burst/.24);
    if(m.wind && key==='bat') {
      line(c,x,y-36,a,y-9,type.color,2);
      poly(c,[[a-7,y-17],[a,y-6],[a+7,y-17]],'#fff2bb');
    }
    if(m.wind && key==='mole') {
      for(let j=-2;j<=2;j++) line(c,a+j*12,y-3,a+j*12+5,y-10-Math.abs(j)*3,'#ffb539',2);
    }
  } else {
    const r=m.big?39:31;
    if(m.wind) showZone(c,x-r,x+r,y,m.big?48:36,type.color,1-m.wind/(m.big?.57:.38),0);
    if(m.burst) {
      const u=m.burst/.19;
      for(let j=-2;j<=2;j++) line(c,x+dir*12,y-10,x+dir*(r+j*4),y-(25+j*8)*u,type.color,2);
    }
  }
}

export function drawAbyss(c,m,t,frame=-1) {
  const key=beastKind(m),type=bestiary[key],img=abyssTexture();
  const [scale,label,...poses]=abyssFrames[key];
  const moving=type.travel && m.wind && m.wind<=type.travel;
  const pose=m.burst || key==='bat' && moving?2:m.wind?1:0;
  const [l,top,r,b,origin]=poses[pose];
  const bob=m.ice || pose?0:Math.sin(t*4);
  const air=key==='bat' && !m.burst?(moving?m.wind/type.travel:1)*20:0;
  const under=key==='mole' && moving;
  const color=m.phase===2?'#ff8871':type.color;
  const zoom=scale*(m.duel?1.15:1);
  warning(c,m,key,type);
  if(!img?.naturalWidth) foe(c,m.duel?{...m,burst:0}:m,t);
  else {
    c.save();c.translate(Math.round(m.x),Math.round(m.y));c.scale(m.dir,1);
    if(key==='king') glow(c,0,-38,58,m.phase===2?'#ff432a99':'#923aff66');
    if(under) {
      c.beginPath();c.rect(-45,-24,90,24);c.clip();
      for(let i=-3;i<=3;i++) rect(c,i*7,-6-9*Math.abs(Math.sin(t*19+i)),4,5,'#ffb941');
    }
    if(m.hurt) c.filter='brightness(2.2)';
    c.imageSmoothingEnabled=true;
    if(!drawGait(c,key,frame,m.duel)) c.drawImage(img,l*.625,top*.625,(r-l)*.625,(b-top)*.625,
      (l-origin)*zoom,under?-13:-(b-top)*zoom-bob-air,(r-l)*zoom,(b-top)*zoom);
    c.restore();
  }
  const y=m.y-(m.duel?121:label),w=m.duel?124:54;
  const name=m.duel?'晶冠王  '+(m.phase===2?'Ⅱ':'Ⅰ'):key==='king'?'晶冠守衛':type.name;
  if(!m.practice && !m.trial) {
    rect(c,m.x-w/2,y-7,w,15,'#0d1125ee');
    textAt(c,(m.wind?'! ':'')+name,m.x,y,10,color);
  }
  const bar=m.practice || m.trial?m.y-(m.big?65:47):y+8;
  rect(c,m.x-w/2,bar,w,5,'#21192a');
  rect(c,m.x-w/2+1,bar+1,(w-2)*m.hp/m.max,3,color);
  if(m.duel) rect(c,m.x-1,bar,2,5,'#fff6bf');
}
