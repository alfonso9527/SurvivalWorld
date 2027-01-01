import { hero } from './actors.js';
import { rect, textAt } from './paint.js';
import { starSample } from '../src/starport-actors.js';

// 同一入口多人重疊時只錯開畫面站位，不移動玩家本人或變更交易距離。
export function drawTravelers(c,p,t,cam,w,tracks,alpha=1){
  if(!tracks?.size)return;
  const now=performance.now(),occupied=[p],badges=[];
  for(const track of tracks.values()){
    const point=starSample(track,now);
    if(point.x<cam-45 || point.x>cam+w+45)continue;
    const {y,grounded,moving}=point;
    let x=point.x;
    for(const shift of [0,42,-42,84,-84,126,-126]){
      const at=point.x+shift;
      if(at>cam+18 && at<cam+w-18 && !occupied.some(a=>Math.abs(a.x-at)<29 && Math.abs(a.y-y)<38)){x=at;break;}
    }
    occupied.push({x,y});
    const actor={...track.doll,...point,x:Math.round(x),y:Math.round(y)};
    const walk=moving && grounded?Math.sin(t*14):0;
    if(grounded){
      rect(c,x-17,y-3,34,4,'#071022b8');
      rect(c,x-12,y-1,24,2,'#57f3d9');
    }
    hero(c,actor,t,false,walk,moving?1:0);
    if(actor.swing && alpha){
      c.save();c.translate(x,y-22);c.scale(actor.dir||1,1);
      c.globalAlpha*=alpha;c.strokeStyle='#96efff';c.lineWidth=2;
      c.beginPath();c.ellipse(25,0,23,16,-.28,-1.5,1.15);c.stroke();c.restore();
    }
    const center=Math.min(cam+w-56,Math.max(cam+56,x));
    let top=Math.max(15,y-83);
    while(top>45 && badges.some(b=>Math.abs(b.x-center)<110 && Math.abs(b.top-top)<30))top-=31;
    badges.push({x:center,top,track});
  }
  for(const {x,top,track} of badges){
    rect(c,x-54,top-13,108,28,'#061d2df2');
    rect(c,x-54,top+14,108,1,'#56e5c7');
    textAt(c,'◆ '+track.label,x,top-5,track.label.length>=8?10:11,'#83ffdc');
    textAt(c,track.role,x,top+7,9,'#dbf3ff');
  }
}
