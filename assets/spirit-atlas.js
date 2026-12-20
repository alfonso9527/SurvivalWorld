import { glow, poly } from './paint.js';

// 透明圖集一格 160 像素，腳底在第 156 像素。實戰縮至一半，契約卡保留原尺寸。
const spiritSheets={
  magic:'assets/spirits/magic.webp?v=134',
  twins:'assets/spirits/twins.webp?v=162',
  aerial:'assets/spirits/aerial.webp?v=162',
  grove:'assets/spirits/grove.webp?v=162',
  terra:'assets/spirits/terra.webp?v=162'
};
// 以爪尖離地高度補償每格的姿勢。飛行類對齊胸甲，避免換翼時身體突然上跳。
const spiritFrames={
  night:['twins',0,[0,0,0,6,0,0,0,1,6,0]],
  frost:['twins',2,[0,0,0,6,0,0,0,1,6,0]],
  crane:['aerial',0,[0,0,0,1,1]],
  phoenix:['aerial',1,[0,0,2,0,0]],
  dragon:['aerial',2,[0,1,1,0,1]],
  horse:['grove',0,[0,0,1,7,0]],
  tiger:['grove',1,[0,0,2,9,0]],
  rabbit:['grove',2,[0,0,5,11,0]],
  python:['terra',0,[0,0,0,1,0]],
  bull:['terra',1,[0,0,1,5,0]],
  ram:['terra',2,[0,0,1,4,0]]
};
const loadedSheets=new Map();
export function spiritTexture(shape) {
  if(typeof Image==='undefined') return null;
  const key=shape==='magic'?'magic':spiritFrames[shape]?.[0];
  if(!key) return null;
  if(!loadedSheets.has(key)) {
    const img=new Image();
    img.src=spiritSheets[key];
    loadedSheets.set(key,img);
  }
  return loadedSheets.get(key);
}

// 出招優先於移動。試演台、契約卡和冒險共用一套幀序。
export function spiritPose(shape,t,phase,cycle) {
  const sheet=spiritFrames[shape][0];
  const flying=sheet==='aerial',hound=sheet==='twins';
  if(phase<1) {
    if(flying) return phase<.2?2:phase<.74?4:1;
    if(phase<.2) return hound?2:1;
    return phase<.72?3:4;
  }
  if(flying) return Math.floor((t*(shape==='dragon'?1.24:1.75)%1)*4);
  if(typeof cycle==='number') {
    if(hound) return 5+Math.floor(cycle*5);
    if(shape==='python') return [4,1,2,1][Math.floor(cycle*4)];
    return 1+Math.floor(cycle*4);
  }
  if(hound && t%3.7>3.56) return 1;
  if(shape==='python' && t%4>3.1) return 4;
  return 0;
}
export function drawSpiritFrame(c,shape,t,phase,cycle,color) {
  const img=spiritTexture(shape);
  spiritTexture('magic');
  if(!img?.complete || !img.naturalWidth) return false;
  const [,row,lifts]=spiritFrames[shape];
  const pose=spiritPose(shape,t,phase,cycle);
  const x=pose%5*160,y=(row+Math.floor(pose/5))*160;
  const lift=lifts[pose],pulse=phase<1?Math.sin(Math.PI*phase):0;
  c.save();
  c.imageSmoothingEnabled=Math.abs(c.getTransform?.()?.a??1)<2;
  c.imageSmoothingQuality='low';
  glow(c,0,-20-lift,33,color+(pulse>.3?'67':'28'),.78);
  if(pulse>.35) {
    for(let i=0;i<3;i++) {
      const h=-12-lift-i*5;
      poly(c,[[-20-21*pulse,h+2],[-10,h-2],[-5,h],[-16,h+1]],color+'9e');
    }
  }
  c.drawImage(img,x,y,160,160,-40,-78-lift,80,80);
  // 碎光避開眼睛，保留大隊伍與化身的透明度。
  for(let i=0;i<3;i++) {
    const q=(t*.64+i*.33)%1;
    const px=Math.round(-10-21*q),py=Math.round(-13-lift-19*q+Math.sin(i*8+t*2)*5);
    if(q<.1 || q>.86) continue;
    const r=q>.35&&q<.65?2:1;
    poly(c,[[px,py-r],[px+1,py],[px,py+r],[px-1,py]],i%2?'#ffecac':color);
  }
  c.restore();
  return true;
}

// 特效依招式在命中點展開，落雷與地刺以地面為錨，冰牙上下各自咬合。
const spellFrames={
  night:[38,20,364,346,56],frost:[380,16,706,342,54],crane:[710,16,1072,346,56],
  python:[32,362,354,706,52],horse:[354,360,708,706,64],tiger:[712,360,1072,706,64],
  rabbit:[14,716,352,1030,56],bull:[352,710,714,1032,66],ram:[720,712,1072,1026,60],
  phoenix:[0,1050,382,1408,78],dragon:[388,1040,682,1422,86],spark:[708,1040,1074,1410,28]
};
export function spiritImpact(c,shape,phase) {
  const img=spiritTexture('magic');
  if(!img?.complete || !img.naturalWidth) return false;
  const [l,t,r,b,size]=spellFrames[shape];
  const w=r-l,h=b-t;
  const fade=Math.min(1,phase*5),peak=Math.sin(Math.PI*phase);
  const scale=size/Math.max(w,h)*(.68+.32*fade+.08*peak);
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  if(shape!=='spark') c.globalAlpha*=Math.min(1,phase*4.6);
  if(shape==='crane') c.rotate(phase*4.5);
  if(shape==='rabbit') c.rotate(phase*1.8-1);
  if(shape==='night'||shape==='tiger') {
    if(shape==='tiger') c.scale(-1,1);
    c.translate(phase*17-7,5-phase*22);
  }
  if(shape==='horse') c.translate(9,-9);
  if(['ram','dragon','phoenix','bull'].includes(shape)) {
    if(shape==='bull') c.translate(0,6);
    c.translate(0,20-h*scale/2);
  }
  if(shape==='frost') {
    const gap=Math.abs(phase-.38)*29-6;
    for(const sign of [-1,1]) {
      const upper=sign<0;
      c.drawImage(img,l/2,upper?t/2:(t+h/2)/2,w/2,h/4,
        -w*scale/2,upper?-h*scale/2-gap:gap,w*scale,h*scale/2);
    }
  } else c.drawImage(img,l/2,t/2,w/2,h/2,-w*scale/2,-h*scale/2,w*scale,h*scale);
  c.restore();
  return true;
}
