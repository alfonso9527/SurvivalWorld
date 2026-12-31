// 圖集固定格號，不跟著商店排序或日後的新品移位。最後一格為鯤鵬的星盤。
export const partnerSheets={
  scouts:'assets/partners/scouts.webp?v=951',cargo:'assets/partners/cargo.webp?v=951',
  war:'assets/partners/war.webp?v=951',gates:'assets/partners/gates.webp?v=951'
};
const companionFrames={};
for(const [sheet,ids] of Object.entries({
  scouts:'p00 p01 p02 p03 p04 p05 p10 p11 p12',cargo:'p13 p14 p15 p20 p21 p22 p23 p24 p25',
  war:'w0 w1 w2 w3 w4 w5',gates:'t0 t1 t2 t3 t4 clock'
})){
  const columns=sheet==='war'||sheet==='gates'?2:3,w=columns===2?320:208,h=columns===2?212:208;
  ids.split(' ').forEach((id,i)=>{companionFrames[id]={sheet,x:i%columns*w,y:Math.floor(i/columns)*h,w,h};});
}
export const partnerFrame=id=>companionFrames[id];
// 鞍座中心、鞍面高度、足底及場景顯示寬度，單位為原圖像素及世界座標。
export const partnerSeats={
  w0:[161,77,185,143],w1:[130,56,188,135],w2:[178,67,165,156],w3:[157,90,194,149],
  w4:[151,76,204,145],w5:[165,100,199,188],t0:[161,99,204,159],t1:[179,109,201,156],
  t2:[173,99,200,163],t3:[173,104,199,168],t4:[198,89,202,168]
};
const partnerImages=new Map();
export function partnerSheet(frame){
  if(!frame || typeof Image==='undefined')return null;
  if(!partnerImages.has(frame.sheet)){
    const img=new Image();
    img.src=partnerSheets[frame.sheet];
    partnerImages.set(frame.sheet,img);
  }
  return partnerImages.get(frame.sheet);
}
export function stampPartner(c,img,{x,y,w,h}){
  c.drawImage(img,x,y,w,h,0,0,w,h);
}
