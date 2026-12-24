import { BASE } from '../src/data.js';
import { keysAt } from '../src/raid-rules.js';
import { raidRooms } from '../src/raid-rooms.js';
import { raidBrush } from './raid-brush.js';
import { paintBeast } from './raid-creatures.js';
import { textAt } from './paint.js';

function paintKeeper(c,d,t,wind,hit) {
  const {box,shape,stroke,light,at,pair,bend,disk,jewel,gradient,star}=raidBrush(c);
  const ink='#0c0c20',silk='#312240',gold='#ffbf5d',bone='#fff0d0',red='#b52548',ivory='#f9ddbb',violet='#c97fff';
  const sway=Math.sin(t*2.5),bob=3*sway+wind*6;
  function hand(x,y,angle,color=bone) {
    at(x,y,angle,()=>{
      disk(0,0,9,8,color,ink,2);
      for(let i=0;i<4;i++) {
        box(-7+i*4,0,5,13-i%2,ink);
        box(-6+i*4,1,3,10-i%2,color);
      }
      disk(-8,1,3,5,color,ink);
    });
  }
  function mask(i) {
    const color=i%3===1?'#ffa498':i%3?'#f7e6bc':'#eee9ef';
    shape([-14,-9,-11,-17,1,-20,12,-16,15,-3,11,9,0,17,-11,10],color,ink,2);
    pair(()=>{
      shape([6,-13,14,-27,13,-7],gold,ink,1.6);
      shape([3,-5,13,-10+i%4*3,10,0,4,1],ink);
      stroke([6,0,10,4,11,6],red,2);
    });
    jewel(0,-11,2,4,red,gold);
    if(i%3===0) disk(0,7,4,6,ink);
    else bend(-7,6,0,i%2?19:-1,0,i%2?19:-1,7,6,red,2);
  }
  function courtesan() {
    const rose='#ff6483';
    at(0,bob,0,()=>{
      for(let j=-4;j<=4;j++) {
        const a=j*.445;
        at(Math.sin(a)*77,8-Math.cos(a)*78+4*Math.sin(t+j),a*.35,()=>mask(j+4),.93,.93);
      }
      pair(n=>{
        bend(6,-27,12,32,104,17,76,75+sway*n*8,'#1b0e21',21);
        bend(17,-18,31,43,104,13,76,75+sway*n*8,red,6);
        shape([0,-14,32,18,41,52,67,80,11,64,0,90],ink,'#5c183b',3);
        shape([0,2,22,12,12,23,34,64,0,74],red,ink,2);
        stroke([16,18,15,27,26,48,42,66],gold,2);
        at(14,-1,-.18+wind*-.64+hit*.38,()=>{
          shape([0,-4,36,9,61,0,49,38,26,62,15,23],red,ink,3);
          shape([6,4,26,8,37,26,28,52,20,16],silk,ink,1.5);
          stroke([23,54,45,28,53,12],gold,2);star(33,20,6,rose);
          if(n===1) {
            shape([55,8,47,-20,65,-25,87,-12,91,2,87,17],rose,ink,3);
            for(let i=-2;i<=2;i++) stroke([55,8,85-3*i*i,-4+i*10],gold,1.6);
          }
        });
      });
      disk(0,-26,31,31,ink);
      for(const x of [-23,0,23]) disk(x,x?-42:-51,14,11,ink,'#58304a',2);
      disk(0,-20,17,21,'#ffe1de',ink,2);
      pair(()=>{
        shape([0,-48,21,-30,28,6,14,-9,14,-23,1,-32],ink);
        shape([3,-16,14,-20,9,-13,4,-13],'#8a1939');
        box(20,-43,20,2,gold);jewel(33,-33,3,8,'#eb3c59',gold);
        disk(22,-30,7,7,rose,red,2);star(22,-30,4,bone);
      });
      box(-2,-7,5,2,red);
      shape([-13,1,0,10,16,-1,11,15,-10,16],ivory,ink,1.5);
      box(-16,13,32,11,ink);box(-15,15,30,7,gold);jewel(0,20,6,9,red,rose);
    });
  }
  function conductor() {
    at(0,bob,0,()=>{
      light(0,-50,72,'#b644ff9c');
      for(let j=-4;j<=4;j++) {
        const x=j*5,k=22*Math.sin(t*4+j);
        bend(x,-19,x*2,-49,x+k,-52,x+k*.5,-85+3*Math.abs(j)+k*.6,j%2?'#9c41d8db':'#dc8bffc9',7);
      }
      shape([-15,-22,-7,-52,-3,-28,10,-73,19,-24],'#fbe8ff');
      pair(n=>{
        shape([0,-15,35,-24,57,2,29,14,36,49,69,77,7,60,0,40],silk,ink,5);
        shape([6,0,36,0,19,28,32,63,13,56],ink);
        shape([0,-4,36,-30,18,8,28,6,4,35],'#231531',gold,2);
        for(let i=0;i<4;i++) disk(9,15+i*11,2,2,gold);
        shape([4,43,17,42,14,73,32,84,2,83],ink,'#7b588f',2);
        disk(34,-11,17,11,gold,ink,3);box(25,-11,21,6,'#875133');
        const a=n===1?-.7-wind*.85+hit*1.14+sway*.34:.46*sway;
        at(35,-7,a,()=>{
          stroke([0,0,27,16,49,-6],ink,16);
          stroke([0,0,27,16,49,-6],violet,6);
          for(const p of [0,6]) stroke([27,13+p,49,-9+p],bone,3);
          if(n===1) {stroke([49,11,44,-64],gold,3);star(44,-64,7,bone);}
          hand(51,-7,-1.2);
        });
      });
      shape([-12,-14,0,-5,12,-14,0,28],bone);
      shape([-15,-17,0,-11,15,-17,15,-4,0,-9,-15,-4],red,ink,1);
      jewel(0,-10,6,5,'#7b4b98',violet);
      for(let j=0;j<5;j++) {
        const a=t*1.1+j*1.25;
        at(100*Math.cos(a),Math.sin(a)*59-13,.23,()=>{
          disk(0,0,5,3,violet);box(3,-17,2,17,bone);box(4,-17,7,4,violet);
        });
      }
    });
  }
  function scribe() {
    at(0,bob-6,0,()=>{
      pair(n=>{
        for(let j=0;j<3;j++) at(10,8,-.6+.51*j+sway*.11*n,()=>{
          shape([0,7,17,-24,51,-28,92,-47,81,-4,63,11,14,23],ivory,ink,4);
          shape([5,10,36,-6,70,-12,84,-29,72,0,52,10,15,22],'#bc998d');
          for(let i=0;i<4;i++) stroke([25,-15+6*i,50,-18+6*i,74,-28+6*i],'#63466a',2);
          jewel(58,-1,4,6,ink,gold);
          shape([10,6,38,2,26,10,58,8,4,19],ink);
        });
      });
      disk(0,-16,35,55,ink,'#4a3976',3);
      for(let i=-4;i<=4;i++) {
        const x=i*7;
        bend(x,-7,x*2,23,x-16,44,x+12*Math.sin(t*2+i),79+12*Math.sin(i+t),ink,14);
        disk(x+7,82+Math.sin(i+t)*10,3,5,ink);
      }
      pair(()=>{
        shape([3,-29,12,-53,32,-80,27,-52,20,-21],ink,'#73539b',2);
        stroke([8,7,15,26,41,17,52,-3],ink,12);
        hand(54,-9,2.4,'#312349');
        shape([0,33,20,20,47,21,33,49,3,52],ivory,'#3b1739',3);
        for(let i=0;i<3;i++) stroke([8,35+i*5,22,29+i*5,36,30+i*5],'#885274',2);
      });
      shape([-30,-25,-11,-42,11,-42,30,-25,12,-10,-13,-10],'#ffda74','#9c633b',3);
      disk(0,-26,10,15,'#fc8419');disk(0,-26,3+wind*4,12,ink);star(-6,-32,4,bone);
      light(0,-26,39,'#ffd33c81',.8);
    });
  }
  function attendant() {
    const teal='#66ffd3',phase=d.phase,scale=phase===3?1.43:1;
    if(phase===3) {
      light(0,-13,224,'#40ffce55');
      pair(()=>{
        const x=147-105*hit;
        for(let j=0;j<4;j++) bend(76,-140,186,-89,x+43,20,x,-9+j*14,ink,13);
        at(x,-15+wind*12,1.7,()=>hand(0,0,0),2.55,2.55);
      });
    }
    for(let i=-11;i<=11;i++) {
      const end=i*14;
      bend(i*2,29,end*1.2,15+17*Math.cos(t+i),end*1.1,-111,end+19*Math.sin(i),-204,ink,6);
      bend(i*2,29,end*1.2,15+17*Math.cos(t+i),end*1.1,-111,end+19*Math.sin(i),'#547988',1.3);
    }
    at(0,bob-(phase===3?4:0),0,()=>{
      pair(n=>{
        if(phase<3) shape([3,29,23,23,19,70,30,82,4,82],ink,'#335065',3);
        shape([0,-13,35,-13,30,38,42,68,18,46,12,53,0,41],'#152333',ink,4);
        stroke([9,-12,14,18,6,34,14,40,13,49],gold,2);
        for(let j=0;j<4;j++) disk(5,2+j*10,2,2,gold);
        at(29,-6,n===1?-wind*1.3+.28+sway*.1:.15,()=>{
          shape([0,-7,17,-3,28,29,13,34,-3,7],'#203950',ink,3);
          box(13,23,15,4,gold);hand(23,38,-.2);
        });
        box(19,-14,19,4,gold);
      });
      shape([-12,-13,0,-9,11,-13,0,16],bone);jewel(0,-6,5,11,red,'#f54453');
      box(-25,-54,50,39,ink);box(-22,-51,44,32,'#344a58');box(-19,-48,38,26,'#041827');
      for(let i=-46;i<-22;i+=3) box(-18,i,36,1,'#32686e6b');
      textAt(c,String(Math.floor(t*5)%100).padStart(2,'0'),0,-34,19,teal);
      light(0,-35,29,'#43ffd556');
      shape([-28,-46,-34,-63,-5,-74,34,-66,25,-46],'#19334c',ink,3);
      box(-28,-54,57,5,gold);box(-31,-48,61,4,ink);
      jewel(0,-58,6,9,'#91703a',gold);
      box(13,6,13,9,ink);box(15,8,9,5,teal);
    },scale,scale);
  }
  ({3:courtesan,7:conductor,8:scribe,9:attendant})[d.tier]();
}

export function drawRoomBoss(c,m,d,t) {
  const r=d.room,info=raidRooms[d.tier],{disk,light,at}=raidBrush(c);
  const wind=d.wind?1-d.wind/d.duration:0,hit=d.flash/.34;
  const actors=r.mirrors?keysAt:[m.x];
  c.save();c.lineJoin='round';c.lineCap='round';
  for(const x of actors) {
    if(x===m.x) disk(x,BASE-1,r.mirrors?39:61,8,'#020719ee');
    at(x,BASE-94,0,()=>{
      light(0,0,120,d.open?'#62ffd489':info.color+'45');
      if(r.hidden) c.globalAlpha=.09;
      if(m.hurt>.07 && (d.ticks%6)<2) c.globalAlpha*=.82;
      if([1,2,4,5,6].includes(d.tier)) paintBeast(c,d,t,wind,hit);
      else paintKeeper(c,d,t,wind,hit);
    },(m.dir>0 && [1,5].includes(d.tier)?-1:1)*(r.mirrors ? .55 : 1),r.mirrors ? .66 : 1);
  }
  c.restore();
}
