import { surface, line, poly, rect, glow } from './paint.js';
import { readReaper } from '../src/legion-battle.js';
import { regentPortrait, wearsDeathCrown } from './reaper-regalia.js';

// 所有相位都取自遊戲時鐘。只讀取本人階級，九階體驗卡和配招不觸發常駐演出。
export function sovereignPose(p,t,dead,travel,stride=0) {
  if(dead || travel || !wearsDeathCrown(p)) return null;
  const scene=readReaper(p),cast=scene?.cast;
  const elapsed=cast?scene.t-cast.at:1;
  const power=scene?.end?1:elapsed<.48 && cast.k!=='basic'?Math.sin(Math.PI*elapsed/.48):0;
  const haste=Math.max(0,Math.min(1,stride));
  const compact=!!p.guild || !!p.duel;
  const rise=p.grounded?0:Math.max(-4,Math.min(5,p.vy*.014));
  return {t,power,haste,compact,grounded:p.grounded,dir:p.dir,
    x:p.x-p.dir*(haste*14+4-power*5),y:p.y-(compact?94:103)+rise+Math.sin(t*2.6)*1.9,
    size:(compact?.78:1)+power*.08,opacity:scene?.end?.3:compact?.62:.91-haste*.16};
}
function runeWheel() {
  const c=surface(168,168);
  c.translate(84,84);
  const arc=(r,a,b,ink,w=1)=>{
    c.beginPath();c.arc(0,0,r,a,b);c.lineWidth=w;c.strokeStyle=ink;c.stroke();
  };
  for(const r of [49,54,68,73]) arc(r,0,Math.PI*2,r===68?'#7dffff':'#5281ffc9',r===68?1.7:1);
  for(let n=0;n<12;n++) {
    c.rotate(Math.PI/6);
    arc(77,.06,.41,'#7966ffb3',3);arc(77,.07,.23,'#acf9ff',1);
    poly(c,[[-4,-69],[0,-82],[4,-69],[0,-61]],'#4d85de');
    poly(c,[[-2,-69],[0,-79],[2,-69],[0,-64]],'#d9ffff');
    c.save();c.rotate(Math.PI/12);
    line(c,-4,-64,0,-58,'#7bdcff');line(c,0,-58,4,-64,'#8fedff');
    line(c,-3,-59,3,-62,'#dcfeff');
    if(n%2) line(c,0,-66,0,-56,'#acfbff');
    else line(c,-4,-63,3,-63,'#b0f6fb');
    line(c,0,-49,24,-42,'#82b8ff');
    c.restore();
  }
  return c.canvas;
}
let spectralWheel;
function drawWheel(c,r,angle,opacity) {
  spectralWheel??=runeWheel();
  c.save();c.globalAlpha*=opacity;c.rotate(angle);c.imageSmoothingEnabled=true;
  c.drawImage(spectralWheel,-r,-r,r*2,r*2);
  c.restore();
}
function ghostFire(c,x,y,t,h,side) {
  const a=Math.sin(4*t),b=Math.cos(6*t);
  c.save();c.translate(x,y);c.scale(side*h/30,h/30);
  glow(c,0,-10,17,'#3451ffb5',1.4);
  poly(c,[[0,1],[-7,-7],[-4,-17],[-1,-11],[1+a*6,-24],[9+b*4,-33],[6,-20],[10,-24],[9,-9],[5,-3]],'#483be7');
  poly(c,[[0,0],[-5,-8],[-2,-15],[0,-9],[5+a*3,-24],[5,-14],[8,-16],[5,-5]],'#268bff');
  poly(c,[[0,-1],[-2,-6],[0,-14],[1,-9],[5+b*3,-16],[4,-6]],'#39efff');
  line(c,0,-3,1,-8,'#efffff',2);
  c.restore();
}
// 背後的冠冕、魂火與碎光分別取相位。軍團人數不影響這裡的繪製次數。
export function sovereignBack(c,p,pose) {
  const {t,x,y,size,opacity,dir,haste,power,grounded}=pose;
  if(grounded) {
    c.save();c.translate(p.x,p.y);c.scale(1,.22);
    glow(c,0,0,84,'#227dffcf');
    drawWheel(c,66+power*12,t*.59,.94);
    drawWheel(c,42+power*8,-t*.88,.7);
    c.restore();
  }
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(size,size);
  c.globalAlpha*=opacity;
  glow(c,0,6,98,'#0d163dde');glow(c,0,8,80,'#3934ffc5');
  drawWheel(c,73,-t*.14,.67);
  for(const side of [-1,1]) {
    c.save();c.scale(side,1);
    const wind=dir*side*haste*15;
    for(let i=0;i<5;i++) {
      const phase=t*3+i+side,dx=Math.sin(phase)*5-wind;
      const l=8+i*10,r=39+i*6;
      poly(c,[[l,9],[r,12],[r-8,41],[l+dx+12,55],[l+dx+4,87-i*5],[l-6,46]],i%2?'#131550cf':'#071034d6');
      poly(c,[[r-10,23],[r-6,31],[l+dx+8,71-i*3],[l+dx+7,56]],i%2?'#4d47e0a6':'#187ef595');
    }
    for(let i=0;i<4;i++) {
      const a=i+side*.7+t*.9;
      ghostFire(c,22+i*13,1+Math.sin(a)*5,t+i+side,34+Math.sin(t*4+i)*8+power*16,1);
    }
    c.restore();
  }
  c.save();c.translate(0,-14-power*6);c.scale(.91,.91);
  regentPortrait(c,t,power);c.restore();
  for(let j=0;j<18;j++) {
    const side=j%2?1:-1,phase=(t*(.36+.035*(j%4))+j*.618)%1;
    const x=side*(22+35*Math.sin(Math.PI*phase)+j%6*2)-dir*haste*15*phase;
    const y=97-139*phase;
    rect(c,x,y,1+(j%3===0),2+j%4,j%3?'#73e8ffbc':'#ac87ffdb');
  }
  c.restore();
}
export function sovereignWards(c,p,pose,weapon) {
  const {t,dir,haste,power,compact}=pose;
  c.save();c.translate(p.x,p.y);
  // 移動時往後拖曳，施法時張開陣列。避開臉部、帽飾與攻擊提示。
  for(let i=0;i<7;i++) {
    const a=i*Math.PI*2/7+t*.58;
    const x=(compact?42:52)*Math.cos(a)*1.12-dir*haste*13;
    const y=-32+Math.sin(a)*17;
    c.save();c.translate(x,y);c.rotate(-Math.PI*.5+x*.008);
    c.globalAlpha*=.72;glow(c,0,0,14,'#3877ffad');c.scale(.45,.45);weapon(c,i);c.restore();
  }
  for(const side of [-1,1]) {
    const drift=Math.sin(t*2.5+side);
    ghostFire(c,side*(27+4*drift)-dir*haste*12,-6+drift*3,t+side*3,22+power*17,side);
  }
  c.restore();
}
