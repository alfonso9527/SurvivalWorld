import { asHunter, hunters } from './enemy-types.js';
import { signalPositions, infectedLooks } from './disaster-data.js';

// 暫定試玩配置。出發時固定版本，舊檔途中抵達不追加敵人。
export const packVersion=1;

// 從路段內找空位，避開路障、互動點和其他怪物，不消耗地圖亂數。
function freeSpot(f,left,right,points) {
  const gaps=[
    ...f.enemies.map(m=>[m.x,85]),
    ...f.blocks.map(b=>[b.x,b.w/2+44]),
    ...points.map(x=>[x,48])
  ].filter(([x,r])=>x+r>left && x-r<right);
  let best=-Infinity,spot;
  for(let x=left+70;x<=right-70;x+=10) {
    let gap=Infinity;
    for(const [pos,r] of gaps) gap=Math.min(gap,Math.abs(pos-x)-r);
    if(gap>best) { best=gap;spot=x; }
  }
  return best>=0?spot:null;
}

function routes(a,left,right,look=0) {
  const sorted=[...a.enemies].sort((m,n)=>m.x-n.x);
  for(const [i,m] of sorted.entries()) {
    if(m.kind==='king') continue;
    // 只在生成時依站位分配造型。死亡、讀檔及跟進電梯都不重新編號。
    if(m.undead) m.infectedLook=infectedLooks[look++%infectedLooks.length];
    let lo=Math.max(left,m.x-105),hi=Math.min(right,m.x+105);
    if(i) lo=Math.max(lo,(sorted[i-1].x+m.x)/2+15);
    if(i+1<sorted.length) hi=Math.min(hi,(sorted[i+1].x+m.x)/2-15);
    for(const b of a.blocks) {
      if(b.x<m.x) lo=Math.max(lo,b.x+b.w/2+10);
      else hi=Math.min(hi,b.x-b.w/2-10);
    }
    // 側室進出點兩側留出觀察空間。
    if(a.center!==undefined) {
      if(m.x<a.center) hi=Math.min(hi,a.center-202);
      else lo=Math.max(lo,a.center+202);
    }
    if(lo<m.x && hi>m.x) {
      m.patrol={left:lo,right:hi};
      m.dir=i%2?1:-1;
    }
  }
}

export function populatePacks(f,monster,gate) {
  const cub=x=>({...monster(x),kind:'cub',...(f.world.id==='outbreak'?{undead:true}:{})});
  const points=f.sites.map(o=>o.x);
  if(f.disaster) points.push(...signalPositions(f));
  // 守衛仍在原清單末端，維持戰鬥及任務的處理順序。
  const insert=m=>f.enemies.splice(-1,0,m);
  for(const x of [(f.exploration || f.disaster?.city)?546:600,955,1430]) insert(cub(x));
  const types=Object.keys(hunters);
  for(const [i,z] of f.zones.entries()) {
    const kind=types[(i+f.theme+f.world.region+(f.exploration?.species??0))%types.length];
    for(let j=0;j<(f.exploration?.density??3);j++) {
      const x=freeSpot(f,z.left,z.right,points);
      if(x===null) break;
      insert(j===0?asHunter(monster(x),kind):cub(x));
    }
  }
  routes(f,gate+200,f.end-10);
  for(const [i,r] of f.rooms.entries()) {
    if(i===f.disaster?.city?.annex) r.enemies.push(cub(2*r.center-r.enemies[0].x));
    else r.enemies.push(cub(r.center-230),cub(r.center+230));
    routes(r,r.left+22,r.right-10,i);
  }
}
