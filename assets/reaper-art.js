import { courtSeat } from '../src/sovereign.js';
import { adamId } from '../src/adam-data.js';
import { paintAdam, adamWarning } from './adam.js';
import { adamNameHeight } from './adam-sprites.js';
import { wearsDeathCrown, deathDiadem } from './reaper-regalia.js';
import { sovereignBack, sovereignWards } from './reaper-aura.js';
import { glow, rect, line, poly, textAt, surface, fade } from './paint.js';
import { drawGait } from './enemy-strides.js';
import { infectedSprite } from './outbreak-cast.js';
import { raidSheet, raidFrame } from './raid-sheets.js';
import { bestiary } from '../src/enemy-types.js';
import { readReaper } from '../src/legion-battle.js';
import { localSouls } from '../src/legion.js';
import { royalHeart } from '../src/reaper-data.js';

const shadeFrames=new Map();
// 沿用生前的原圖集與步幀。只在首用該格時轉換亮度，保留透明邊緣與盔甲細節。
function spiritFrame(d,n) {
  const raid=d.grade===3;
  const k=d.id+'-'+n,shape=d.id.replace(/^rift[012]-/,'');
  if(shadeFrames.has(k)) return shadeFrames.get(k);
  const c=surface(180,116);
  c.imageSmoothingEnabled=true;
  c.translate(90,108);
  if(raid) {
    const img=raidSheet(d.tier);
    if(!img) return;
    const {width:w,height:h,columns:q,x,y}=raidFrame;
    c.scale(.45,.45);
    c.drawImage(img,n%q*w,Math.floor(n/q)*h,w,h,-x,-y,w,h);
  } else if(d.id.startsWith('infected-')) {
    if(!infectedSprite(c,{infectedLook:d.id.slice(9),x:0,y:0,dir:1},n)) return;
  } else if(!drawGait(c,shape==='crownKing'?'king':Object.hasOwn(bestiary,shape)?shape:'lynx',n)) return;
  const data=c.getImageData(0,0,180,116),a=data.data;
  for(let i=0;i<a.length;i+=4) if(a[i+3]) {
    const l=(a[i]*.32+a[i+1]*.53+a[i+2]*.15)/255;
    // 只替原圖迎光邊緣補冷色輪廓，深色場景中仍能看見追擊與出手動作。
    const rim=!a[i-180*4+3] || i%720===0 || !a[i-1];
    a[i]=3+104*l**5+(rim?18:0);a[i+1]=9+210*l**2.1+(rim?84:0);a[i+2]=28+242*l**1.35+(rim?125:0);
  }
  c.putImageData(data,0,0);
  shadeFrames.set(k,c.canvas);
  return c.canvas;
}
const spiritInk='#080d22',spiritBlue='#377dde',spiritEdge='#88f8ff';
function iceBlade(c,n) {
  const dark=spiritInk,blue=spiritBlue,lit=spiritEdge;
  const rod=[14,36,28,51,15,19,34][n];
  rect(c,-7,-2,rod+8,5,dark);rect(c,-6,-1,rod+6,2,'#425789');
  for(let i=2;i<rod;i+=6) line(c,i,-1,i-2,1,blue);
  rect(c,-8,-2,3,4,lit);
  if(n===1) {
    poly(c,[[27,-6],[42,-13],[36,0],[28,15],[3,31],[18,17]],dark);
    poly(c,[[31,-5],[40,-10],[34,3],[26,15],[3,31],[23,12]],blue);
    poly(c,[[38,-5],[34,4],[27,15],[3,31],[25,13]],lit);
  } else if(n===4) {
    for(let j=0;j<5;j++) {
      const x=13+j*6,y=Math.sin(j*.65)*7;
      rect(c,x,y,7,5,blue);rect(c,x+1,y+1,5,3,dark);rect(c,x+1,y,4,1,lit);
    }
    poly(c,[[43,4],[39,-6],[55,-1],[47,5],[42,11]],lit);
  } else if(n===5) {
    for(const side of [-1,1]) {
      c.save();c.scale(1,side);
      line(c,14,0,-3,21,lit);
      poly(c,[[16,0],[19,7],[13,17],[4,20],[-6,29],[0,15],[8,12],[10,0]],dark);
      poly(c,[[15,0],[17,7],[13,14],[-4,25],[11,11],[10,0]],blue);
      line(c,17,5,13,14,lit);line(c,13,14,-4,25,lit);
      c.restore();
    }
  } else if(n===6) {
    glow(c,31,0,16,'#41eeffbb');
    poly(c,[[20,0],[31,-10],[43,0],[31,10]],dark);
    poly(c,[[23,0],[31,-7],[39,0],[31,7]],blue);
    poly(c,[[28,0],[31,-6],[34,0],[31,6]],lit);
    for(const side of [-1,1]) line(c,23,side*4,37,side*11,lit,2);
  } else {
    const h=n===2?6:3,w=n===2?46:n===3?64:29,g=n===3?43:9;
    poly(c,[[g,-h-2],[w-10,-h-1],[w+2,0],[w-7,h],[g,h+2]],dark);
    poly(c,[[g,-h],[w-11,-h],[w,0],[w-9,h],[g,h]],blue);
    poly(c,[[g,h],[g,h-2],[w,0],[w-9,h]],lit);
    line(c,g,0,w-6,0,'#d9fdff');line(c,g-2,-h-4,g-2,h+3,blue,2);
  }
  rect(c,6,-2,5,5,dark);rect(c,7,-1,3,3,lit);
}
export function graveArms(c,p,t,hand) {
  if(courtSeat(p)){
    // 雙手留在扶手內側，攻擊、切換武裝和分身都不抽出手持武器。
    hand(-14,-13);hand(14,-13);
  }else{
    const m=readReaper(p),cast=m?.cast,age=cast?m.t-cast.at:1;
    const n=age<.28?cast.weapon:p.legion.weapon;
    const angle=age<.25?(-1.8+2.6*Math.sin(age*8))*(p.combo?1:-1):-.73+.08*Math.sin(t*3);
    c.save();c.translate(12,-14);c.rotate(n===5?0:angle);iceBlade(c,n);c.restore();
    if(n===0) {c.save();c.translate(-10,-12);c.scale(-.8,.8);c.rotate(-angle*.65);iceBlade(c,0);c.restore();}
    hand(11,-14);hand(-10,-12);
  }
  if(!royalHeart(p)) return;
  if(wearsDeathCrown(p)) return deathDiadem(c,p,t);
  const y=-54+Math.round(1.6*Math.sin(3*t));
  glow(c,0,y,20,'#2369ffc4');
  for(let i=-2;i<=2;i++) {
    const x=i*5,h=i===0?12:i%2?6:9;
    poly(c,[[x-3,y],[x+i*2,y-h],[x+3,y]],spiritBlue);
    line(c,x-2,y,x+i*2,y-h,spiritEdge);
  }
  rect(c,-12,y,25,4,spiritInk);rect(c,-11,y+2,23,1,spiritEdge);
  poly(c,[[0,y-7],[3,y],[0,y+4],[-3,y]],'#f3ffff');
}
function abyssLift(c,x,y,age,t) {
  const open=Math.min(1,age*1.4,(4.5-age)*1.8);
  c.save();c.translate(x,y);c.globalAlpha*=Math.max(0,Math.min(1,age*3,(4.5-age)*3));
  glow(c,0,-90,186,'#2c74ffbc');
  fade(c,-74,-186,148,186,'#040317','#081c4b');
  for(let i=0;i<17;i++) {
    const h=180-((t*88+13*i)%180),u=Math.sin(i*70)*59;
    rect(c,u,-h,2,9,'#4bbde095');
  }
  for(const side of [-1,1]) {
    c.save();c.scale(side,1);
    rect(c,70*open,-185,70*(1-open),185,'#11244a');
    rect(c,70*open,-184,2,184,'#a5ffff');
    for(let i=0;i<3;i++) {
      const w=72+i*5;
      rect(c,w,-187-i*4,5,189+i*4,i%2?'#244782':'#0f1532');
      rect(c,w,-187-i*4,1,189+i*4,spiritEdge);
      rect(c,0,-187-i*4,w,2,spiritBlue);
    }
    for(let i=0;i<8;i++) rect(c,77,-177+22*i,4,11,i%2?'#84fbff':'#426aeb');
    poly(c,[[62,-194],[97,-218],[87,-163],[82,-187]],'#3176c8');
    c.restore();
  }
  rect(c,-24,-207,48,20,spiritInk);textAt(c,'−∞ F',0,-197,14,spiritEdge);
  if(age<3.58) textAt(c,age<1.4?'萬界歸墟':'臣服吧，亡靈',0,-148,17,'#c5fbff');
  c.restore();
}
// 戰鬥約每 0.12 秒更新一次隊形。繪製時在兩次座標之間補幀，只有歸墟會改用舞台站位。
export function legionPose(u,time) {
  const blend=Math.max(0,Math.min(1,(time-u.last)/.12));
  const age=time-u.cast,hit=age>=0 && age<.27;
  const lunge=hit?Math.sin(age*Math.PI/.27):0;
  return {x:u.fromX+(u.x-u.fromX)*blend+u.dir*lunge*10,
    y:u.fromY+(u.y-u.fromY)*blend-lunge*4,hit};
}
export function graveBack(c,s,cam,w,t,drawHero,aura=null) {
  const p=s.hero,m=readReaper(p);
  if(!m || p.guild) return;
  const e=m.end,age=e?m.t-e.start:0;
  if(e || m.b.nrWorld) rect(c,cam,-300,w,900,e?'#020316c7':'#01144660');
  if(e) abyssLift(c,cam+w*.5,p.y,age,t);
  if(!s.duel) for(const v of localSouls(s).slice(-18)) {
    const x=v.x,y=p.y-36-Math.sin(t*4+v.id)*5;
    glow(c,x,y,13,'#6094ffc1');
    poly(c,[[x-4,y],[x+2,y-12],[x+4,y+2],[x,y+6]],spiritBlue);
    rect(c,x-1,y-3,3,6,'#bfffff');
  }
  if(m.b.nrClone && !p.carry && !courtSeat(p)) for(let j=1;j<=3;j++) {
    c.save();c.globalAlpha=.48-j*.08;
    c.translate(-j*23*p.dir,-j*4+Math.sin(t*4+j)*4);
    drawHero(c,p,t,false,Math.sin(t*10+j),.5);
    c.restore();
  }
  if(!aura && royalHeart(p) && !p.carry && !p.legion.court?.seat) {
    for(let i=0;i<7;i++) {
      const a=t*.75+i*6.283/7;
      c.save();c.translate(p.x+Math.cos(a)*46,p.y-35+Math.sin(a)*18);
      c.rotate(-Math.PI*.5+Math.cos(a)*.8);c.scale(.5,.5);c.globalAlpha=.64;
      iceBlade(c,i);c.restore();
    }
  }
  let drawn=0,announced=false;
  const badges=[];
  const rows=p.legion.rows.filter(r=>r.out).sort((a,b)=>b.d.grade-a.d.grade);
  for(const r of rows) {
    const u=m.units.get(r.id);
    if(!u || drawn>=18) continue;
    const phase=(t*9+r.id)%6,pose=legionPose(u,m.t),hit=pose.hit;
    if(r.d.id===adamId) {
      const strike=u.impact && m.t-u.cast<.42?{...u.impact,left:.42-m.t+u.cast}:null;
      c.save();c.globalAlpha=.87;
      if(u.charge) adamWarning(c,u.charge,{left:cam,right:cam+w},false,true);
      if(strike) adamWarning(c,strike,{left:cam,right:cam+w},true,true);
      paintAdam(c,pose.x,pose.y,u.dir,r.hp,t,u.charge,strike,true,Math.abs(u.fromX-u.x)>1);
      if(u.horde>m.t) for(const side of [-1,1]) {
        glow(c,pose.x+side*59,pose.y-18,27,'#367affad');
        c.save();c.translate(pose.x+side*59,pose.y);c.scale(.31,.31);
        paintAdam(c,0,0,u.dir,r.hp,t,null,null,true,true);c.restore();
      }
      textAt(c,'契約 · '+(u.charge?u.name:'亞當'),pose.x,pose.y-adamNameHeight(r.hp),10,'#b0f7ff');
      c.restore();drawn++;continue;
    }
    const img=spiritFrame(r.d,r.d.grade===3?hit?5:Math.floor(phase/2):Math.floor(phase));
    if(!img) continue;
    const count=Math.min(r.n,r.d.grade>=2?1:e?6:3,18-drawn);
    for(let j=0;j<count;j++,drawn++) {
      const n=drawn%2?-1:1;
      const x=e?cam+w/2+n*Math.min(w*.45,(36+drawn*18)*Math.min(1,age)):pose.x-u.dir*j*23;
      const wing=u.lift>0 && !e,scale=wing?.65:1;
      const y=(e?p.y:pose.y)+Math.cos(drawn*4+t*2)*3-(wing?u.lift:r.d.grade===3?12:0);
      c.save();c.translate(x,y);c.scale(u.dir*(hit?1.06:1)*scale,scale);
      glow(c,0,0,46,'#277affbb',.17);c.globalAlpha=j?.62:.87;
      c.drawImage(img,-90,-108);c.restore();
      if(wing && !m.t) badges.push({x,y,tier:r.d.tier});
      if(!j && r.n>1) textAt(c,'×'+r.n,x,y-50,10,'#88f8ff');
      if(!j && !e && hit && r.d.grade>=2 && !(wing && announced)) {
        if(wing) announced=true;
        const h=wing?pose.y-140:r.d.grade===3?y-105:y-79;
        rect(c,x-30,h-7,60,14,'#08162bdd');textAt(c,u.name,x,h,10,'#88eaff');
      }
    }
  }
  for(const {x,y,tier} of badges) {
    rect(c,x-12,y-3,24,12,'#070d20e8');textAt(c,tier+'階',x,y+3,9,'#9ae9fa');
  }
}
export function graveAura(c,p,aura) {
  sovereignBack(c,p,aura);
  sovereignWards(c,p,aura,iceBlade);
}
export const throneColors=['#81faff','#b599ff','#ffd783','#54dcff','#c18cff','#a5ffda','#76a9ff'];
// 射向敵人的能量束只從晶石往外伸，沒有穿過君王身體的長劍尾端。
function throneRay(c,v,f){
  const dx=v.to-v.x,dy=v.ty-v.y,d=Math.hypot(dx,dy);
  const col=throneColors[v.weapon]||'#8effff',tip=d*Math.min(1,f*5+.14);
  const tail=Math.max(0,tip-52,Math.min(d,d*(f-.18)*1.6));
  c.save();c.translate(v.x,v.y);c.rotate(Math.atan2(dy,dx));
  c.globalAlpha*=1-f;
  line(c,0,0,tip,0,col+'75',2);
  poly(c,[[tail,0],[tip-6,-4],[tip+2,0],[tip-6,4]],col);
  line(c,tail,0,tip,0,'#f0ffff',1.6);
  glow(c,tip,0,14,col+'d8');
  if(f>.18){
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+.48,r=5+16*f;
      line(c,d+Math.cos(a)*r*.3,Math.sin(a)*r*.3,d+Math.cos(a)*r,Math.sin(a)*r,col,1.6);
    }
  }
  c.restore();
}
export function graveFront(c,p,cam,w) {
  const m=readReaper(p);
  if(!m || p.guild) return;
  for(const v of m.shots) {
    const f=(m.t-v.time)/.31,x=v.x+(v.to-v.x)*Math.min(1,f*2.7),y=v.y+(v.ty-v.y)*Math.min(1,f*2.7);
    if(v.seat){throneRay(c,v,f);continue;}
    c.save();c.globalAlpha=.85*(1-f);
    c.translate(x,y);
    c.rotate(v.weapon===3 || v.weapon===5?Math.atan2(v.ty-v.y,v.to-v.x):v.weapon*.65+f*1.5);
    glow(c,0,0,33,'#008affd6');
    poly(c,[[-47,-1],[-10,-5],[34,0],[-15,4]],'#2361dc');
    poly(c,[[-38,0],[-12,-2],[36,0],[-12,2]],'#bcffff');
    c.restore();
  }
  if(m.end) {
    const age=m.t-m.end.start;
    if(age>=3.54 && age<4.12) {
      c.save();c.globalAlpha=Math.min(1,(4.12-age)*2.2);
      rect(c,cam,-300,w,900,'#071026ef');
      poly(c,[[cam,265],[cam+w*.5,177],[cam+w,103],[cam+w*.5,192]],'#5fedff');
      poly(c,[[cam,264],[cam+w*.5,182],[cam+w,104],[cam+w*.5,187]],'#ffffff');
      textAt(c,'萬 界 歸 墟',cam+w/2,137,23,'#ccffff');
      c.restore();
    }
  }
}
