import { dimensionOf, scarCount } from '../src/blade-dimension.js';
import { endTiming } from '../src/blade-end.js';
import { rect, line, poly, textAt, glow, surface } from './paint.js';
import { inkSweep, inkStar, inkBeam, inkStroke } from './divine-ink.js';

const riftSteel=['#2052ed','#58dfff','#f1ffff'],dawnSteel=['#c85530','#ffbe49','#fffbd2'];
const echoClamp01=v=>Math.min(1,Math.max(0,v));
// 同一次施法共用紙娃娃的八個動作格。百影只重畫刀光、移動和殘像透明度。
const riftFrames=new WeakMap();
function riftDoll(c,p,hero,t,x,y,dir,phase,combo,opacity,scale=1) {
  if(opacity<=0) return;
  const k=Math.floor(3.99*echoClamp01(phase))+4*(combo%2);
  let cache=riftFrames.get(p.swordplay);
  if(!cache || p.look!==cache.look || p.wear!==cache.wear) {
    cache={look:p.look,wear:p.wear,tiles:[]};
    riftFrames.set(p.swordplay,cache);
  }
  if(!cache.tiles[k]) {
    const tile=surface(146,124);
    tile.translate(73,90);
    hero(tile,{...p,x:0,y:0,dir:1,hurt:0,combo:k>>2,carry:null,swing:.32-.09*(k%4),attackPhase:.08+.24*(k%4),
      swordplay:{...p.swordplay,guard:0}},t,false,1,.9);
    tile.globalCompositeOperation='source-atop';
    rect(tile,-73,-90,146,124,'#1267ed99');
    for(let j=-72;j<0;j+=4) rect(tile,-73,j,146,1,'#95fcff55');
    cache.tiles[k]=tile.canvas;
  }
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale*dir,scale);
  c.globalAlpha*=opacity;
  c.drawImage(cache.tiles[k],-73,-90);
  c.globalCompositeOperation='lighter';
  c.globalAlpha*=.25;c.drawImage(cache.tiles[k],-75,-91);
  c.restore();
}
function flyingEcho(c,p,hero,t,x,y,dir,age,index,alpha) {
  const v=echoClamp01(age/.33),arc=Math.sin(Math.PI*v),h=y-18;
  c.save();c.globalAlpha*=alpha;
  glow(c,x,h,29,'#3c76f988');
  for(let i=0;i<3;i++) {
    const end=x-dir*(27+arc*23+i*7),dy=Math.sin(t*11+i*3+index)*5;
    inkBeam(c,end,h+dy+i*4,x,h+i*4,1.6-i*.3,riftSteel);
  }
  riftDoll(c,p,hero,t,x-12*dir,h+18,dir,v,index,.18*arc);
  riftDoll(c,p,hero,t,x,y,dir,v,index,.9);
  if(arc>.02) {
    c.save();c.translate(x,h);c.scale(dir,index%2?-1:1);c.globalAlpha*=arc;
    inkSweep(c,0,0,39,-1.9+v,2.45,2.3,riftSteel,.15,.75);
    c.restore();
  }
  inkStar(c,x+dir*6,h-7,3+arc*4,'#c1ffff',t+index);
  c.restore();
}
export function timeEchoes(c,p,q,cam,w,t,hero) {
  const back=echoClamp01((q.age-endTiming.sheathe)/.54);
  if(back>=1 || !q.echoes) return;
  const fly=echoClamp01(q.age/.26),spread=fly*(1-back);
  const visible=q.targets.filter(o=>o.x>=cam && o.x<=cam+w);
  const list=visible.length?visible:q.targets;
  for(let j=0;j<q.echoes;j++) {
    const o=list[j%list.length],side=j%2?1:-1;
    const phase=(q.age*(q.book===5?4.8:2.6)+j*.14)%1;
    const n=j>>1,reach=(.14+n*.075)*Math.min(w,510);
    const dash=Math.sin(phase*Math.PI);
    const center=Math.max(cam+w*.25,Math.min(cam+w*.75,o.x));
    const X=center+side*reach*(1.04-.4*dash);
    const Y=o.y-4-31*n+Math.cos(phase*Math.PI*2)*8;
    const x=p.x+(X-p.x)*spread,y=p.y+(Y-p.y)*spread;
    flyingEcho(c,p,hero,t+q.age,x,y,-side,phase*.33,j,spread);
    if(phase>.28 && phase<.65 && q.book>=0) {
      c.save();c.globalAlpha*=spread*Math.sin((phase-.28)/.37*Math.PI)*.82;
      inkBeam(c,x,y-14,o.x-side*37,o.y-(o.target.big?46:25)+n*5,1.6,riftSteel);
      c.restore();
    }
  }
}
function shatterBlade(c,x,y,v,size) {
  c.save();c.translate(x,y);
  for(let j=0;j<14;j++) {
    const k=j*2.4,r=(34+(j*43)%80)*size;
    c.save();c.rotate(k);
    const pts=[[0,0],[r*.3,-4],[r*.41,3],[r,0]];
    inkStroke(c,pts,'#092469',3);inkStroke(c,pts,'#caffff',1);
    c.translate(r*(.3+v),v*v*51);c.rotate(v*6+j);
    poly(c,[[0,0],[5,-12],[-3,-22]],'#7adfff77');
    line(c,5,-12,-3,-22,'#f4ffff');
    c.restore();
  }
  c.restore();
}
export function bladeDimensionArt(c,p,cam,w,t,hero,next) {
  const d=dimensionOf(p);
  if(!d) return;
  const glass=d.glass-d.t;
  if(glass>-.34 || d.slow>0) {
    c.save();
    if(glass>-.34) {
      c.globalCompositeOperation='saturation';
      c.globalAlpha=.9*echoClamp01((glass+.34)*3)*echoClamp01((.6-glass)*6);
      rect(c,cam,-500,w,1400,'#808080');
    } else rect(c,cam,-500,w,1400,'#31103244');
    c.restore();
  }
  for(const u of d.units) {
    const age=d.t-u.stroke,v=echoClamp01(age/.36),jump=Math.sin(v*Math.PI);
    const y=(u.enemy?.y??p.y)-24*(u.i>>1)-jump*11+Math.sin(t*5+u.i)*3;
    flyingEcho(c,p,hero,t,u.x,y,u.dir,age,u.i,echoClamp01(d.left*5));
    if(u===next) {
      const top=y-46+Math.sin(t*9)*2;
      poly(c,[[u.x-6,top-5],[u.x,top+2],[u.x+6,top-5],[u.x,top-3]],'#ffed91');
      glow(c,u.x,top,11,'#ffce4e77');
      inkBeam(c,u.x-13,p.y,u.x+13,p.y,1.8,dawnSteel);
    }
    if(jump>.03 && u.aim!=null) {
      c.save();c.globalAlpha*=jump*.7;
      inkBeam(c,u.x,u.dir<0?y-27:y-16,u.aim,u.height-25,1.3,riftSteel);
      c.restore();
    }
  }
  for(const f of d.fx) {
    if(f.key!=='shift' && (f.x<cam-140 || f.x>cam+w+140)) continue;
    const v=(d.t-f.at)/f.life,x=f.x,y=f.y-24;
    c.save();c.globalAlpha*=echoClamp01((1-v)*1.8);
    if(f.key==='shift') {
      for(let i=-1;i<=1;i++) inkBeam(c,x,y+10*i,f.to,y+3*i,2,riftSteel);
    } else if(f.key==='cross' || f.key==='dawn') {
      const sun=f.key==='dawn',r=sun?75+f.index*9:36;
      c.translate(x,y);c.rotate(sun?f.index*2.48:.2+f.at*18);
      for(let j=0;j<(sun?1:3);j++) {
        c.rotate(1.04);inkBeam(c,-r*(.7+v),0,r*(1+v),0,sun?3+f.index*.5:1.2,sun?dawnSteel:riftSteel);
      }
      inkStar(c,0,0,r*.25*(1-v),'#ffffff');
    } else if(f.key==='hundred') {
      for(let j=0;j<f.n;j++) {
        const i=10*f.index+j,k=i*2.4,dx=Math.cos(k)*(83+i%7*17),dy=Math.sin(k)*69;
        const b=1.35-v*2.7;
        riftDoll(c,p,hero,t,x+dx*b,y+16+dy*b,dx>0?-1:1,v,i,.45,.78);
        inkBeam(c,x+dx*(b+.45),y+dy*(b+.45),x+dx*b,y+dy*b,1,riftSteel);
      }
    } else if(f.key==='glass') shatterBlade(c,x,y,v,1+Math.min(1,f.n/500));
    c.restore();
  }
  for(const o of d.field.enemies) {
    if(o.hp<=0 || o.x<cam-45 || o.x>cam+w+45) continue;
    const n=scarCount(d,o);
    if(!n) continue;
    const y=o.y-(o.big?43:22),k=Math.min(8,Math.ceil(n/75));
    for(let j=0;j<k;j++) {
      const x=o.x+Math.sin(j*2.4)*15,h=y+Math.cos(j*2.4)*10;
      const pts=[[x-9,h+10],[x+1,h-1],[x-2,h-1],[x+8,h-11]];
      inkStroke(c,pts,'#1661d8',2.6);inkStroke(c,pts,'#edffff',1);
    }
    const vy=y+(o.big?54:34);
    rect(c,o.x-29,vy-7,58,14,'#041330e8');
    textAt(c,'刀痕 '+n,o.x,vy,9,n>=1000?'#ffe79b':'#91efff');
  }
}
