// 頭冠、甲冑各一列，最下方為直立神兵。兵器的中心線穿過握柄，非刀刃的外接框中心。
export const deityAtlas='assets/royal/deities.webp?v=1010';
const deityColumn={wukong:0,yang:1,nezha:2,guan:3,xing:4};
const deityHeads=[33,33,36,39,31],deityPlates=[34,35,32,37,43];
let divineImage;
export function divineSheet(){
  if(typeof Image==='undefined')return null;
  if(!divineImage){
    divineImage=new Image();
    divineImage.src=deityAtlas;
  }
  return divineImage.complete && divineImage.naturalWidth===800?divineImage:null;
}
export function divineSheetPending(){
  return divineImage && !divineImage.complete?divineImage:null;
}
function deityPart(c,i,row,x,y,w,h,center=80){
  const img=divineSheet();
  if(!img)return false;
  c.save();c.imageSmoothingEnabled=true;
  c.drawImage(img,160*i,160*row,160,row===2?320:160,x-w*center/160,y,w,h);
  c.restore();return true;
}
export function deityFace(c,id,icon=false){
  const i=deityColumn[id],s=icon?50:deityHeads[i];
  return deityPart(c,i,0,0,-s/2,s,s);
}
export function deityArmor(c,id){
  const i=deityColumn[id],h=id==='xing'?31:27;
  return deityPart(c,i,1,0,6-h,deityPlates[i],h);
}
export function deityWeapon(c,id){
  const i=deityColumn[id];
  // 保持手後約 19 格，留出下手握柄的位置。讓棍、三尖刀、火尖槍、偃月刀和巨斧各有份量。
  return deityPart(c,i,2,0,-weaponReach[id],[28,39,38,49,56][i],weaponReach[id]+20,[80,80,80,72,64][i]);
}
export const weaponReach={wukong:43,yang:53,nezha:49,guan:54,xing:42};
