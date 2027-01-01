import { BAY, DECK, bottom, deckOf, widths } from '../src/building.js';
import { rect, fade, textAt, glow } from './paint.js';
import { hero } from './actors.js';
import { prop } from './props.js';
import { privateCabin } from './quarters.js';
import { hatchX } from '../src/cabin-visit.js';
import { drawTravelers } from './starport.js';

// 訪客使用獨立座標，不把遠端樓板、物品或角色放入玩家的正式世界。
export function paintFriendRoom(canvas,w,p,t){
  const c=canvas.getContext('2d'),width=canvas.width,h=canvas.height;
  const total=widths(w.cabin)[w.deck],left=13-BAY*(total-1),right=209;
  const cam=w.cam=right-left<width?(left+right-width)/2:Math.max(left,Math.min(w.x-width/2,right-width));
  fade(c,0,0,width,h,'#0a1524','#2e3850');
  for(let i=0;i<45;i++)rect(c,i*113%width,(i*51+t*6)%h,2,2,'#7996a0');
  c.save();c.translate(-cam,208-w.y);
  const y=w.y;
  for(let i=Math.max(0,Math.floor(-(cam+width)/BAY));i<Math.min(total,Math.ceil((209-cam)/BAY));i++){
    const x=13-BAY*i;
    fade(c,x,y-159,BAY,159,w.deck?'#37627a':'#775544','#1b2131');
    rect(c,x,y-160,5,160,'#0a1320');rect(c,x,y-162,BAY,5,'#172537');
    rect(c,x+35,y-150,100,3,'#ffe9a6');glow(c,x+85,y-144,72,'#ffba764a');
    rect(c,x+7,y-76,BAY-9,4,'#182032');
    rect(c,x,y,BAY,15,'#0d1721');rect(c,x,y,BAY,3,'#edbc77');
    textAt(c,'艙房 '+(i+1),x+85,y-121,12,'#f0d5a7');
  }
  for(const o of w.cabin.items)if(deckOf(o)===w.deck && o.x>cam-100 && o.x<cam+width+100)prop(c,o.type,o.x,bottom(o),true,t);
  for(const k of w.cabin.closed){
    const [deck,bay]=k.split(':').map(Number);
    if(deck===w.deck)privateCabin(c,hatchX(bay),y,t,false,BAY);
  }
  c.save();c.beginPath();c.rect(cam,y-DECK,width,DECK+10);c.clip();
  drawTravelers(c,w,t,cam,width,w.tracks);c.restore();
  const a={x:w.x,y,grounded:true,dir:w.dir,wear:p.wear,look:p.look,color:p.color,swing:0};
  hero(c,a,t,false,w.vx?Math.sin(t*14):0,w.vx?1:0);
  textAt(c,'▼ 我',w.x,y-70,12,'#a4ffdf');c.restore();
}
