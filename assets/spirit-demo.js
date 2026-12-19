import { drawSpirits } from './spirits.js';
import { foe } from './actors.js';
import { rect, line, poly, glow, textAt } from './paint.js';
import { summonRoster } from '../src/summon-data.js';
import { spiritHealth, maxSpirit } from '../src/contract.js';
import { spiritTiming } from '../src/summons.js';

// 試演台與戰鬥共用造型與姿勢。外圈星軌、地面與光源只供圖鑑顯示。
function contractStage(c,time,col) {
  rect(c,0,0,280,134,'#070e20');
  glow(c,136,77,164,'#29365c',.67);
  for(const direction of [-1,1]) {
    c.save();c.translate(140,0);c.scale(direction,1);
    for(let j=0;j<6;j++) {
      const x=132-j*23,y=55+Math.sin(j*2)*9+j*7;
      poly(c,[[x-41,115],[x,y],[x+11,y+14],[x+27,y+8],[x+44,115]],j%2?'#101d37':'#142540');
      poly(c,[[x-16,y+23],[x,y],[x+6,y+9],[x,y+5]],'#314665');
    }
    for(let j=0;j<22;j++) {
      const x=(j*59)%140,y=(j*27)%80+8;
      rect(c,x,y,1,1,j%3?'#415680':col+'b0');
    }
    c.restore();
  }
  c.save();c.translate(140,79);c.rotate(.15*time);
  for(const r of [52,57]) {
    c.strokeStyle=col+'5c';c.lineWidth=.5;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
  }
  for(let i=0;i<32;i++) {
    c.rotate(Math.PI/16);
    if(i%4===0) poly(c,[[0,-62],[2,-54],[0,-49],[-2,-54]],'#ffe5a693');
    else rect(c,0,-56,1,3,col+'66');
  }
  c.restore();
  rect(c,0,112,280,22,'#0c1429');
  glow(c,140,112,155,col+'55',.105);
  for(const r of [65,117,130]) {
    c.strokeStyle=col+'80';c.lineWidth=.7;c.beginPath();c.ellipse(140,112,r,r*.12,0,0,2*Math.PI);c.stroke();
  }
  for(const x of [6,268]) for(const y of [6,122]) {
    line(c,x,y,x+5,y,'#e7c58c');line(c,x<20?x:x+5,y,x<20?x:x+5,y+(y<20?5:-5),'#e7c58c');
  }
}
export function drawSpiritDemo(c,tier,seconds) {
  const group=summonRoster[tier],s=group.members[0],col=s.color;
  const time=seconds%4.2,special=time<2.4;
  const elapsed=(time-(special ? .5 : 2.7))/3;
  const span=special?spiritTiming.skill:spiritTiming.basic;
  const flash=elapsed>=0?Math.max(0,span-elapsed):0;
  const y=112,enemy=tier===0?140:198;
  const distance=tier===0?78:Math.min(116,Math.max(96,s.reach));
  const advance=flash?Math.sin(Math.PI*(1-flash/span))*(tier===0?31:s.reach<70?38:5):0;
  const units=group.members.map((m,i)=>({dx:enemy+(i?1:-1)*(distance-advance),aim:enemy,hp:spiritHealth(tier),
    flash,attack:flash,skill:special?spiritTiming.cooldown:0}));
  const p={x:0,y,dir:1,vx:0,pack:{units,active:true,tier}};
  c.save();c.scale(c.canvas.width/280,c.canvas.height/134);
  contractStage(c,seconds,col);
  textAt(c,special?'自動技':'普攻',16,15,10,col,'left');
  textAt(c,'1/3 速',264,15,9,'#acbfd0','right');
  for(const u of units) glow(c,u.dx,y,37,'#05091eda',.15);
  foe(c,{x:enemy,y,dir:-1,hurt:flash && elapsed<.12,hp:1,max:1},time);
  drawSpirits(c,p,seconds/3,undefined,true);
  c.restore();
}
