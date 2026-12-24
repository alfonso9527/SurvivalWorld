// 固定路徑供單檔版內嵌。進入預覽時才載入所選房間與首領。
const raidActors=[
  'assets/enemies/raids/clock.webp?v=500',
  'assets/enemies/raids/rail.webp?v=500',
  'assets/enemies/raids/tide.webp?v=500',
  'assets/enemies/raids/mirror.webp?v=500',
  'assets/enemies/raids/forge.webp?v=500',
  'assets/enemies/raids/snow.webp?v=500',
  'assets/enemies/raids/storm.webp?v=500',
  'assets/enemies/raids/music.webp?v=500',
  'assets/enemies/raids/ink.webp?v=500',
  'assets/enemies/raids/zero.webp?v=500'
];
const raidChambers=[
  'assets/world/raids/clock.webp?v=500',
  'assets/world/raids/rail.webp?v=500',
  'assets/world/raids/tide.webp?v=500',
  'assets/world/raids/mirror.webp?v=500',
  'assets/world/raids/forge.webp?v=500',
  'assets/world/raids/snow.webp?v=500',
  'assets/world/raids/storm.webp?v=500',
  'assets/world/raids/music.webp?v=500',
  'assets/world/raids/ink.webp?v=500',
  'assets/world/raids/zero.webp?v=500',
  'assets/world/raids/embers.webp?v=500',
  'assets/world/raids/void.webp?v=500'
];

export const raidFrame={width:352,height:224,x:176,y:218,columns:4,rows:3};
const raidTextures=new Map();
function raidImage(path) {
  if(!path || typeof Image==='undefined') return null;
  if(!raidTextures.has(path)) {
    const img=new Image();
    img.src=path;
    raidTextures.set(path,img);
  }
  return raidTextures.get(path);
}

export function raidSheet(tier) {
  const img=raidImage(raidActors[tier]);
  const {width,height,columns,rows}=raidFrame;
  return img?.complete && img.naturalWidth===columns*width && img.naturalHeight===rows*height ? img : null;
}
export function raidScenery(tier,world=0) {
  const img=raidImage(raidChambers[tier===9 && world?9+world:tier]);
  return img?.complete && img.naturalWidth===1024 && img.naturalHeight===378 ? img : null;
}
// 預覽是靜態畫面，最後一張抵達再繪製。若貼圖損壞，舊版繪圖仍可獨立使用。
export function waitRaidArt(tier,ready) {
  const pending=[raidImage(raidActors[tier]),raidImage(raidChambers[tier])].filter(img=>img && !img.complete);
  if(!pending.length) return ready();
  let count=pending.length;
  for(const img of pending) {
    const finish=()=>{
      img.removeEventListener('load',finish);
      img.removeEventListener('error',finish);
      if(--count===0) ready();
    };
    img.addEventListener('load',finish,{once:true});
    img.addEventListener('error',finish,{once:true});
  }
}
