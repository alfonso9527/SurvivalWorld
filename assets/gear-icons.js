import { raidItems, raidSets } from '../src/raid-gear.js';
import { rect, line, poly } from './paint.js';
import { handWeapon } from './accessories.js';

// 小圖示沿用實戰武器，配件以同一套深色描邊和亮邊區分材質。
export function gearIcon(canvas,slot,id) {
  const c=canvas.getContext('2d');
  c.imageSmoothingEnabled=false;
  paintGear(c,slot,id);
}
export function paintGear(c,slot,id) {
  const style=raidSets[raidItems[id]?.set];
  const color=style?.color||({blade:'#91e0ff',hammer:'#bfa18d',coat:'#83b9df',vest:'#62ce9b',boots:'#51eed4',
    greaves:'#db9562',grip:'#ffc561',magnet:'#f26677',focus:'#d190ff',lens:'#39dab8',sunring:'#ffa735',ruby:'#ff5676'})[id]||'#8197ac';
  const shadow='#29334d',gold='#ffd68a',glint='#fff9dc';
  c.save();
  if(!id) c.globalAlpha=.55;
  if(slot==='weapon') {
    c.translate(4,21);c.rotate(-.78);c.scale(.65,.65);handWeapon(c,style?'blade':id||'blade');
  } else if(slot==='body') {
    poly(c,[[2,8],[7,4],[10,4],[12,8],[15,4],[18,4],[22,8],[20,13],[18,12],[18,20],[6,20],[6,12],[4,13]],color);
    rect(c,11,8,2,12,shadow);rect(c,5,15,14,3,shadow);rect(c,10,15,5,3,gold);
    line(c,4,8,8,5,glint,2);line(c,15,6,18,8,glint);
  } else if(slot==='feet') {
    for(const [x,y] of [[4,4],[10,6]]) {
      rect(c,x-1,y-1,9,13,shadow);rect(c,x,y,7,11,color);rect(c,x,y+9,11,5,color);
      rect(c,x,y+13,11,2,gold);rect(c,x,y,7,2,glint);rect(c,x+4,y+5,4,2,shadow);
    }
  } else if(slot==='hands') {
    for(let j=0;j<4;j++) rect(c,5+3*j,5-j%2*2,2,8,color);
    rect(c,5,10,12,8,color);line(c,15,13,19,9,color,3);
    rect(c,6,18,10,3,gold);rect(c,7,12,6,2,glint);
  } else if(slot==='charm') {
    line(c,3,3,11,12,gold,2);line(c,20,3,11,12,gold,2);
    poly(c,[[12,8],[19,13],[12,22],[5,13]],color);
    line(c,9,13,12,10,glint,2);line(c,15,14,12,19,shadow);
  } else {
    rect(c,5,9,14,11,gold);rect(c,8,11,8,7,'#152438');
    poly(c,[[12,2],[18,6],[12,13],[6,6]],color);rect(c,10,5,3,2,glint);
  }
  c.restore();
  if(style) {
    rect(c,16,16,8,8,'#0b1b30');rect(c,17,17,6,6,color);rect(c,18,18,2,2,glint);
  }
}
