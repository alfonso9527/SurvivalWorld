import { raidItems, raidSets } from '../src/raid-gear.js';
import { tossDuration } from '../src/ground-gear.js';
import { rect, line, poly, glow, textAt } from './paint.js';
import { paintGear } from './gear-icons.js';
import { gearItems } from '../src/equipment.js';
import { supplyCases } from '../src/supplies.js';

const snackColors={noodles:'#ff793e',sandwich:'#94dd6b',burger:'#ffbe45',cola:'#ff5357',
  riceball:'#a4f0da',hotdog:'#ff9864',juice:'#ffc747',sports:'#50cdfc'};

// 地面散裝與箱面使用相同的輪廓，空間只有二十個畫素。
export function drawSnack(c,id,x,y) {
  c.save();c.translate(Math.round(x),Math.round(y));
  const ink='#281e31',bread='#ec963c',white='#fff6d6',accent=snackColors[id];
  const bar=(a,b,w,h,color)=>rect(c,a,b,w,h,color);
  if(id==='burger') {
    bar(-9,-4,18,11,ink);bar(-7,-7,14,3,ink);bar(-5,-8,10,1,ink);
    bar(-8,-4,16,3,bread);bar(-6,-6,12,3,'#ffbf58');
    for(const a of [-4,0,3]) bar(a,-5+(a===0),2,1,white);
    bar(-9,-1,18,2,'#91d441');bar(-7,1,14,1,'#e74d35');
    bar(-8,2,16,2,'#743428');bar(-7,4,14,2,bread);
    poly(c,[[-6,1],[1,1],[-2,4]],'#ffe55e');
  } else if(id==='sandwich') {
    poly(c,[[-10,3],[5,-9],[9,-6],[9,8],[-10,8]],ink);
    for(const [dy,color] of [[3,bread],[1,'#ff7c63'],[-1,'#87c841'],[-3,white]])
      poly(c,[[-8,3+dy],[6,-4+dy],[7,3+dy]],color);
    line(c,-7,0,5,-7,'#ffcb80',2);
  } else if(id==='noodles') {
    line(c,1,-5,8,-11,ink,2);line(c,0,-5,7,-11,'#ffdf8f');
    poly(c,[[-9,-6],[9,-6],[6,8],[-6,8]],ink);
    poly(c,[[-7,-4],[7,-4],[5,7],[-5,7]],'#e84829');
    bar(-9,-6,18,3,white);bar(-6,-5,12,1,'#ffb335');bar(-5,5,10,2,white);
    for(let i=-5;i<6;i++) bar(i,Math.round(Math.sin(i*1.3)),1,2,'#ffe780');
  } else if(id==='riceball') {
    poly(c,[[-10,5],[-3,-8],[3,-8],[10,5],[8,8],[-8,8]],ink);
    poly(c,[[-8,4],[-2,-7],[2,-7],[8,4],[7,6],[-7,6]],white);
    bar(-3,0,6,7,'#183837');bar(-2,1,1,5,'#577f63');bar(0,-4,2,2,'#fa7854');
  } else if(id==='hotdog') {
    c.rotate(-.48);bar(-10,-5,20,11,ink);bar(-9,-4,18,9,bread);bar(-10,-2,20,5,'#c13727');
    for(let i=-8;i<9;i++) bar(i,Math.round(Math.cos(i)),1,2,'#ffe769');
    bar(-7,3,14,1,'#ffcf88');
  } else if(id==='juice') {
    line(c,1,-6,5,-11,white,2);bar(-7,-7,14,16,ink);bar(-6,-6,12,14,accent);
    bar(-6,-6,12,3,white);bar(3,-3,3,11,'#ec852e');bar(-4,0,6,6,'#ff7b18');
    bar(-1,-2,4,2,'#66a844');bar(-3,1,2,2,white);
  } else if(id==='cola') {
    bar(-6,-8,12,17,ink);bar(-5,-7,10,15,'#c42139');bar(-4,-6,6,11,accent);
    for(const j of [-8,7]) bar(-5,j,10,2,'#d8e5ee');
    line(c,-5,3,4,-2,white,2);bar(-4,-5,1,6,'#ffac87');
  } else {
    bar(-3,-10,6,6,ink);bar(-6,-5,12,14,ink);bar(-3,-10,6,3,'#ffb53f');bar(-2,-7,4,4,white);
    bar(-5,-4,10,12,accent);bar(-5,-2,10,8,'#247cca');bar(-4,-4,2,11,'#a9faff');
    poly(c,[[0,-2],[4,-2],[1,1],[3,1],[-2,6],[0,2],[-2,2]],white);
  }
  c.restore();
}
export function drawSupplyCase(c,type,x,y) {
  const id=supplyCases[type].foodId,color=snackColors[id];
  rect(c,x-17,y-29,34,30,'#111326');rect(c,x-16,y-28,32,27,'#94512e');
  rect(c,x-15,y-24,30,21,'#ca803d');rect(c,x-16,y-28,32,4,color);
  for(const dx of [-14,12]) rect(c,x+dx,y-25,2,22,'#ffdb8f');
  rect(c,x-11,y-24,22,21,'#392c36');rect(c,x-10,y-23,20,19,'#493748');
  drawSnack(c,id,x,y-13);
}
// 從擊倒位置拋出，觸地後輕彈一次。動畫只讀物理步進，不改動物品座標。
export function drawGearDrop(c,id,x,y,t) {
  const item=raidItems[id]??gearItems[id],color=raidSets[item.set]?.color??'#ffda76';
  c.save();c.translate(Math.round(x),Math.round(y));
  glow(c,0,0,23,color+'84');
  c.translate(-12,-12);paintGear(c,item.slot,id);
  const rise=Math.round(t*9)%14;
  rect(c,23,5-rise,1,5,'#ffefb9');rect(c,21,7-rise,5,1,'#ffefb9');
  c.restore();
}
export function drawGroundGear(c,o,t,cam,width,row) {
  const item=raidItems[o.type]??gearItems[o.type],color=raidSets[item.set]?.color??'#ffda76';
  const u=o.toss?1-o.toss.left/tossDuration:1;
  const flight=Math.min(1,u/.75);
  const x=o.toss?o.toss.from+(o.x-o.toss.from)*flight:o.x;
  const lift=o.toss?(u<.75?24*(1-flight)+176*flight*(1-flight):8*Math.sin((u-.75)*4*Math.PI)):2*Math.sin(t*3+x);
  const y=o.y-16-lift;
  c.save();
  glow(c,o.x,o.y-1,23,color+'b8',.2);
  rect(c,o.x-10,o.y-2,20,2,color);
  if(!o.toss) {
    for(let i=0;i<4;i++) {
      const phase=(t*.68+i/4)%1;
      c.globalAlpha=Math.sin(phase*Math.PI);
      rect(c,x+Math.sin(5*i+1)*16,o.y-5-phase*42,1,3,color);
    }
    c.globalAlpha=1;
  }
  c.save();
  c.translate(x,y);c.rotate(Math.sin(flight*Math.PI)*.45);
  if(item.set) c.scale(1.25,1.25);
  drawGearDrop(c,o.type,0,0,t);
  c.restore();
  if(!o.toss) {
    const name=item.set?item.name:'0階 '+item.name;
    const half=Math.ceil(name.length*5.1)+6;
    const tx=Math.max(cam+half+3,Math.min(cam+width-half-3,x));
    const ty=o.y-61-row*20;
    rect(c,tx-half,ty-9,half*2,17,'#081223ef');
    rect(c,tx-half,ty+7,half*2,1,color);
    textAt(c,name,tx,ty,10,color);
  }
  c.restore();
}
