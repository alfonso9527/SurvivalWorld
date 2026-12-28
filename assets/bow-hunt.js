import { glow, line, poly, rect, textAt } from './paint.js';
import { inkBeam, inkBurst, inkStar, inkSweep } from './divine-ink.js';
import { huntGroups, mirrorTempo } from '../src/bow-resonance.js';

const mirrorIce=['#2054cf','#59e2f6','#eeffff'],huntGold=['#c7551e','#ffc249','#fff6bc'];
// 一道神影繪製一支代表箭，和實際射擊各自計時，箭數由戰鬥端決定。
export function mirrorTrail(c,m,j,x,y,drawArrow) {
  const shot=m.huntShot;
  if(!shot) return;
  const age=(m.seconds-shot.at)/mirrorTempo;
  if(age<0 || age>=1) return;
  const v=Math.min(1,age*1.36),dx=shot.x-x,dy=shot.y-y;
  const arch=(j%2?1:-1)*(12+5*(j%4));
  const px=x+dx*v,py=y+dy*v+arch*Math.sin(v*Math.PI);
  const color=j%3?mirrorIce:huntGold;
  c.save();
  c.globalAlpha=(1-v*.8)*(m.sun?.27:.83);
  inkStar(c,x,y,9*(1-v),color[1],j+age);
  c.translate(px,py);c.rotate(Math.atan2(dy+Math.PI*arch*Math.cos(v*Math.PI),dx));
  inkBeam(c,-36,0,0,0,1.7,color);
  c.scale(.7,.7);drawArrow(c,22,color[1]);
  c.restore();
}
// 金環共十段，顯示鎖定敵人身上仍能引爆的生命比例。保留原留矢數量供回收判斷。
export function huntReticle(c,m,o,t) {
  const data=m.targets.get(o),n=huntGroups(data);
  if(!data?.charged) return false;
  const full=n>=100,color=full?'#fff5b0':'#72fff0';
  c.save();c.translate(0,-1);
  if(full) glow(c,0,0,25+Math.sin(t*9)*2,'#ffc9569c');
  for(let j=0;j<10;j++) {
    const a=-Math.PI/2+j*.6283;
    c.beginPath();c.arc(0,0,15,a,a+.51);c.lineWidth=3;c.strokeStyle='#0a1438';c.stroke();
    if(n>j*10) {
      c.beginPath();c.arc(0,0,15,a,a+.51*Math.min(1,n/10-j));
      c.lineWidth=1.8;c.strokeStyle=full?'#ffcb54':color;c.stroke();
    }
  }
  if(full) {
    for(const dir of [-1,1]) {
      c.save();c.scale(dir,1);
      for(let i=0;i<3;i++) {
        const h=i*4-4;
        poly(c,[[18,h],[36-5*i,h-6],[26-i*2,h+1],[18,h+2]],i===1?'#ffc44f':'#fff4ae');
      }
      c.restore();
    }
  }
  rect(c,-43,-34,86,14,'#071328ed');
  line(c,-43,-20,43,-20,full?'#ffc249':'#248ba0');
  textAt(c,'留矢 '+data.stuck+' · '+n+'%',0,-27,9,color);
  c.restore();
  return true;
}
// 敵人身上的箭簇使用同一份戰鬥記錄，沒有逐箭物件。未鎖定敵人也能看見掛箭結果。
function drawHuntMarks(c,m,visible,drawArrow) {
  const v=(m.seconds-m.gatherAt)/.92;
  if(!(v>=0 && v<1)) return;
  for(const [o,t] of m.targets) {
    if(t.markedAt!==m.gatherAt || !(o.hp>0) || !visible(o)) continue;
    const x=o.x,y=o.y-(o.big?43:23),r=o.big?35:19;
    c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,(1-v)*3);
    const fall=Math.min(1,v*3.6),reach=r+54*(1-fall)**2;
    for(let i=-2;i<=2;i++) {
      c.save();c.rotate(i*.54);
      const color=i%2?mirrorIce:huntGold;
      inkBeam(c,0,-reach-27,0,-reach,1.35,color);
      c.translate(0,-reach);c.rotate(Math.PI/2);c.scale(.65,.65);
      drawArrow(c,22,color[1]);c.restore();
    }
    if(fall===1) inkSweep(c,0,0,r+13*v,6*v,Math.PI*1.85,1.7,huntGold,0,.6);
    if(o!==m.lock) {
      const label='留矢 '+huntGroups(t)+'%';
      rect(c,-26,r+2,52,13,'#091426e8');textAt(c,label,0,r+8,9,huntGold[2]);
    }
    c.restore();
  }
}
// 光箭收向本體只作演出，不會拔出敵人身上的箭或觸發命中。
export function huntImpact(c,p,m,visible,drawArrow) {
  drawHuntMarks(c,m,visible,drawArrow);
  const v=(m.seconds-m.gatherAt)/.62;
  if(v>=0 && v<1) {
    const color=huntGold,rise=Math.min(1,v*1.65),fade=Math.min(1,(1-v)*3);
    c.save();c.translate(p.x,p.y-20);c.globalAlpha*=fade;
    glow(c,0,0,38+rise*26,'#ffc24968');
    for(let i=0;i<12;i++) {
      const r=(78+19*(i%2))*(1-rise**2);
      if(r<4) break;
      c.save();c.rotate(Math.PI*i/6+.5*rise);
      inkBeam(c,r,0,r+35,0,1.5,i%2?mirrorIce:color);
      c.translate(r,0);c.rotate(Math.PI);drawArrow(c,23,i%2?mirrorIce[1]:color[1]);
      c.restore();
    }
    for(let j=0;j<3;j++) inkSweep(c,0,0,81-53*rise,j*2.094+v*4,1.82,2,color,-.2,.65);
    if(rise===1) inkStar(c,0,0,32*fade,color[2],v);
    textAt(c,'箭意全滿',0,-49-v*23,11,color[2]);
    c.restore();
  }
  for(const f of m.huntFlashes||[]) {
    if(!visible(f)) continue;
    const k=(m.seconds-f.at)/.48;
    if(k<0 || k>=1) continue;
    c.save();c.translate(f.x,f.y);
    c.globalAlpha*=Math.min(1,(1-k)*2)*.6;
    glow(c,0,0,47*(1-k),huntGold[1]+'aa');
    inkBurst(c,0,0,k,huntGold,.54,12);
    c.restore();
  }
}
