import { royalRack, royalFlight } from '../src/royal-weapons.js';
import { iceBlade, throneColors } from './reaper-art.js';
import { glow, poly, line } from './paint.js';

function regentSteel(c,n,col){
  const x=[9,28,10,42,10,14,22][n];
  c.translate(-[10,17,19,28,23,6,17][n],0);
  iceBlade(c,n);
  for(const side of [-1,1]){
    c.save();c.translate(x,0);c.scale(1,side);
    poly(c,[[-7,0],[-1,3],[6,11],[0,9],[-5,5]],'#30162d');
    poly(c,[[-5,0],[0,3],[5,10],[0,7],[-4,4]],'#ffc261');
    line(c,-1,3,4,9,'#fff3b9');
    c.restore();
  }
  poly(c,[[x-6,0],[x,-5],[x+6,0],[x,5]],'#895429');
  poly(c,[[x-4,0],[x,-3],[x+4,0],[x,3]],col);
  if(n===0 || n===2 || n===3){
    const tip=n===0?29:n===2?46:64;
    poly(c,[[x+4,0],[x+9,-2],[tip,0],[x+9,2]],'#efffff');
    line(c,x+6,-3,tip-5,-2,col);
  }
  if(n===5)poly(c,[[15,0],[7,-5],[30,0],[7,5]],col);
}
function regentWeapon(c,n,pos,lead,ghost){
  const col=throneColors[n];
  c.save();c.translate(pos.x,pos.y);c.rotate(pos.angle);
  const k=[.93,.76,.9,.76,.8,.77,.93][n]*(pos.scale||1)*(lead?1.1:1);
  c.scale(k,k);
  if(!ghost){
    glow(c,0,0,lead?35:27,lead?'#f3ac53c9':'#0b1e52eb');
    glow(c,8,0,23,col+'8a',.6);
    if(lead && !pos.scale){
      poly(c,[[-29,0],[-22,-4],[-15,0],[-22,4]],'#ffbc46');
      poly(c,[[-26,0],[-22,-2],[-18,0],[-22,2]],'#fffacc');
    }
    if(pos.impact){
      c.beginPath();c.arc(0,0,28,-1.5,1.5);c.arc(-8,0,30,1.24,-1.24,true);
      c.fillStyle=col;c.fill();
    }
  }
  if(n===0){
    c.save();c.translate(0,-6);c.rotate(.35);regentSteel(c,n,col);c.restore();
    c.translate(0,5);c.rotate(-.35);
  }
  regentSteel(c,n,col);c.restore();
}
export function flyingRegalia(c,p,t,seat,lift,m){
  const now=m?.t??t;
  for(let n=0;n<7;n++){
    const home=royalRack(seat,n,now,p.dir);
    home.x+=p.x;home.y+=p.y-lift;
    const f=m?.flights?.[n],lead=n===p.legion.weapon;
    const pos=f?.seat===seat && royalFlight(f,home,now,n);
    if(pos){
      for(let i=2;i>0;i--){
        const ghost=royalFlight(f,home,now-i*.032,n);
        if(!ghost)continue;
        c.save();c.globalAlpha*=.3/i;regentWeapon(c,n,ghost,lead,true);c.restore();
      }
    }
    regentWeapon(c,n,pos||home,lead,false);
  }
}
