import { BASE } from '../src/data.js';
import { rect, line, glow } from './paint.js';

export function drawRadar(c,m) {
  rect(c,0,0,240,62,'#0c1a2c');
  for(let i=0;i<240;i+=12) rect(c,i,0,1,50,'#183047');
  for(let i=0;i<50;i+=12) rect(c,0,i,240,1,'#183047');
  rect(c,4,46,232,3,'#47647c');rect(c,4,46,232,1,'#98bfcd');
  for(const o of m.ledges) rect(c,o.x,o.y,o.w,2,'#729bb6');
  for(const {type,x,y} of m.marks) {
    if(type==='lift'||type==='gate') {
      const color=type==='lift'?'#65f8b5':'#7ebdda';
      rect(c,x-4,y-13,9,14,color);rect(c,x-3,y-11,7,12,'#132d3c');rect(c,x,y-11,1,12,color);
    } else if(type==='event') {
      rect(c,x-4,19,9,3,'#ffcb78');rect(c,x-1,16,3,9,'#ffcb78');rect(c,x,20,1,1,'#fff');
    } else if(type==='boss') {
      rect(c,x-5,y-9,11,6,'#c781ff');
      for(const n of [-5,-1,3]) rect(c,x+n,y-12,3,4,'#f4b7ff');
    } else if(type==='player') {
      glow(c,x,y-6,12,'#ffc43388');
      rect(c,x-4,y-10,9,10,'#181a24');rect(c,x-3,y-9,7,8,'#ffce48');rect(c,x-2,y-8,5,3,'#fff9c6');
    } else {
      rect(c,x-2,y-6,5,5,'#371931');rect(c,x-1,y-5,3,3,'#ff737a');
    }
  }
  if(m.target!=null) {
    const x=Math.min(233,Math.max(7,m.target));
    c.save();c.translate(x,8);c.rotate(Math.sign(x-m.target)*Math.PI/2);
    for(let i=0;i<5;i++) rect(c,i-5,i-2,11-2*i,2,'#ffa94c');
    c.restore();
  }
  rect(c,6,55,228,3,'#863e50');rect(c,6,55,m.limit-6,3,'#49948e');
  rect(c,m.from,55,Math.max(1,Math.min(m.to,m.limit)-m.from),3,'#92eed7');
  rect(c,m.position-1,53,3,7,'#ffe188');
}

// 引導機只負責指路，不進入碰撞、戰鬥與存檔。
export function guideDrone(c,px,tx,top,cam,w,t,trail,heading) {
  const x=Math.max(cam+18,Math.min(cam+w-18,tx)),y=top+Math.round(2*Math.sin(t*4));
  if(trail && Math.abs(tx-px)>42) {
    const dir=Math.sign(tx-px);
    for(let i=22+(t*38)%18;i<Math.min(w,Math.abs(tx-px)-8);i+=18) {
      const a=px+i*dir;
      line(c,a,BASE-12,a+3*dir,BASE-9,'#ffde78',2);line(c,a+3*dir,BASE-9,a,BASE-6,'#ffde78',2);
    }
  }
  c.save();c.translate(x,y);
  glow(c,0,0,26,'#ffc35060');
  for(const side of [-1,1]) {
    rect(c,side*13-2,-3,5,8,'#242635');rect(c,side*13-1,-2,3,5,'#ffca55');
    rect(c,side*13-1,5,3,2+Math.round(Math.sin(t*12)),'#8df8fc');
  }
  rect(c,-1,-12,2,5,'#d7e2ee');rect(c,-2,-14,4,4,'#ffca55');
  rect(c,-11,-8,22,17,'#242635');rect(c,-10,-7,20,14,'#e69537');
  rect(c,-9,-7,18,4,'#ffe391');rect(c,-9,-4,18,10,'#123246');
  for(const i of [-5,2]) rect(c,i,-2,3,t%3<.14?1:5,'#91ffef');
  if(heading===null) {c.restore();return;}
  c.translate(0,15);c.rotate((heading??Math.sign(x-tx))*Math.PI/2);
  for(let i=0;i<6;i++) rect(c,i-6,i,13-2*i,2,'#ffd266');
  c.restore();
}
