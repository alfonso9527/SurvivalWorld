import { sageFinisher } from '../src/wukong-data.js';
import { glow, poly, rect } from './paint.js';
import { godFire, godClamp, godOut, inkStroke, inkSweep, inkStar, inkBeam, inkBurst, inkCrater, inkRibbon } from './divine-ink.js';

// 大招以施放時的世界座標為錨。秒數跟隨既有多段命中，畫面不推動敵人或改變計時。
export function heavenEye(c,x,y,r,t) {
  c.save();c.translate(x,y);c.scale(r/50,r/50);
  glow(c,0,0,96,'#126affba',.55);
  for(const d of [-1,1]) {
    c.save();c.scale(d,1);
    for(let j=0;j<4;j++) {
      const u=17+j*7;
      poly(c,[[u,-4],[u+8,-15+j*2],[u+27,-22+j*2],[u+16,-10+j*3],[u+5,0]],j%2?'#44bfef':'#fff6c4');
    }
    c.restore();
  }
  for(const [h,col] of [[1,'#fff6c5'],[.92,'#1285e6'],[.7,'#0a1e56']]) {
    poly(c,[[-54*h,0],[-22*h,-16*h],[0,-19*h],[24*h,-15*h],[54*h,0],[20*h,12*h],[0,16*h],[-23*h,12*h]],col);
  }
  for(let j=0;j<3;j++) {
    c.strokeStyle=j%2?'#1be2ff':'#ecffff';c.lineWidth=1.5;c.beginPath();c.arc(0,0,14-4*j,0,Math.PI*2);c.stroke();
  }
  c.beginPath();c.arc(0,0,3,0,Math.PI*2);c.fillStyle='#f7ffff';c.fill();
  c.rotate(t*2);
  for(let i=0;i<8;i++) {c.rotate(Math.PI/4);rect(c,-1,-22,2,i%2?5:9,'#fff6bb');}
  inkStar(c,0,0,11,'#ffffff',-t*2);c.restore();
}
export function jadeDragon(c,x,y,k,scale=1) {
  // 龍首沿雲道探出，後方的鱗片、背鰭和鬚鬣依序跟上轉向。
  c.save();c.translate(x,y);c.scale(scale,scale);
  for(let i=48;i>=0;i--) {
    const u=i/48,r=10-7*u,phase=k*7-u*5.7;
    const xx=-u*194,yy=-Math.sin(phase)*34-u*35;
    c.save();c.translate(xx,yy);c.rotate(-.6*Math.cos(phase));
    if(i%2===0) poly(c,[[-4,-r],[-14,-r-10+3*Math.sin(phase*2)],[3,-r+1]],'#4dffc1');
    poly(c,[[-8,-r*.85],[0,-r],[6,0],[0,r],[-7,r*.75],[-5,0]],'#033953');
    poly(c,[[-5,-r],[0,-r],[4,0],[0,r*.65],[-7,0]],i%2?'#08ac87':'#047775');
    inkStroke(c,[[-3,-r*.9],[2,-1],[-3,r*.58]],'#87ffd4',1);
    rect(c,-3,r*.58,6,2,'#ffe58b');
    if(!i) {
      glow(c,0,0,49,'#2dffc092');
      for(const sign of [-1,1]) {
        c.save();c.scale(1,sign);
        for(let j=0;j<5;j++) {
          const h=6+j*4;
          poly(c,[[1,h*.5],[-16,h+5],[-35-8*Math.sin(k*23+j),h+9-j*2],[-14,h*.35]],j%2?'#079a87':'#64ffd1');
        }
        inkStroke(c,[[4,4],[-10,15],[-19,14],[-30,24]],'#ffca5a',4);
        inkStroke(c,[[-12,15],[-10,23],[-18,28]],'#fffcc4',2);c.restore();
      }
      poly(c,[[-15,-5],[-4,-15],[9,-13],[18,-6],[29,-8],[36,-2],[33,4],[12,4],[28,10],[19,15],[2,10],[-12,10]],'#023244');
      poly(c,[[-13,-6],[0,-13],[9,-10],[20,-3],[28,-6],[34,-1],[31,2],[9,0],[1,7]],'#38e6a1');
      inkStroke(c,[[6,6],[17,12],[29,10]],'#a3ffdd',3);
      poly(c,[[0,-10],[13,-5],[6,-2],[-2,-5]],'#04222e');
      inkStroke(c,[[-6,-14],[0,-8],[14,-5]],'#fffbb4',2);
      for(const a of [14,25,29]) poly(c,[[a,2],[a+3,2],[a+1,a===25?9:6]],'#fffcdb');
      inkStar(c,8,-5,6,'#fff7a3');
      for(const d of [-1,1]) inkStroke(c,Array.from({length:25},(_,n)=>[29-n*2.2,1+d*n*.93+d*Math.sin(n*.34-k*16)*n*.4]),'#fff6af',1.5);
    }
    c.restore();
  }
  c.restore();
}
function heavenlyPillar(c,s,palette) {
  // 大鬧天宮先收攏群棍，再由雲端落下，對齊最後一擊。
  if(s<.8) {
    const u=godOut((s-.38)/.42);
    for(let j=0;j<32;j++) {
      const angle=j*2.4+s*2,dx=Math.cos(angle)*(140+(j%7)*21)*(1-u);
      const h=-110+Math.sin(angle)*94*(1-u)-42*u;
      inkBeam(c,dx,h,dx*.82,h-34,2,palette);
      inkStar(c,dx,h,2+j%4,palette[2],angle);
    }
    glow(c,0,-138,130,'#ef6c00a8');
  }
  s-=sageFinisher-.44;
  if(s<0) return;
  for(const [i,t] of [0,.22].entries()) {
    const u=(s-t)/.36;
    if(u<0 || u>=1) continue;
    c.save();c.globalAlpha*=1-u*u;
    inkSweep(c,-19,-57,135,-3+godOut(u)*2.7,3.6,13,palette,i?-.34:.32,.46);
    c.restore();
  }
  const k=godOut((s-.2)/.24),q=godClamp((s-.48)/.42);
  c.save();c.translate(0,-275*(1-k)-q*48);c.rotate(.1*(1-k));c.globalAlpha*=1-q;
  glow(c,0,-98,133,'#ffad3188',1.4);
  for(const d of [-1,1]) {
    rect(c,d*22,-248,2,240,'#ffbd39');rect(c,d*30,-209,1,192,'#ffffc9');
  }
  rect(c,-17,-260,34,260,'#7c190e');rect(c,-13,-260,26,258,'#cb351a');
  rect(c,-9,-260,5,256,'#ff923a');rect(c,9,-260,4,256,'#ff6444');
  for(const base of [-210,-58]){
    rect(c,-20,base,40,57,'#813e19');rect(c,-17,base+2,34,52,'#ffc333');
    rect(c,-14,base+2,5,51,'#fff8b2');
    for(const v of [4,11,41,49]) {
      rect(c,-21,base+v,42,4,'#bc6021');rect(c,-21,base+v,42,2,'#fff7a8');
    }
    for(let i=-1;i<=1;i++) inkStroke(c,[[i*12-6,base+26],[i*12,base+19],[i*12+6,base+26],[i*12,base+33],[i*12-6,base+26]],'#a55a1a',2);
  }
  c.restore();
  inkCrater(c,0,1,(s-.44)/.72,palette,1.16);
  inkBurst(c,0,-7,(s-.44)/.46,palette,1.85,25);
}
function heavenJudgement(c,s,palette) {
  const fire=godClamp((s-.18)/.07),life=1-godClamp((s-.73)/.36);
  const x=-31,y=-177;
  c.save();c.globalAlpha*=life;
  if(fire) {
    for(let j=-2;j<=2;j++) {
      const u=godClamp((s-.2-Math.abs(j)*.052)*12);
      if(!u) continue;
      const points=Array.from({length:10},(_,i)=>{
        const k=i*u/9;
        return [(x+j*43)*(1-k)+Math.sin(22*i+Math.floor(s*32)+j)*8*Math.sin(k*Math.PI),y+k*173];
      });
      inkStroke(c,points,'#4d73ff84',7);inkStroke(c,points,'#88fbff',2);
    }
    const w=(14+Math.sin(s*62)*3)*fire;
    for(const [a,col] of [[2.1,'#1f59ff67'],[1.22,'#247bff'],[.87,'#26f6ff'],[.45,'#f0ffff']]) {
      const r=a*w;
      poly(c,[[x-r*.38,y],[x+r*.38,y],[fire*r,fire*(0-y)+y],[-fire*r,fire*(0-y)+y]],col);
    }
    glow(c,0,-22,74,'#50edffbd');
  }
  heavenEye(c,x,y,61*godOut(s*6)+.5,s);
  for(let i=0;i<5;i++) inkBurst(c,(i%3-1)*12,-30+Math.sin(i*3)*13,(s-.25-i*.105)/.28,palette,1,9);
  c.restore();
}
function lotusDescent(c,s,palette) {
  const u=godClamp((s-.55)/.27),p=godOut(u);
  for(let j=0;j<9;j++) {
    const r=j*2*Math.PI/9+s*4.6,rad=(66+30*Math.sin(j*12.31+s*6))*(1-p*.78);
    const points=Array.from({length:15},(_,i)=>{
      const t=r+i*.046,v=rad*(.45+i*.04);
      return [Math.cos(t)*v,-49+Math.sin(t)*v*.75-(1-i/14)*31];
    });
    inkRibbon(c,points,3.4,palette,.04);
    inkStar(c,...points.at(-1),6,palette[2],r);
  }
  if(u>0) {
    glow(c,0,-13,105*p+1,'#ff3253a3');
    for(let j=-4;j<=4;j++) {
      c.save();c.translate(0,-3);c.rotate(j*.36*p);c.scale(1,p);
      const len=115-11*Math.abs(j);
      for(const [k,col] of [[1,'#cd0f48d9'],[.91,'#ff7332'],[.76,'#f72245'],[.49,'#ffbf41'],[.28,'#fffeb2']]) {
        const w=21*k,z=len*k;
        poly(c,[[0,0],[-w,-z*.47],[-w*.75,-z*.74],[0,-z],[w*.75,-z*.74],[w,-z*.47]],col);
      }
      c.restore();
    }
  }
  inkBurst(c,0,-33,(s-.81)/.36,palette,1.8,28);
}
function emperorCut(c,s,palette) {
  const k=godOut(s/.7);
  jadeDragon(c,-104+k*169,-80+28*k,s,1.12);
  const d=godClamp((s-.62)/.46);
  if(s<.62){
    const l=130*godOut(s*4);
    inkBeam(c,-l,0,l,-93,1+s*2,palette);inkStar(c,0,-47,16*s,palette[2],.85);
  } else {
    c.save();c.globalAlpha*=1-d;
    inkBeam(c,-228,31,228,-124,17*(1-d),palette);
    inkSweep(c,0,-30,163,-3+d*1.89,3.8,9,palette,-.36,.46);
    inkBurst(c,0,-48,d,palette,2,25);c.restore();
  }
}
function sunderingAxe(c,s,palette) {
  const k=godClamp(s/.5),fall=k**3;
  c.save();c.translate(0,-35-(1-fall)*160);c.rotate(-.8*(1-fall));c.globalAlpha*=1-godClamp((s-.52)/.36);
  for(let i=-3;i<=3;i++) inkBeam(c,i*12,-172,i*10,-5,4,palette);
  // 巨斧的兩側斧刃與中央獸紋盾面。
  for(const sign of [-1,1]) {
    c.save();c.scale(sign,1);
    const outline=[[0,-27],[21,-18],[48,-38],[62,-4],[57,20],[39,38],[27,13],[0,8]];
    for(const [u,col] of [[1,'#ffae33'],[.95,'#fff2a4'],[.86,'#f0531d'],[.72,'#521c2c'],[.58,'#a22d1c']])
      poly(c,outline.map(([x,y])=>[x*u,y*u]),col);
    inkStroke(c,[[7,-15],[18,-11],[30,-17],[38,-11],[31,1],[20,4]],'#ffb741',2);
    c.restore();
  }
  poly(c,[[-19,-18],[0,-30],[19,-18],[14,12],[0,29],[-14,12]],'#411825');
  inkStar(c,0,-1,24,'#ff8422');inkStar(c,0,-1,15,'#fffdd4');
  c.restore();
  inkCrater(c,0,0,(s-.5)/.68,palette,1.24);inkBurst(c,0,-13,(s-.5)/.5,palette,2,26);
}
const shrineFinals={gdGiant:heavenlyPillar,gdRay:heavenJudgement,gdLotus:lotusDescent,gdDuel:emperorCut,gdEnd:sunderingAxe};
export function shrineFinal(c,v,age) {
  c.save();c.translate(v.x,v.y);c.scale(v.dir,1);
  c.globalAlpha*=1-godClamp((age-(v.key==='gdGiant'?1.06:.82))/.36);
  shrineFinals[v.key](c,age,godFire[v.weapon]);
  c.restore();
}
