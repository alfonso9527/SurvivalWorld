import { drawSpiritFrame } from './spirit-atlas.js';
import { drawHound } from './hounds.js';
import { spiritBody } from './spirit-forms.js';
import { spiritAttackEffect } from './spirit-effects.js';
import { rect, glow, textAt } from './paint.js';
import { summonRoster } from '../src/summon-data.js';
import { spiritHealth, spiritTiming } from '../src/summons.js';

// 跟主人重疊時，遠程退到後方，近戰從目標另一側出手。站位受出手時的門牆限制。
function spiritStance(p,u,hit,ranged) {
  const base=p.x+u.dx;
  if(!hit || !u.attack || (!u.aim && !u.flash)) return base;
  const side=Math.sign(u.aim)||hit.dir;
  const gap=Math.abs(u.aim);
  let desired=base;
  if(ranged && gap<86) desired=p.x-side*51;
  else if(!ranged && gap<67) desired=hit.x+side*33;
  else if(Math.abs(u.dx)<47) desired=p.x+side*47;
  const enter=Math.max(0,Math.min(1,(spiritTiming.interval-u.attack)/.1));
  const blend=Math.min(1-(1-enter)**2,u.attack/.18);
  const position=base+Math.max(-82,Math.min(82,desired-base))*blend;
  return Math.max(hit.left??-Infinity,Math.min(hit.right??Infinity,position));
}

// 各階共用實際命中座標。讀檔時沒有暫存事件，沿用既有瞄準方向與剩餘時間。
function drawBeast(c,p,u,s,t,hit,demo) {
  const attacking=u.flash>0;
  const special=attacking && (hit?.special??(u.skill>=spiritTiming.cooldown-spiritTiming.skill));
  const phase=attacking?Math.max(0,1-u.flash/(special?spiritTiming.skill:spiritTiming.basic)):1;
  const shape=s.shape,flying=['crane','phoenix','dragon'].includes(shape);
  const targetX=hit?.x??p.x+u.aim,targetY=hit?.y??p.y-19;
  const pulse=attacking?Math.sin(Math.PI*phase)*(special ? 1 : .68):0;
  const gait=Math.abs(p.vx)>10?Math.sin(t*14):0;
  const ranged=flying||shape==='rabbit';
  const floor=p.y,base=demo?p.x+u.dx:spiritStance(p,u,hit,ranged);
  const aiming=attacking || (hit && u.attack && u.aim);
  const dir=aiming?(Math.sign(targetX-base)||hit?.dir||p.dir):p.dir;
  // 近戰向前探身，遠程略向後蓄力。每種動物以自己的落腳點回到原位。
  const push=ranged?-3:Math.min(11,Math.max(1,(targetX-base)*dir-25));
  const lift={tiger:12,horse:8,bull:6,ram:4,rabbit:10,python:0,dragon:7,crane:-8,phoenix:6}[shape];
  const x=Math.round(base+dir*pulse*push);
  const y=Math.round(floor-(flying?15+Math.sin(t*4)*3:0)-pulse*lift-Math.abs(gait)*2);
  const bar=y-({dragon:80,horse:69,rabbit:59,phoenix:74,crane:65,tiger:66,ram:71,python:63}[shape]??65);
  c.save();c.translate(x,y);c.scale(dir,1);
  glow(c,0,-15,30,p.pack.rally?'#ff84d5b0':s.color+'55');
  if(!drawSpiritFrame(c,shape,t,phase,!!gait,s.color)) spiritBody(c,s,t,pulse,gait);
  c.restore();
  if(attacking) spiritAttackEffect(c,s,targetX,targetY,x+dir*18,y-19,dir,phase,special);
  if(demo) return;
  rect(c,x-13,bar,26,4,'#0d132b');
  rect(c,x-12,bar+1,24*u.hp/spiritHealth(p.pack.tier),2,p.pack.focus?'#ffc277':'#6dffcd');
  if(special) {
    rect(c,x-14,bar-15,28,14,'#091426ea');
    textAt(c,s.skill,x,bar-8,10,s.color);
  }
}
export function drawSpirits(c,p,t,strikes,demo=false) {
  const a=p.pack;
  if(!a?.active) return;
  a.units.forEach((u,i)=>{
    if(!u.hp) return;
    const s=summonRoster[a.tier].members[i],hit=strikes?.get(u);
    if(s.shape==='hound') drawHound(c,p,u,i,s,t,hit,demo);
    else drawBeast(c,p,u,s,t,hit,demo);
  });
}
