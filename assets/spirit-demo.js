import { drawSpirits } from './spirits.js';
import { foe } from './actors.js';
import { rect, line, glow, textAt } from './paint.js';
import { summonRoster } from '../src/summon-data.js';
import { spiritHealth, spiritTiming } from '../src/summons.js';

// 圖鑑使用獨立的試演角色。只借用正式繪製函式，不進入戰鬥迴圈。
export function drawSpiritDemo(c,tier,seconds) {
  const group=summonRoster[tier],s=group.members[0],col=s.color;
  const time=seconds%4.2,special=time<2.4;
  const elapsed=(time-(special ? .5 : 2.7))/3;
  const span=special?spiritTiming.skill:spiritTiming.basic;
  const flash=elapsed>=0?Math.max(0,span-elapsed):0;
  const y=102,enemy=tier===0?150:181,reach=Math.min(s.reach-2,115);
  const units=group.members.map((m,i)=>({dx:enemy-reach+(i?14:0),aim:enemy,hp:spiritHealth(tier),
    flash,attack:flash,skill:special?spiritTiming.cooldown:0}));
  const p={x:0,y,dir:1,vx:0,pack:{units,active:true,tier}};
  rect(c,0,0,256,112,'#091424');
  glow(c,120,68,140,'#2a4e75a8',.63);
  for(let i=0;i<22;i++) {
    const x=(i*39+11)%256,h=16+i*19%42;
    rect(c,x,y-h,16,h,'#12243a');rect(c,x+3,y-h+3,3,2,'#345672');
  }
  for(let x=-10;x<266;x+=16) line(c,x,y,x-8,y+9,'#2d4960');
  rect(c,0,y,256,2,'#4f6a7d');
  textAt(c,special?'自動技':'普攻',9,13,10,col,'left');
  textAt(c,'1/3 速',246,13,10,'#acbfd0','right');
  foe(c,{x:enemy,y,dir:-1,hurt:flash && elapsed<.12,hp:1,max:1},time);
  drawSpirits(c,p,time/3);
}
