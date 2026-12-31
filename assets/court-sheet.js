// 兩套御座分開載入，試玩單檔由建置工具內嵌圖集。
export const courtAtlas='assets/royal/court.webp?v=990';
export const garnetAtlas='assets/royal/blood.webp?v=990';
const courtImages=[];
const courtFrames=[[66,0,348,448],[502,4,436,446],[16,480,448,474],[608,480,224,472]];
export function seatSprite(c,i,x,y,w,h,f=1){
  const type=+(i===4);
  if(typeof Image==='undefined')return false;
  if(!courtImages[type]){
    const im=courtImages[type]=new Image();
    im.src=type?garnetAtlas:courtAtlas;
  }
  const img=courtImages[type];
  if(!img.complete || !img.naturalWidth)return false;
  const [sx,sy,sw,sh]=courtFrames[i]||[0,0,img.naturalWidth,img.naturalHeight];
  c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.drawImage(img,sx,sy+sh*(1-f),sw,sh*f,x-w/2,y+h*(1-f),w,h*f);
  c.restore();return true;
}
