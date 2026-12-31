import { spiritAttackEffect } from './spirit-effects.js';
import { saddleId } from '../src/cavalry.js';
import { drawSpiritFrame, spiritPose } from './spirit-atlas.js';
import { glow, line, poly, rect } from './paint.js';
import { maxSpirit } from '../src/contract.js';

// 每幀以背脊或龍額為錨點。起跳幀的墊高已包含在圖集校正內。
const saddleFrames=[
 ['night',1.63,-3,[25,23,19,25,22,24,22,18,24,22],'#c27bff'],
 ['frost',1.63,-3,[25,23,19,25,22,24,22,18,24,22],'#83eaff'],
 ['crane',1.76,-1,[24,23,23,24,23],'#fff7c1'],
 ['python',1.75,-3,[17,14,13,21,16],'#93eda6'],
 ['horse',1.7,-3,[26,24,25,30,23],'#ffb68e'],
 ['tiger',1.85,-2,[29,24,22,31,26],'#ff766a'],
 ['rabbit',2.14,-6,[21,19,22,28,20],'#c3ffdf'],
 ['bull',1.83,-3,[29,24,24,29,24],'#91daff'],
 ['ram',1.85,-3,[27,23,23,28,25],'#ffce71'],
 ['phoenix',1.98,-1,[26,24,24,25,24],'#ff9953'],
 ['dragon',2.08,19,[51,46,43,48,45],'#91eaff']
];
export function contractRide(c,p,t,stride,gait,strikes){
  const id=saddleId(p),u=p.pack?.units[id];
  if(!u?.out)return;
  const [shape,size,anchor,heights,tint]=saddleFrames[id];
  const fly=id===2 || id>=9,cycle=stride>.05?Math.abs(gait/(2*Math.PI))%1:null;
  const phase=u.flash?Math.max(0,1-u.flash/(u.cast?.3:.15)):1;
  const frame=spiritPose(shape,t,phase,cycle);
  const air=fly?12+4*Math.sin(t*3.3):0;
  const k=size;
  const lift=air+k*heights[frame]-2;
  c.save();c.translate(p.x,p.y);c.scale(p.dir,1);
  glow(c,0,-2,42,'#07132da1',.12);
  if(fly || id===1 || stride>.4){
    for(let i=0;i<16;i++){
      const a=(t*(id===10?.7:1.4)+i/16)%1;
      const x=-(24+a*(id===10?107:70))*Math.max(.5,stride),y=-air-5+Math.sin(i*2+t*3)*5-(fly?a*16:0);
      c.globalAlpha=(1-a)*.76;
      if(id===10){
        glow(c,x-20,y,20,'#83ddffec',.44);
        if(i%5===0){line(c,x,y,x-8,y+9,'#d9ffff',2);line(c,x-8,y+9,x+2,y+6,tint);line(c,x+2,y+6,x-6,y+17,tint);}
      }else if(id===1 || id===9){
        poly(c,[[x,y],[x-(id===9?12:4),y-9-9*a],[x-8,y+1]],tint);
        glow(c,x,y-3,10,tint+'94');
      }else line(c,x,y,x-7,y-2,tint);
    }
    c.globalAlpha=1;
  }
  c.save();c.translate(-anchor*k,-air);c.scale(k,k);
  if(!drawSpiritFrame(c,shape,t,phase,cycle,tint)){
    glow(c,anchor,-heights[frame]/2,25,tint+'bf');
    rect(c,anchor-11,-heights[frame],22,3,tint);
  }
  c.restore();
  if(id!==10){
    poly(c,[[-14,-lift-2],[14,-lift-2],[11,-lift+5],[0,-lift+9],[-11,-lift+5]],'#19253e');
    line(c,-12,-lift,12,-lift,'#f6ce7d',2);
    line(c,-9,-lift+4,0,-lift+8,tint);line(c,0,-lift+8,10,-lift+4,tint);
  }
  c.restore();
  if(u.flash){
    const hit=strikes?.get(u),tx=hit?.x??p.x+u.aim,ty=hit?.y??p.y-19,dir=Math.sign(tx-p.x)||p.dir;
    spiritAttackEffect(c,{shape,color:tint},tx,ty,p.x+dir*19,p.y-lift+9,dir,phase,!!u.cast);
  }
  if(p.pack.units.filter(v=>v.out).length<=3){
    rect(c,p.x-19,p.y+5,38,4,'#081425');
    rect(c,p.x-18,p.y+6,36*u.hp/maxSpirit(p,u),2,tint);
  }
  return {lift,stand:id===7 || id===10};
}
