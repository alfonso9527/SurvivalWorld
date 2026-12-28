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
export function huntImpact(c,m,visible,drawArrow) {
  if(!m.huntFlashes) return;
  for(const f of m.huntFlashes) {
    if(!visible(f)) continue;
    const k=(m.seconds-f.at)/.48;
    if(k<0 || k>=1) continue;
    const color=f.solar?huntGold:mirrorIce;
    c.save();c.translate(f.x,f.y);
    c.globalAlpha=Math.min(1,(1-k)*2)*(f.solar?.6:1);
    glow(c,0,0,(f.solar?47:97)*(1-k),color[1]+'aa');
    if(!f.solar) {
      for(let i=0;i<12;i++) {
        c.save();c.rotate(Math.PI*i/6+.4*k);
        const r=(66+23*(i%2))*Math.max(0,1-k*3.5);
        if(r>0) {
          inkBeam(c,r,0,r+40,0,2,i%2?color:huntGold);
          c.translate(r,0);c.rotate(Math.PI);drawArrow(c,27,i%2?color[1]:huntGold[1]);
        }
        c.restore();
      }
      for(let j=0;j<3;j++) inkSweep(c,0,0,24+106*k,j*2.094+k*4,1.82,3,color,-.2,.65);
      inkStar(c,0,0,54*Math.sin(k*Math.PI),huntGold[2],k);
    }
    inkBurst(c,0,0,k,color,f.solar?.54:1.15,12);
    if(!f.solar) textAt(c,'萬箭歸宗  '+f.groups+'%',0,-50-k*35,12,huntGold[2]);
    c.restore();
  }
}
