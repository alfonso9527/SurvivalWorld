// 殭屍都市原型。位置、支線物資與配置區間皆為試玩值，座標與樓層一起保存。
export const cityBuildings={
  flats:{name:'住宅區',stock:'wood',color:'#ffbc83',stair:'上樓'},
  shops:{name:'商業區',stock:'food',color:'#ff94c7',stair:'入內'},
  hospital:{name:'醫院',stock:'herb',color:'#75f1cf',stair:'上樓'},
  police:{name:'警察局',stock:'gear',color:'#81caff',stair:'入內'},
  bunker:{name:'地下避難所',stock:'gem',color:'#c8acff',stair:'下樓'},
  camp:{name:'倖存者營地',stock:'food',color:'#ffdd74',stair:'入內'}
};
const cityKinds=Object.keys(cityBuildings);
const annexBand=[594,622];
const cityBands=[[398,462],[1010,1080],[1550,1780]];
export const cityAnnex=f=>f.rooms[f.disaster.city.annex];
export const cityLayoutVersion=1;

// 以門為原點移動整間側室。內外出口一致，崩塌邊界仍用同一個主街座標。
function shiftRoom(f,index,dx) {
  const r=f.rooms[index];
  const entry=f.sites.find(o=>o.type==='enter' && o.to===index);
  if(r.secret) {
    const lock=f.blocks.find(b=>b.secret && b.x===r.center);
    lock.entryX=r.center+dx;
    lock.x=lock.entryX-115;
  }
  entry.x+=dx;
  r.left+=dx;r.right+=dx;r.center+=dx;
  for(const list of [r.sites,r.loot,r.objects,r.enemies,r.ledges]) for(const o of list) {
    o.x+=dx;
    if(o.aimX!==undefined) o.aimX+=dx;
  }
}

export function generateCity(f,random,drop,monster,base) {
  const roll=(lo,hi)=>lo+Math.floor(random()*(hi-lo+1));
  const points=cityBands.map(([lo,hi])=>roll(lo,hi));
  const annex=f.rooms.length;
  f.disaster.city={version:cityLayoutVersion,points,annex};
  const pool=[];
  function draw() {
    if(!pool.length) pool.push(...cityKinds);
    return pool.splice(roll(0,pool.length-1),1)[0];
  }
  // 第一個岔口位於取樣點和路障之間。不必拆障，進去後也可以立刻原路退出。
  const building=draw(),profile=cityBuildings[building],center=roll(...annexBand);
  const side=roll(0,1)?1:-1;
  f.rooms.push({building,center,left:center-320,right:center+320,kind:4,name:profile.name,
    stair:profile.stair,visited:false,blocks:[],objects:[],
    ledges:[{x:center-160*side,h:70,w:118}],
    loot:[drop(center+145*side,base,profile.stock),drop(center-160*side,base-70,profile.stock)],
    enemies:[{...monster(center+265*side),kind:'cub',undead:true}],
    sites:[{type:'exit',x:center},{type:'cache',x:center+235*side}]});
  // 寶庫保持為主街末站。地下診所、維修師和星狐仍使用原本的房間編號。
  f.sites.unshift({type:'enter',x:center,to:annex});
  for(const [i,z] of f.zones.entries()) {
    const room=f.rooms[i+1];
    shiftRoom(f,i+1,roll(-82,82));
    const key=room.secret?cityKinds[roll(0,cityKinds.length-1)]:draw();
    const site=cityBuildings[key];
    room.building=key;
    room.name=site.name;
    room.stair=site.stair;
    z.name=room.secret?'封鎖街區':site.name;
    room.loot.push(drop(room.center+(roll(0,1)?155:-155),base,site.stock));
  }
  return f;
}

// 只驗證固定幾何與類型，已拿走的物品、已清空的怪群和擊破的路障不回填。
export function validCity(f) {
  const city=f.disaster?.city;
  if(city===undefined) return true;
  if(!city || f.world.id!=='outbreak' || city.version!==cityLayoutVersion ||
    !Array.isArray(city.points) || city.points.length!==cityBands.length ||
    !cityBands.every(([lo,hi],i)=>Number.isInteger(city.points[i]) && city.points[i]>=lo && city.points[i]<=hi) ||
    city.annex!==f.zones.length+1 || f.rooms.length!==city.annex+1) return false;
  const entries=f.sites.filter(o=>o.type==='enter');
  const branch=cityAnnex(f);
  if(entries.length!==f.rooms.length || !Number.isInteger(branch.center) ||
    branch.center<annexBand[0] || branch.center>annexBand[1] || branch.secret) return false;
  const positions=[...city.points,...f.sites.map(o=>o.x)];
  if(positions.some((x,i)=>positions.slice(i+1).some(y=>Math.abs(y-x)<=84) ||
    f.blocks.some(b=>Math.abs(b.x-x)<=b.w/2+42+9))) return false;
  return f.rooms.every((r,i)=>{
    const exits=r.sites.filter(o=>o.type==='exit');
    const building=cityBuildings[r.building];
    return (i===0?r.building===undefined:
      typeof r.building==='string' && Object.hasOwn(cityBuildings,r.building) && r.name===building.name) &&
      entries.some(o=>o.to===i && o.x===r.center) && exits.length===1 && exits[0].x===r.center &&
      r.center>r.left+42 && r.center<r.right-42 && r.center<f.end &&
      (!r.secret || f.blocks.some(b=>b.secret && b.entryX===r.center));
  });
}
