import { rect, line, poly, glow } from './paint.js';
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
export function drawGearDrop(c,id,x,y,t) {
  c.save();c.translate(Math.round(x),Math.round(y)-21);
  glow(c,0,1,26,'#ffca48ae');
  rect(c,-13,-13,26,26,'#76472b');rect(c,-12,-12,24,24,'#ffd46c');rect(c,-11,-11,22,22,'#19243b');
  c.translate(-12,-12);paintGear(c,gearItems[id].slot,id);
  const rise=Math.round(t*9)%14;
  rect(c,23,5-rise,1,5,'#ffefb9');rect(c,21,7-rise,5,1,'#ffefb9');
  c.restore();
}
