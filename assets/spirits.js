import { saddleUnit } from '../src/cavalry.js';
import { spiritList } from '../src/contract-data.js';
import { drawSpiritFrame } from './spirit-atlas.js';
import { drawHound } from './hounds.js';
import { spiritBody } from './spirit-forms.js';
import { spiritAttackEffect } from './spirit-effects.js';
import { rect, glow, textAt } from './paint.js';
import { summonRoster } from '../src/summon-data.js';
import { spiritHealth, maxSpirit } from '../src/contract.js';
import { spiritTiming } from '../src/summons.js';

// 光暈會在色碼後加兩位透明度，白焰也要用完整六位色碼。
const phoenixAuras=['','#ffc449','#99dfff','#cc7bff','#ffffff','#ff8ad6'];

// 跟主人重疊時，遠程退到後方，近戰從目標另一側出手。站位受出手時的門牆限制。
function spiritStance(p,u,hit,ranged,offset) {
  const base=p.x+u.dx+offset;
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
function drawBeast(c,p,u,s,t,hit,demo,crowded,track,alpha) {
  const attacking=u.flash>0;
  const special=attacking && (hit?.special??(u.cast!==undefined?!!u.cast:u.skill>=spiritTiming.cooldown-spiritTiming.skill));
  const phase=attacking?Math.max(0,1-u.flash/(special?spiritTiming.skill:spiritTiming.basic)):1;
  const shape=s.shape,flying=['crane','phoenix','dragon'].includes(shape);
  const targetX=hit?.x??p.x+u.aim,targetY=hit?.y??p.y-19;
  const pulse=attacking?Math.sin(Math.PI*phase)*(special ? 1 : .68):0;
  const cycle=track?.dir?track.cycle:null;
  const gait=cycle===null?0:Math.sin(cycle*Math.PI*2);
  const ranged=flying||shape==='rabbit';
  const floor=p.y,base=demo?p.x+u.dx:spiritStance(p,u,hit,ranged,track?.offset??0);
  const aiming=attacking || (hit && u.attack && u.aim);
  const dir=aiming?(Math.sign(targetX-base)||hit?.dir||p.dir):track?.dir||p.dir;
  // 近戰向前探身，遠程略向後蓄力。每種動物以自己的落腳點回到原位。
  const push=ranged?-3:Math.min(11,Math.max(1,(targetX-base)*dir-25));
  const lift={tiger:12,horse:8,bull:6,ram:4,rabbit:10,python:0,dragon:7,crane:-8,phoenix:6}[shape];
  const x=Math.round(base+dir*pulse*push);
  const y=Math.round(floor-(flying?15+Math.sin(t*4)*3:0)-pulse*lift);
  const height={dragon:90,horse:69,rabbit:59,phoenix:81,crane:76,tiger:66,ram:71,python:63}[shape]??65;
  c.save();c.translate(x,y);c.scale(dir,1);
  const scale=u.id===10&&u.form?1.85:u.id===8?1+Math.min(.4,p.pack.devour*.025)+(u.form?.45:0):u.id===5&&u.form?1.35:1;
  if(crowded) c.scale(.73,.73);
  if(scale!==1) c.scale(scale,scale);
  glow(c,0,-15,30,p.pack.rally?'#ff84d5b0':s.color+'55');
  if(!drawSpiritFrame(c,shape,t,phase,cycle,s.color)) spiritBody(c,s,t,pulse,gait);
  c.restore();
  if(attacking && alpha){
    c.save();c.globalAlpha*=alpha;
    spiritAttackEffect(c,s,targetX,targetY,x+dir*18,y-19,dir,phase,special);
    c.restore();
  }
  if(demo || crowded) return;
  const bar=y-Math.ceil(height*scale);
  if(u.awake) textAt(c,spiritList[u.id].awake,x,bar-25,10,'#ffe076');
  rect(c,x-13,bar,26,4,'#0d132b');
  rect(c,x-12,bar+1,24*u.hp/maxSpirit(p,u),2,p.pack.focus?'#ffc277':'#6dffcd');
  if(special) {
    const width=s.skill.length*10+8;
    rect(c,x-width/2,bar-15,width,14,'#091426ea');
    textAt(c,s.skill,x,bar-8,10,s.color);
  }
}
export function drawSpirits(c,p,t,strikes,demo=false,motion,bossX=null,alpha=1) {
  const a=p.pack;
  if(!a?.active&&!a?.avatar) return;
  const group=a.avatar?[...a.units,a.avatar]:a.units;
  const members=group.filter(v=>v.out),crowded=members.length>3;
  const recent=members.filter(v=>v.flash&&v.cast).sort((v,w)=>w.flash-v.flash||w.id-v.id)[0];
  group.forEach((u,i)=>{
    if(!u.hp || (!demo && (!u.out || saddleUnit(p,u)))) return;
    const id=demo?(a.tier?a.tier+1:i):u.id;
    const d=spiritList[id],original=summonRoster[d.tier].members[id===1?1:0];
    const s=!demo&&u.cast?{...original,skill:d.skills[u.cast-1]}:original;
    const hit=strikes?.get(u),track=motion?.sample(u);
    const lift=crowded?[0,0,68,6,0,34,42,20,12,60,94][id]:0;
    const pose=lift?{...p,y:p.y-lift}:p;
    c.save();
    if(!demo) {
      if(u===a.avatar) c.globalAlpha=.62;
      else if(crowded && !u.flash) c.globalAlpha=.78;
      // 大隊伍靠近副本首領時稍微淡出，保留看清起手動作的空間。
      if(crowded && bossX!=null && Math.abs(p.x+u.dx+(track?.offset??0)-bossX)<76) c.globalAlpha*=.53;
      if(u.awake || u.fed || u.lives || u.shield) {
        const tone=u.awake?'#ffe076':u.lives?phoenixAuras[u.lives]:'#67ffe8';
        const center=p.x+u.dx+(track?.offset??0);
        c.save();c.globalAlpha*=alpha;glow(c,center,pose.y-20,42,tone+'80');c.restore();
        c.shadowColor=tone;c.shadowBlur=8;
        if(u.awake && !crowded && id<2) textAt(c,d.awake,center,pose.y-100,10,tone);
      }
    }
    if(s.shape==='hound') drawHound(c,pose,u,id,s,t,hit,demo,crowded,track,alpha);
    else drawBeast(c,pose,u,s,t,hit,demo,crowded,track,alpha);
    c.restore();
  });
  // 大隊伍將血條併成一列，每次只顯示最近的招名。
  if(crowded) {
    const row=p.x-members.length*6;
    members.forEach((v,i)=>{
      rect(c,row+i*12,p.y+5,11,4,'#111a30');
      rect(c,row+i*12+1,p.y+6,9*v.hp/maxSpirit(p,v),2,v.awake?'#ffda69':v.hp<maxSpirit(p,v)*.3?'#ff8484':'#72e2d9');
    });
    if(recent) {
      const d=spiritList[recent.id],name=(recent.awake?d.awake:d.name)+' · '+d.skills[recent.cast-1];
      const w=name.length*10+10;
      const dragon=members.find(u=>u.id===10);
      const labelY=Math.max(13,p.y-(dragon?.form?216:dragon?197:157));
      rect(c,p.x-w/2,labelY-8,w,15,'#121633dd');
      textAt(c,name,p.x,labelY,10,recent.awake?'#ffda69':'#c9fffd');
    }
  }
}
