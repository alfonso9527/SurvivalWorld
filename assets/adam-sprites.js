import { glow, poly, rect } from './paint.js';
import { adamPhase, adamFury } from '../src/adam-data.js';

// 共用透明圖集的裁切範圍、落腳點和病毒核心位置。揮爪跨入相鄰留白，獨立取框。
export const adamFrames=[
  // x, y, 寬, 高, 腳底 x/y, 核心 x/y（圖集絕對座標）
  [4,0,230,238,125,233,154,85],
  [254,0,238,238,377,234,420,89],
  [528,0,238,238,638,233,674,89],
  [4,250,225,259,122,502,148,360],
  [230,296,295,206,340,496,372,398],
  [538,308,230,202,648,495,681,402]
];
export const adamSheets=['assets/outbreak/adam.webp?v=966','assets/outbreak/adamshade.webp?v=966'];
const adamTextures=[];
function adamTexture(spirit){
  if(typeof Image==='undefined')return null;
  const i=Number(spirit);
  if(!adamTextures[i]){
    const img=new Image();
    img.src=adamSheets[i];adamTextures[i]=img;
  }
  const img=adamTextures[i];
  return img.naturalWidth===768 && img.naturalHeight===512?img:null;
}
export function adamPoseFrame(t,cast,impact,walk,kneel){
  if(kneel>=.35)return 5;
  if(impact?.left>0)return 4;
  if(cast)return 3;
  return walk?[1,0,2,0][Math.floor(t*9)%4]:0;
}
const adamRed=['#170f27','#571738','#b02b51','#ff5650','#ffc384','#fff7d6'];
const adamBlue=['#080e22','#132651','#274f9f','#309cff','#7bf5ff','#e5ffff'];

// 脊背長出的骨刃。每節沿弧線排列，根部固定，外端延後跟隨呼吸和蓄力。
function dorsalBlade(c,p,t,side,j,charge){
  c.save();c.scale(side,1);
  const root=-60,reach=65+j*6+charge*10;
  let x=3,y=root;
  for(let i=1;i<=10;i++){
    const u=i/10,lag=t*2.7+side*.8-j*.9-u*2;
    const nx=3+u*reach+u*Math.cos(lag)*4;
    const ny=root-(24+17*j+charge*10)*Math.sin(u*2.22)+u*(29-17*j)+u*7*Math.sin(lag);
    const len=Math.hypot(nx-x,ny-y),w=6.4-2.6*u;
    c.save();c.translate(x,y);c.rotate(Math.atan2(ny-y,nx-x));
    const shape=[[-2,-w],[len*.65,-w-1],[len+2,-w*.55],[len+1,w],[0,w+1]];
    poly(c,shape,p[0]);
    poly(c,[[0,-w+1],[len*.55,-w],[len,-w*.4],[len,w-1],[0,w-1]],p[1]);
    poly(c,[[1,-w+2],[len*.7,-w+1],[len,0],[2,1]],p[2]);
    poly(c,[[0,1],[len,1],[len-1,w-1],[3,w-2]],p[0]);
    rect(c,1,-1,len-1,1.5,p[3]);
    rect(c,1,-w+1,Math.max(2,len*.55),1,p[4]);
    if(i===6){
      poly(c,[[-2,1],[1,-6],[7,-8],[11,-2],[9,3],[4,5]],p[0]);
      poly(c,[[0,0],[2,-4],[7,-6],[9,-1],[7,3],[3,3]],p[2]);
      rect(c,3,-3,4,4,p[4]);rect(c,4,-3,2,4,p[0]);
    }
    if(i%3===1){
      poly(c,[[0,-w+1],[len+1,-w-7],[len-1,-w+1]],p[0]);
      poly(c,[[2,-w+1],[len,-w-5],[len-2,-w+1]],p[4]);
    }
    c.restore();x=nx;y=ny;
  }
  c.translate(x,y);c.rotate(.12*Math.sin(t*3+j)-charge*.55);
  poly(c,[[-6,-4],[2,-7],[10,-2],[14,9],[13,23],[7,12],[1,7],[-5,5]],p[0]);
  poly(c,[[-4,-3],[2,-5],[8,-1],[12,9],[6,5],[-2,3]],p[2]);
  poly(c,[[1,4],[7,0],[12,8],[12,18],[8,10]],p[4]);
  poly(c,[[6,3],[8,2],[11,8],[11,13]],p[5]);
  glow(c,0,0,9,p[3]+'c0');rect(c,-2,-2,4,4,p[5]);
  c.restore();
}
function viralCrown(c,p,t,rage){
  c.save();c.translate(0,-72);c.rotate(.14*Math.sin(t));
  for(let i=0;i<13;i++){
    c.save();c.rotate((i-6)*.242);
    const y=-68-3*Math.sin(t*3+i*.88),h=i%2?5:rage?18:12;
    poly(c,[[-7,y+6],[0,y-h-3],[7,y+6],[0,y+11]],p[0]);
    poly(c,[[-5,y+5],[0,y-h],[5,y+5],[0,y+8]],p[2]);
    poly(c,[[-3,y+3],[0,y-h+1],[1,y+5]],p[4]);
    rect(c,-1,y+2,3,3,p[5]);c.restore();
  }
  c.restore();
}
function adamScale(phase){
  return 1+phase*.065+(phase>=3 ? .1 : 0);
}
export function adamNameHeight(hp){
  const phase=adamPhase(hp);
  return Math.ceil((phase===4?169:139)*adamScale(phase));
}
export function drawAdamSprite(c,x,y,dir,hp,t,cast,impact,spirit,walk,kneel){
  const img=adamTexture(spirit);
  if(!img)return false;
  const phase=adamPhase(hp),rage=adamFury(hp),p=spirit?adamBlue:adamRed;
  const pose=adamPoseFrame(t,cast,impact,walk,kneel);
  const [sx,sy,w,h,px,py,cx,cy]=adamFrames[pose];
  const beat=t*(rage?6:3),pulse=(Math.sin(beat)+1)*.5;
  const charge=cast?Math.max(0,Math.min(1,1-cast.left/cast.wind)):0;
  const strike=pose===4?Math.min(1,impact.left/.42):0;
  const size=adamScale(phase);
  c.save();c.translate(Math.round(x),Math.round(y));c.scale((dir||1)*size,size);
  glow(c,0,0,74,'#030515df',.13);
  glow(c,0,-62,86,p[3]+(rage?'99':'4a'));
  if(phase===4)viralCrown(c,p,t,rage);
  for(let j=phase-1;j>=0;j--)for(const side of [-1,1])dorsalBlade(c,p,t,side,j,charge);
  // 所有動作以腳底為原點。呼吸、蓄力後仰及出擊前探只作用在繪圖座標。
  c.translate(strike*12-charge*4,0);
  if(pose===3){c.translate(0,-2*charge);c.rotate(-.055*charge);}
  if(pose===4){
    const arc=Math.sin(strike*Math.PI);
    c.translate(0,-3*arc);c.rotate(.06*arc);
  }
  c.scale(.51,.51*(1+(pose===0 ? .016 : pose===3 ? .009 : 0)*pulse));
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(img,sx,sy,w,h,sx-px,sy-py,w,h);
  c.translate(cx-px,cy-py);
  glow(c,0,0,22+9*pulse+charge*21,p[3]+(rage?'eb':'ac'));
  glow(c,0,0,10+6*pulse,p[5]);rect(c,-3,-3,6,6,p[5]);
  if(rage || cast){
    const radius=13+10*charge+6*pulse;
    glow(c,0,0,radius*2.7,p[4]+'ce',.09);
    for(let i=0;i<9;i++){
      const a=i*2.4+t*.7,r=radius+((i*7+t*15)%23);
      rect(c,Math.cos(a)*r,Math.sin(a)*r,2,3,p[4]);
    }
  }
  c.restore();return true;
}
