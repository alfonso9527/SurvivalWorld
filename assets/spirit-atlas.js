import { glow, poly } from './paint.js';

// 以原圖像素記錄各姿勢的左右、上下界，獨立留出翅尖、角與尾巴。
// 遊戲圖集長寬各為原圖一半，單檔建置會將下列網址內嵌。
const spiritSheets={
  magic:'assets/spirits/magic.webp?v=134',
  hounds:'assets/spirits/hounds.webp?v=134',
  sky:'assets/spirits/sky.webp?v=134',
  wild:'assets/spirits/wild.webp?v=134',
  earth:'assets/spirits/earth.webp?v=134'
};
const spiritFrames={
  night:  ['hounds',.138,[10,74,456,436],[490,104,958,436],[976,118,1534,394]],
  frost:  ['hounds',.138,[8,576,456,946],[490,608,958,946],[976,626,1534,904]],
  crane:  ['sky',.148,[40,26,390,378],[410,40,788,378],[798,0,1254,370]],
  phoenix:['sky',.161,[0,400,376,794],[378,416,798,796],[800,376,1254,796]],
  dragon: ['sky',.165,[0,800,386,1228],[392,818,780,1228],[782,798,1254,1226]],
  horse:  ['wild',.161,[6,46,384,380],[398,14,794,388],[796,68,1254,328]],
  tiger:  ['wild',.157,[4,424,386,788],[390,454,796,790],[796,422,1254,720]],
  rabbit: ['wild',.132,[6,830,364,1218],[376,900,770,1214],[772,862,1254,1158]],
  python: ['earth',.145,[12,8,364,384],[400,66,788,384],[800,112,1254,360]],
  bull:   ['earth',.164,[4,420,380,766],[384,490,790,766],[798,464,1254,752]],
  ram:    ['earth',.146,[0,794,362,1218],[364,868,784,1218],[796,812,1254,1182]]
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

// 每一格都畫了獨立肢勢。飛行換翼、奔跑蹬地、攻擊前壓身各有自己的時間軸。
export function spiritPose(shape,t,phase,moving) {
  const flying=['crane','phoenix','dragon'].includes(shape);
  const cycle=(t*(flying?1.65:2.8))%1;
  if(phase<1) {
    if(phase<.19) return 1;
    if(phase<.73) return 2;
    return flying?0:1;
  }
  if(flying) return cycle<.32?0:cycle<.67?1:2;
  if(moving && shape!=='python') return cycle<.2?1:cycle<.72?2:0;
  return 0;
}
export function drawSpiritFrame(c,shape,t,phase,moving,color) {
  const img=spiritTexture(shape);
  spiritTexture('magic');
  if(!img?.complete || !img.naturalWidth) return false;
  const pose=spiritPose(shape,t,phase,moving);
  const [,scale,...frames]=spiritFrames[shape];
  const [left,top,right,bottom]=frames[pose];
  const w=Math.round((right-left)*scale),h=Math.round((bottom-top)*scale);
  const flying=['crane','phoenix','dragon'].includes(shape);
  const center=(shape==='rabbit'||shape==='horse') ? .56 : .52;
  const x=-Math.round(w*center);
  // 地面以足底為錨，飛行用軀幹中心。伸長撲擊時將前爪收在目標附近。
  const speed=phase<1?Math.sin(Math.PI*phase):0;
  const lift=flying?Math.round((frames[0][3]-frames[0][1])*scale/2-h/2):
    pose===2?Math.round((frames[0][3]-frames[0][1])*scale*.55-h*.45):0;
  const y=-h-lift;
  c.save();
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  // 靈光只落在輪廓後方，避免白毛與金屬亮部被光暈洗白。
  glow(c,-4,y+h*.56,w*.69,color+(speed>.3?'78':'3e'),.77);
  if(speed>.15 && pose===2) {
    for(let j=0;j<3;j++) {
      const vy=y+h*(.35+j*.18);
      poly(c,[[x-16*speed,vy+5],[x+w*.12,vy],[x+w*.32,vy-2],[x+w*.18,vy+1]],color+'87');
    }
  }
  c.drawImage(img,left/2,top/2,(right-left)/2,(bottom-top)/2,x,y,w,h);
  // 碎光沿著背部向後飄散，待命時也能看清暗色輪廓。
  for(let i=0;i<5;i++) {
    const q=(t*.64+i*.21)%1;
    const px=x+w*(.6-q*.7),py=y+h*(.42-.34*q)+Math.sin(i*8+t*2)*6;
    const size=Math.sin(q*Math.PI)*(i%2?1:2);
    c.globalAlpha=.82*Math.sin(q*Math.PI);
    poly(c,[[px,py-size*1.6],[px+size,py],[px,py+size*1.6],[px-size,py]],i%2?'#ffecac':color);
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
