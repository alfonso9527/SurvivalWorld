// 七件實體武裝各自往返。座標以座墊為原點，戰鬥保留離陣時的世界位置，回程追隨移動中的御座。
export const weaponTrip=.58;
export function royalRack(seat,n,t,dir=1){
  const a=(n-3)*.459;
  const offset=seat===4?33:0;
  const x=offset+Math.sin(a)*(seat===4?87:104);
  const y=-19-(seat===4?101:111)*Math.cos(a)+Math.sin(2.5*t+n*1.25)*3;
  return {x:x*dir,y,angle:-Math.PI/2+dir*(a*.79+Math.sin(1.9*t+n)*.055)};
}
export function royalDispatch(m,p,seat,lift,weapon,target,all){
  const rack=m.flights??=Array(7).fill(null);
  const dir=Math.sign(target.x-p.x)||p.dir;
  for(let j=0;j<(all?7:1);j++){
    const n=(weapon+j)%7,prev=rack[n];
    if(prev && prev.seat===seat && m.t-prev.at<weaponTrip)continue;
    const from=royalRack(seat,n,m.t,p.dir);
    const spread=all?Math.sin(j*2.4)*12:0;
    rack[n]={seat,at:m.t+j*.064,x:p.x+from.x,y:p.y-lift+from.y,angle:from.angle,
      to:target.x+dir*(all?spread:0),ty:target.y-25+(all?Math.cos(j*2.4)*12:0),dir};
  }
}
export function advanceRack(m,p,getLift,dt){
  let lift;
  for(let n=0;n<7;n++){
    const f=m.flights[n];
    if(!f || f.at<=m.t-dt+1e-8 || f.at>m.t)continue;
    lift??=getLift();
    const from=royalRack(f.seat,n,f.at,p.dir);
    f.x=p.x+from.x;f.y=p.y-lift+from.y;f.angle=from.angle;
  }
}
function turnWeapon(a,b,q){
  return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*q;
}
export function royalFlight(f,home,now,n){
  if(!f || now<f.at || now-f.at>=weaponTrip)return null;
  const u=(now-f.at)/weaponTrip,dx=f.to-f.x,dy=f.ty-f.y;
  const angle=Math.atan2(dy,dx),s=f.dir;
  const size=Math.sin(u*Math.PI),swing=n===1 || n===2 || n===4;
  let x,y,rot;
  if(u<.49){
    const q=u/.49,z=q*q*(3-2*q);
    x=f.x+dx*z-s*Math.sin(q*Math.PI)*12;
    y=f.y+dy*z-30*Math.sin(q*Math.PI);
    rot=turnWeapon(f.angle,angle,q)+(swing?s*q*2*Math.PI:0);
  }else if(u<.62){
    const q=(u-.49)/.13;
    x=f.to+s*10*Math.sin(q*Math.PI);y=f.ty-5*Math.sin(q*2*Math.PI);
    rot=angle+s*Math.sin(q*Math.PI)*(swing?1.65:.34);
  }else{
    const q=(u-.62)/.38,z=1-(1-q)**2;
    x=f.to+(home.x-f.to)*z+s*Math.sin(q*Math.PI)*28;
    y=f.ty+(home.y-f.ty)*z-45*Math.sin(q*Math.PI);
    rot=turnWeapon(angle,home.angle,z);
  }
  return {x,y,angle:rot,scale:.88+size*.37,impact:u>=.46 && u<.67};
}
