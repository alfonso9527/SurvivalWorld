// 兩張透明圖集，每列六個獨立姿勢。原稿每格 256，打包後為 128。
// 各幀以軀幹及腳底定位，蝙蝠以胸口定位，避免翼尖與披風帶動整個身體。
const gaitSprites={
  lynx:{sheet:0,row:0,scale:.253,x:[143,145,145,140,140,139],y:[222,221,222,222,222,218]},
  bat:{sheet:0,row:1,scale:.249,x:[149,155,154,155,151,146],y:[135,135,134,135,135,135]},
  mole:{sheet:0,row:2,scale:.253,x:[124,119,120,117,117,117],y:[196,198,196,197,196,196]},
  boar:{sheet:0,row:3,scale:.269,x:[143,140,134,126,125,128],y:[205,199,196,202,198,197]},
  toad:{sheet:1,row:0,scale:.288,x:[122,129,139,147,139,129],y:[206,206,210,213,205,207]},
  mantis:{sheet:1,row:1,scale:.277,x:[128,129,132,127,130,131],y:[215,218,217,218,219,218]},
  ape:{sheet:1,row:2,scale:.348,x:[124,124,125,124,126,129],y:[206,207,206,205,206,206]},
  king:{sheet:1,row:3,scale:.396,x:[140,143,141,142,144,141],y:[223,222,222,221,222,222]}
};
const gaitColumns=[2,131,259,387,513,640];
const gaitSheets=[];
export function gaitTextures() {
  if(!gaitSheets.length && typeof Image!=='undefined') {
    for(const src of ['assets/enemies/run.webp?v=161','assets/enemies/stride.webp?v=161']) {
      const img=new Image();
      img.src=src;
      gaitSheets.push(img);
    }
  }
  return gaitSheets;
}

// 呼叫端已處理朝向和受傷高光。回傳失敗時保留原姿勢，避免圖集載入時消失。
export function drawGait(c,kind,frame,boss=false) {
  if(frame<0) return false;
  const spec=gaitSprites[kind],img=gaitTextures()[spec.sheet];
  if(!img?.naturalWidth) return false;
  const sx=gaitColumns[frame],sy=128*spec.row;
  const scale=spec.scale*(boss?1.15:1);
  const x=2*sx-256*frame-spec.x[frame];
  const y=kind==='bat'?36:0;
  c.drawImage(img,sx,sy,128,128,x*scale,-spec.y[frame]*scale-y,256*scale,256*scale);
  return true;
}
