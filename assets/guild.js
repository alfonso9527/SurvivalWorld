import { rect, glow, fade, poly, line, textAt, seed, surface } from './paint.js';
import { townPerson } from './haven.js';
import { guildDesk, guildEntrance, guildExit, guildHalls, guildStairs, guildRise, guildSteps, guildAltitude, guildTitle } from '../src/guild-data.js';
import { BASE } from '../src/data.js';

const towerInk='#0b1226',towerGold='#f7c580',towerOffset=guildRise*3+112;
function towerStar(c,x,y,r,color) {
  poly(c,[[x,y-r],[x+r*.28,y-r*.28],[x+r,y],[x+r*.28,y+r*.28],[x,y+r],[x-r*.28,y+r*.28],[x-r,y],[x-r*.28,y-r*.28]],color);
}
function towerPlaque(c,x,y,w,label,color,size=13) {
  rect(c,x-w/2-3,y-15,w+6,31,towerInk);
  rect(c,x-w/2,y-13,w,27,color);rect(c,x-w/2+1,y-12,w-2,25,'#1a2038');
  for(const d of [-1,1]) towerStar(c,x+d*(w/2-6),y,4,color);
  textAt(c,label,x,y+1,size,color);
}
function towerColumn(c,x,color) {
  rect(c,x-13,-209,26,209,towerInk);
  rect(c,x-9,-208,18,206,'#393852');rect(c,x-7,-200,4,190,'#59516c');
  for(const a of [-8,6]) rect(c,x+a,-190,2,175,'#9c765b');
  for(const y of [-201,-191,-26,-15]) {
    rect(c,x-17,y,34,9,'#372e40');rect(c,x-16,y,32,2,towerGold);
    rect(c,x-12,y+3,24,4,'#805a50');
  }
  rect(c,x-5,-130,10,26,towerInk);rect(c,x-3,-128,6,18,color);
  towerStar(c,x,-106,4,color);glow(c,x,-119,34,color+'55');
}
function towerGlass(c,x,color,r) {
  // 星窗與遠方的夜城。
  for(let j=0;j<6;j++) {
    const w=16+j*8,y=-178+j*7;
    rect(c,x-w,y,w*2,154-j*7,'#896756');
    rect(c,x-w+2,y+2,w*2-4,151-j*7,towerInk);
  }
  fade(c,x-50,-141,100,112,'#16213f',color+'69');
  for(let i=0;i<32;i++) rect(c,x-48+r()*94,-138+r()*66,1,2,'#fff8cc');
  for(let j=-5;j<5;j++) {
    const h=14+r()*42;
    rect(c,x+j*10,-29-h,10,h,'#1a2540');
    for(let i=0;i<6;i++) rect(c,x+j*10+2,-28-r()*h,3,2,color+'75');
  }
  for(const j of [-1,0,1]) rect(c,x+24*j-2,-148,4,119,towerInk);
  rect(c,x-52,-105,104,4,towerInk);rect(c,x-56,-31,112,7,'#674955');
  rect(c,x-55,-31,110,2,towerGold);towerStar(c,x,-153,10,color);
}
function guildStacks(c,x,r) {
  rect(c,x-47,-116,94,116,towerInk);
  for(let row=0;row<4;row++) {
    const y=-8-row*26;
    for(let j=0;j<12;j++) {
      const u=x-41+j*7,h=11+r()*11;
      rect(c,u,y-h,6,h,['#934851','#387c7d','#a27856','#615388'][Math.floor(r()*4)]);
      rect(c,u,y-h+3,5,1,towerGold);
    }
    rect(c,x-45,y,90,4,'#915c47');rect(c,x-45,y,90,1,towerGold);
  }
}
function towerHall(c,hall,level,r) {
  const {color,left,right}=hall,mid=guildDesk;
  fade(c,158,-guildRise,1104,guildRise,'#161a37','#332944');
  for(let x=160;x<1260;x+=16) rect(c,x,-200,2,200,'#12162958');
  for(let x=230;x<1250;x+=160) towerGlass(c,x,color,r);
  for(let x=150;x<1320;x+=160) towerColumn(c,x,color);
  rect(c,140,-216,1150,24,towerInk);
  rect(c,140,-206,1150,3,'#56536c');rect(c,140,-197,1150,1,'#bd8e60');
  for(const d of [-1,1]) {
    const x=mid+d*107;
    poly(c,[[x-22,-191],[x+22,-191],[x+22,-83],[x,-62],[x-22,-83]],'#0d152b');
    poly(c,[[x-19,-191],[x+19,-191],[x+19,-85],[x,-67],[x-19,-85]],color+'55');
    for(const a of [-17,16]) rect(c,x+a,-190,1,103,color);
    towerStar(c,x,-118,15,color);
    rect(c,x-25,-190,50,5,towerGold);
  }
  towerPlaque(c,mid,-163,169,guildTitle(level),color,16);
  // 樓板在梯井處中斷，橫向邊界以欄柱和燈光標示。
  const start=left-44,end=right+44;
  rect(c,start,0,end-start,17,towerInk);
  rect(c,start,0,end-start,4,towerGold);
  for(let x=start+3;x<end-10;x+=28) rect(c,x,5,24,6,'#64516a');
  rect(c,mid-141,-3,282,8,'#993957');rect(c,mid-141,2,282,2,color);
  if(level===1) {
    guildStacks(c,851,r);
    rect(c,guildExit-42,-98,84,98,'#925b4a');
    rect(c,guildExit-39,-95,78,95,towerInk);
    fade(c,guildExit-32,-91,64,91,'#2a4873','#efb879');
    for(let x=-28;x<31;x+=12) rect(c,guildExit+x,-90,2,90,'#2b234b');
    towerPlaque(c,guildExit,-116,102,'← 商街出口',color);
    for(const x of [mid-65,mid+61]) {
      rect(c,x,-75,4,48,'#bc8451');rect(c,x-4,-82,12,21,'#fff0ab');glow(c,x,-72,37,'#ffbc4988');
    }
  } else {
    towerPlaque(c,mid+148,-64,99,level===2?'轉階試煉':'副本星門',color);
    if(level===2) {
      for(const d of [-1,1]) {
        const x=mid+d*52;
        line(c,x,-21,x-22*d,-100,'#477d90',9);
        line(c,x,-21,x-22*d,-100,'#b9f4ec',4);
        line(c,x-18,-45,x+12,-51,towerGold,5);
      }
      for(let i=0;i<3;i++) rect(c,mid-60+9*i,-9-i*9,120-i*18,8,'#477984');
      rect(c,mid-42,-30,84,4,color);
    } else {
      for(let j=0;j<3;j++) {
        c.beginPath();c.arc(mid,-70,63-j*6,0,Math.PI*2);
        c.fillStyle=['#785f87','#231933','#563284'][j];c.fill();
      }
      for(let j=0;j<16;j++) {
        const a=j*Math.PI/8;
        towerStar(c,mid+57*Math.cos(a),-70+57*Math.sin(a),4,color);
      }
      rect(c,mid-61,-19,122,19,'#514077');rect(c,mid-61,-19,122,3,color);
    }
  }
}
function towerStair(c,r) {
  const dx=(r.top-r.foot)/guildSteps,dy=guildRise/guildSteps;
  const side=Math.sign(dx),color=towerGold;
  for(let j=0;j<guildSteps;j++) {
    const x=r.foot+j*dx,y=-j*dy,u=Math.min(x,x+dx);
    rect(c,u,y,Math.abs(dx)+1,23,towerInk);
    rect(c,u,y,Math.abs(dx)+1,8,'#834452');rect(c,u,y,Math.abs(dx)+1,3,color);
    if(j%3===0) {
      rect(c,x-2,y-39,5,39,'#b98254');
      rect(c,x-3,y-44,7,7,'#fff8bd');glow(c,x,y-40,15,'#ffac5258');
    }
  }
  line(c,r.foot,-39,r.top,-guildRise-39,'#39283b',6);
  line(c,r.foot,-40,r.top,-guildRise-40,color,3);
  towerPlaque(c,r.foot-side*6,-111,108,r.lower===3?'星港 4F ↗':side>0?'2F 樓梯 ↗':'↖ 樓梯 3F',color);
  towerPlaque(c,r.top,-111-guildRise,106,'下樓至 '+r.lower+'F',color);
}
export function guildBackdrop() {
  const c=surface(1420,towerOffset+380),r=seed(724);
  c.translate(0,towerOffset+BASE);
  for(const [i,h] of guildHalls.entries()) {
    if(i===3) {
      fade(c,135,-4*guildRise,1180,guildRise,'#0c1028','#396688');
      towerPlaque(c,1112,-3*guildRise-159,172,guildTitle(4),h.color,15);
      continue;
    }
    c.save();c.translate(0,-i*guildRise);towerHall(c,h,i+1,r);c.restore();
  }
  for(const stair of guildStairs) {
    c.save();c.translate(0,-(stair.lower-1)*guildRise);towerStair(c,stair);c.restore();
  }
  return c.canvas;
}
export function drawGuild(c,scene,p,t) {
  const offset=Math.round(guildAltitude(p.guild,p.x)),x=guildDesk;
  c.drawImage(scene,0,offset-towerOffset);
  c.save();c.translate(x,BASE+offset);
  if(offset<200) {
    townPerson(c,26,-20,t,guildEntrance,5,0,p.x<x+26?-1:1);
    rect(c,-80,-36,160,36,'#673842');rect(c,-84,-37,168,5,towerGold);
    towerPlaque(c,0,-18,147,'接待員 · 星野',towerGold);
  }
  c.translate(0,-guildRise);
  if(offset<guildRise+270) {
    const y=-81+4*Math.sin(t*2);
    glow(c,0,y,81,'#62ffc47a');
    poly(c,[[0,y-42],[23,y],[0,y+39],[-23,y]],'#60edbd');
    poly(c,[[0,y-42],[0,y+39],[-23,y]],'#cefff5');
    poly(c,[[0,y+39],[23,y],[0,y+9],[-23,y]],'#19918f');
  }
  c.translate(0,-guildRise);
  if(offset>guildRise-64) {
    glow(c,0,-70,86,'#bc64ff9a');
    for(let j=0;j<24;j++) {
      const a=t*.7+j*2.4,r=10+j*1.55;
      towerStar(c,Math.cos(a)*r,-70+Math.sin(a)*r,2+j%3,'#f2ccff');
    }
    towerStar(c,0,-70,20,'#fff9de');
  }
  c.restore();
}
