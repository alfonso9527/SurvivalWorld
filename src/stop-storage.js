// 永久地圖有大量重複的怪物、家具及地形欄位。用滑動視窗記下相同字串的位置和長度，
// 存完整場景而非重跑亂數。只壓縮離場後不再計時的地圖，進場時再還原。
const stopWindow=8190,stopMarker=0xe000,maxStopSize=262144;
function packScene(raw) {
  const index=new Map();
  let out='';
  for(let i=0;i<raw.length;) {
    const key=raw.slice(i,i+4),prev=index.get(key);
    index.set(key,i);
    if(prev!==undefined && i-prev<=stopWindow && key.length===4) {
      let size=4;
      while(size<255 && i+size<raw.length && raw[prev+size]===raw[i+size]) size++;
      out+=String.fromCharCode(stopMarker+i-prev,256+size);
      i+=size;
    } else {
      const u=raw.charCodeAt(i++);
      out+=u<0xd800?String.fromCharCode(u):String.fromCharCode(stopMarker,u-0xd800+256);
    }
  }
  return out;
}
function unpackScene(text) {
  if(typeof text!=='string' || text.length>maxStopSize) return null;
  const units=new Uint16Array(maxStopSize);
  let used=0;
  for(let i=0;i<text.length;i++) {
    if(used===maxStopSize) return null;
    const u=text.charCodeAt(i);
    if(u<0xd800) units[used++]=u;
    else {
      const dist=u-stopMarker,size=text.charCodeAt(++i)-256;
      if(i>=text.length || dist<0 || dist>stopWindow || dist>used || size<0) return null;
      if(!dist) {
        if(size>0x27ff) return null;
        units[used++]=0xd800+size;
      } else {
        if(size<4 || size>255 || used+size>maxStopSize) return null;
        const start=used-dist;
        for(let j=0;j<size;j++) units[used++]=units[start+j];
      }
    }
  }
  let raw='';
  for(let i=0;i<used;i+=8192) raw+=String.fromCharCode(...units.subarray(i,Math.min(used,i+8192)));
  try {return JSON.parse(raw);} catch {return null;}
}
export function archiveScene(f) {
  if(f.limit!==null || f.world.id==='haven') return f;
  const raw=JSON.stringify(f);
  if(raw.length>maxStopSize) return f;
  const packed=packScene(raw);
  return packed.length<raw.length?{n:f.n,world:f.world,limit:null,packed}:f;
}
export const restoreScene=f=>f.packed===undefined?f:unpackScene(f.packed);

// 讀檔及資料改變時必須逐層核對。相同存檔實例的不可變字串只校驗一次。
const verifiedScenes=new WeakMap();
export function checkScene(entry,check) {
  if(entry.packed===undefined) return check(entry);
  if(typeof entry.packed!=='string' || entry.limit!==null) return false;
  const header=JSON.stringify([entry.n,entry.world]),prior=verifiedScenes.get(entry);
  if(prior?.header===header && prior.packed===entry.packed) return true;
  const f=restoreScene(entry);
  if(!f || f.packed!==undefined || f.limit!==null || f.world?.id==='haven' ||
     JSON.stringify([f.n,f.world])!==header || !check(f)) return false;
  verifiedScenes.set(entry,{header,packed:entry.packed});
  return true;
}
