import { infectedLooks } from '../src/disaster-data.js';

// 圖集只在相關角色出現時載入。原圖與逐格錨點供網頁和離線版共用。
const castSources={
  infected:'assets/outbreak/infected.png?v=192',
  walk:'assets/outbreak/walk.png?v=192',
  visitors:'assets/outbreak/visitors.png?v=192'
};
const castImages={};
let castAtlas,castLoading;
function castTexture(sheet) {
  if(typeof Image==='undefined') return null;
  if(!castLoading) {
    castLoading=fetch('assets/outbreak/atlas.json?v=192').then(r=>r.json())
      .then(data=>{castAtlas=data;}).catch(()=>null);
  }
  if(!castImages[sheet]) {
    const image=new Image();
    image.src=castSources[sheet];
    castImages[sheet]=image;
  }
  return castImages[sheet];
}

// 各張原稿的留白不同。以同列待機幀的腳底高度換算，出手時不隨手臂伸展縮小。
function castFrame(c,sheet,key,index,height,x,y,dir,hurt=false) {
  const image=castTexture(sheet),source=castAtlas?.[sheet];
  const frames=source?.characters?.[key]?.frames,frame=frames?.[index];
  if(!frame || !image?.naturalWidth || image.naturalWidth!==source.width || image.naturalHeight!==source.height) return false;
  const [sx,sy,w,h]=frame.rect,[px,py]=frame.pivot;
  const scale=height/frames[0].pivot[1];
  c.save();
  c.translate(Math.round(x),Math.round(y));
  c.scale(dir,1);
  c.imageSmoothingEnabled=true;
  c.imageSmoothingQuality='high';
  if(hurt) c.filter='brightness(2.2)';
  c.drawImage(image,sx,sy,w,h,-px*scale,-py*scale,w*scale,h*scale);
  c.restore();
  return true;
}

const infectedHeights={ordinary:49,frenzied:47,heavy:55,guard:53};
function infectedAppearance(m) {
  if(infectedLooks.includes(m.infectedLook)) return m.infectedLook;
  // 舊檔沒有造型欄位，依固定巡邏中點分帶，不隨當下位置或擊殺順序變化。
  if(!m.patrol) return 'ordinary';
  const center=(m.patrol.left+m.patrol.right)/2;
  return infectedLooks[Math.floor(center/95)%infectedLooks.length];
}
export function infectedSprite(c,m,step) {
  const key=infectedAppearance(m);
  const height=infectedHeights[key],pose=m.wind?1:m.burst?2:0;
  // 走路時也預載攻擊圖。走路圖尚未備妥時沿用同一造型的待機格。
  castTexture('infected');
  if(!pose && step>=0 && castFrame(c,'walk',key,step,height,m.x,m.y,m.dir,m.hurt)) return height;
  return castFrame(c,'infected',key,pose,height,m.x,m.y,m.dir,m.hurt)?height:0;
}

export function visitorSprite(c,key,x,y,t,playerX) {
  const distance=Math.abs(playerX-x);
  // 遠處循環招呼。玩家走到身邊時維持展示或舉手求救，直到互動完成。
  const pose=distance<52?2:[0,0,1,2,2,1][Math.floor(t*2.5)%6];
  return castFrame(c,'visitors',key,pose,58,x,y,playerX>x?1:-1);
}
