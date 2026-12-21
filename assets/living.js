import { rect, line, glow } from './paint.js';
import { drawHearth } from './hearth.js';
import { GOODS } from '../src/data.js';

// 沿用家具的腳底錨點，供遊戲與自由建造預覽共用。
export function drawHouseware(c,type,x,y,lit,t) {
  const d=GOODS[type];
  c.save();c.translate(Math.round(x-d.w/2),Math.round(y-d.h));
  const r=(...args)=>rect(c,...args);
  if(type==='stove') {
    c.scale(d.w/100,d.h/72);
    drawHearth(c,lit,t,false);
  } else if(type==='bed') {
    for(const a of [1,53]) {
      r(a,14,6,16,'#442e32');r(a,16,4,12,'#bc7646');
    }
    r(0,0,6,26,'#8c4b31');r(0,0,6,3,'#ffca6b');
    r(5,9,52,13,'#d0b9a6');r(6,6,17,6,'#fff0ce');
    r(4,19,55,5,'#7f4935');r(3,19,56,2,'#e1a059');
    r(20,7,33,16,'#8c3036');r(23,8,28,12,'#bd4644');
    r(19,7,7,14,'#ffc46b');r(29,11,21,2,'#f57558');
    r(34,15,5,6,'#932a35');r(57,11,3,14,'#b47a43');
  } else {
    r(2,4,32,39,'#163344');r(4,5,28,37,'#20758b');
    r(6,7,4,34,'#53bfbc');r(25,6,5,36,'#205264');
    for(const a of [3,31,39]) {r(1,a,34,4,'#35516a');r(1,a,34,2,'#91aec0');}
    r(4,0,28,4,'#11384d');r(5,1,26,2,'#7ce8f4');
    r(13,9,10,19,'#143241');r(15,11,6,15,'#13304c');
    r(15,14+Math.sin(t*3),6,11,'#51cafa');r(15,14+Math.sin(t*3),6,2,'#d0ffff');
    r(27,24,8,4,'#ffc571');r(32,27,3,4,'#dc8955');
  }
  c.restore();
}
export function searchIcon(c,x,y,t) {
  const top=y+Math.round(2*Math.sin(t*3+x));
  glow(c,x,top,12,'#ffbf4466');
  rect(c,x-6,top-6,12,12,'#132535');
  rect(c,x-4,top-4,8,8,'#ffd571');rect(c,x-2,top-2,4,4,'#1c4256');
  line(c,x+3,top+3,x+5,top+5,'#ffda84',3);
}
export function drawSearchSpot(c,o,y,done,t) {
  const h=o.type==='locker'?54:o.type==='bin'?30:37;
  c.save();c.translate(o.x-14,y-h);
  if(done) c.globalAlpha=.62;
  const r=(...args)=>rect(c,...args);
  r(-1,-1,30,h+1,'#071723');
  if(o.type==='bin') {
    r(2,4,24,24,'#33535e');r(1,1,26,5,'#6a9195');
    r(4,2,20,2,'#192c37');r(3,7,22,2,'#a6cf8b');
    for(const x of [5,11,17,23]) r(x,11,2,15,'#507a80');
  } else if(o.type==='till') {
    r(0,22,28,14,'#855434');r(0,22,28,3,'#e6b377');
    r(1,11,26,10,'#82a6b7');r(4,15,20,4,'#375361');
    r(3,0,17,11,'#507482');r(5,2,13,6,'#16283c');
    r(8,4,8,2,done?'#725b48':'#65ffb5');r(22,7,4,5,'#ff9073');
    for(let i=5;i<17;i+=3) r(i,12,2,2,'#f2f1db');
  } else {
    r(0,0,28,52,'#587388');r(3,3,22,46,'#173748');r(4,4,20,44,done?'#142634':'#446174');
    for(const a of [7,10,13]) r(8,a,12,2,'#182a3a');
    r(6,22,5,10,'#233945');r(7,23,3,5,'#eead53');r(0,0,28,2,'#98b0bb');
  }
  c.restore();
  if(!done) searchIcon(c,o.x,y-h-12,t);
}
