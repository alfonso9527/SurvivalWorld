import { pactManifest } from './legend-arts.js';
import { glow, poly, rect } from './paint.js';

// 共用的契約紋樣。半透明的場與光柱在角色背後，命中星芒、碎片在前面。
const pactSpectrum=['#ff6b38','#e3af65','#ffe450','#6effbe','#68cdff','#b477ff','#fff7bc'];
const pactInk={
  summon:'#67ffe8',focusPack:'#ff993e',mendPack:'#64ffac',rallyPack:'#ff77a1',
  pullBack:'#70ffdf',infuse:'#55d7ff',bind:'#a588ff',explode:'#ff5dcc',
  blink:'#70faff',ride:'#ffe291',rage:'#ff594a',sacrifice:'#ff385d',
  revive:'#96fcff',balance:'#77ffbe',purify:'#a6f9ff',resonate:'#ffbc63',
  overload:'#55cfff',barrier:'#6fb5ff',convert:'#9c91ff',nourish:'#de8bff',
  soulBurst:'#d37aff',awaken:'#ffb94f',immortal:'#ffdf68',remake:'#9bf4ff',
  sanctum:'#ffdd82',avatar:'#a582ff',unite:'#ffbb52',possession:'#6affee'
};
export function pactColor(fx) {
  return fx.key==='imbue'?pactSpectrum[fx.id??0]:pactInk[fx.key];
}
function pactStar(c,x,y,r,col) {
  c.save();c.translate(x,y);
  poly(c,[[0,-r],[-2,-2],[-r*.7,0],[-2,2],[0,r],[2,2],[r*.7,0],[2,-2]],col);
  rect(c,-1,-2,2,4,'#fffef0');c.restore();
}
function pactRing(c,x,y,r,ratio,col,line=1,angle=0,span=Math.PI*2) {
  c.beginPath();c.ellipse(x,y,r,r*ratio,0,angle,angle+span);
  c.lineWidth=line;c.strokeStyle=col;c.stroke();
}
function pactRay(c,x,y,X,Y,col,w=2) {
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function pactSigil(c,x,y,r,col,t,ratio=.24) {
  c.save();c.translate(x,y);c.scale(1,ratio);
  pactRing(c,0,0,r,1,col,2);
  pactRing(c,0,0,r*.86,1,'#fff1ba',1);
  c.rotate(t*1.6);
  for(let j=0;j<8;j++) {
    c.rotate(Math.PI/4);
    poly(c,[[0,-r-6],[3,-r],[0,-r*.63],[-3,-r]],j%2?col:'#fff1bc');
    pactRay(c,0,-r*.68,r*.48,r*.48,col+'b0',1.5);
  }
  c.restore();
}
function pactPillar(c,x,y,h,r,col) {
  const g=c.createLinearGradient(0,y,0,y-h);
  g.addColorStop(0,col+'cc');g.addColorStop(.52,col+'55');g.addColorStop(1,col+'00');
  poly(c,[[x-r,y],[x-r*.6,y-h],[x+r*.6,y-h],[x+r,y]],g);
  poly(c,[[x-r*.32,y],[x,y-h],[x+r*.32,y]],'#fffadfa0');
  glow(c,x,y-2,r*2.1,col+'ae',.26);
}
function pactWings(c,x,y,t,col) {
  for(const d of [-1,1]) {
    c.save();c.translate(x,y);c.scale(d,1);c.rotate(.54-t*1.1);
    for(let j=0;j<5;j++) {
      const r=69-j*8;
      poly(c,[[7,0],[r*.67,-19],[r,-33],[r-9,-12],[15,4]],col+'cc');
      poly(c,[[10,0],[r*.67,-17],[r-4,-27],[r*.72,-10]],'#fff5cf');
      c.rotate(.19);
    }
    c.restore();
  }
}
function pactGem(c,x,y,r,col) {
  poly(c,[[x,y-r],[x+r*.61,y],[x,y+r],[x-r*.61,y]],'#29174b');
  poly(c,[[x,y-r+2],[x+r*.51,y],[x,y+r-2],[x-r*.51,y]],col);
  poly(c,[[x,y-r+2],[x,y+2],[x-r*.51,y]],'#fffce4');
}
function pactPortal(c,x,y,r,t,col) {
  glow(c,x,y,r*1.4,col+'66');
  pactSigil(c,x,y,r,col,t,.91);
  for(let j=0;j<3;j++) pactRing(c,x,y,r+4,.91,'#ffefa6',2,t*5+j*2.094,1.1);
}
// 連續多隻夥伴站在同一處時，場景只畫一組紋樣。這不影響各自的命中。
function pactSites(xs) {
  const sites=[];
  for(const x of xs) if(sites.every(v=>Math.abs(v-x)>17)) sites.push(x);
  return sites;
}
export function drawPactCast(c,fx,front) {
  const {key,x,y,age,life,chosen,targets=[]}=fx,col=pactColor(fx);
  if(!col) return;
  if(!front && (['possession','unite','avatar','sanctum','soulBurst'].includes(key) || fx.liberated))
    pactManifest(c,fx);
  const t=Math.max(0,Math.min(1,age/(front?Math.min(life,.85):life))),ease=1-(1-t)**3;
  const wave=Math.sin(Math.PI*t),open=fx.on===false?1-ease:ease;
  const sites=pactSites(fx.xs),cy=y-27;
  c.save();
  c.globalAlpha=Math.min(1,(1-t)*3.6);
  if(front) {
    // 每一處命中都以實際座標起筆，後續位移不拖動爆破中心。
    for(const v of targets) {
      const u=v.x,h=v.y;
      if(key==='focusPack') {
        const r=34-ease*14;
        for(let j=0;j<4;j++) pactRing(c,u,h,r,1,col,2,t*2+j*Math.PI/2,.92);
        poly(c,[[u-9,h-r-13],[u,h-r-4],[u+9,h-r-13],[u,h-r-9]],'#ffe58d');
      } else if(key==='bind') {
        for(let j=0;j<3;j++) {
          const yy=h+14-j*13;
          pactRing(c,u,yy,40-21*ease,.28,col,3);
          pactGem(c,u+Math.sin(j*2+t*6)*19,yy+4,5,'#fff8ae');
        }
      } else {
        const burst=key==='soulBurst',ultimate=key==='unite';
        const r=(ultimate?54:burst?43:29)*ease;
        glow(c,u,h,r+9,col+'80');
        for(let j=0;j<8;j++) {
          const a=j*Math.PI/4+.23,d=r*(j%2?.75:1);
          const dx=Math.cos(a),dy=Math.sin(a);
          pactRay(c,u+dx*d*.6,h+dy*d*.6,u+dx*d,h+dy*d,col,2);
          if(j%2===0) pactGem(c,u+dx*d,h+dy*d,5*wave+2,'#fff39e');
        }
        if(key==='explode') {
          for(const d of [-1,1]) pactRay(c,u-20*ease,h+d*20*ease,u+20*ease,h-d*20*ease,'#fff0fb',3);
        } else pactStar(c,u,h,7+15*wave,'#fff9db');
      }
    }
    const anchor=['awaken','avatar','nourish'].includes(key)?chosen:x;
    if(!targets.length && key!=='focusPack') {
      for(let j=0;j<7;j++) {
        const a=j*2.4,dx=Math.sin(a)*(24+j*3),h=y-9-(t*58+j*11)%70;
        if(key==='mendPack'||key==='purify') {
          rect(c,anchor+dx-1,h-4,3,9,col);rect(c,anchor+dx-4,h-1,9,3,col);
        } else pactStar(c,anchor+dx,h,2+wave*(j%3+2),col);
      }
    }
    c.restore();return;
  }
  const link=(u,v,bend,color)=>{
    c.beginPath();c.moveTo(u,cy);c.quadraticCurveTo((u+v)/2,cy-bend,v,cy);
    c.strokeStyle=color;c.lineWidth=2;c.stroke();
  };
  if(key==='possession') {
    // 契印沿弧線匯入主人，再將同步的力量送回場上的夥伴。
    pactSigil(c,x,y,65-26*ease,col,t);
    fx.xs.forEach((u,j)=>{
      const h=28+j%4*12,w=j%2?'#ffcc73':col;
      const orb=v=>[u+(x-u)*v,cy-6-Math.sin(v*Math.PI)*h];
      const link=phase=>1-Math.abs(2*Math.max(0,phase)-1);
      for(let i=0;i<6;i++) {
        const [dx,dy]=orb(link(t-i*.018));
        rect(c,dx,dy,3-i*.3,3-i*.3,w);
      }
      pactStar(c,...orb(link(t)),4+wave*3,w);
    });
    glow(c,x,cy,54*wave+1,'#fff6b2ac');
  } else if(key==='focusPack'||key==='bind'||key==='explode') {
    for(const v of targets) {
      if(key==='bind') pactSigil(c,v.x,v.y+23,30,col,-t);
      if(key==='explode') pactPortal(c,v.x,v.y,17+18*ease,t,col);
      if(key==='focusPack') link(x,v.x,55*wave,col);
    }
  } else if(key==='soulBurst'||key==='unite') {
    const united=key==='unite',size=united?84:62;
    pactPortal(c,x,cy-17,size*(.44+.56*ease),t,col);
    pactSigil(c,x,y,size*1.45*ease,col,-t);
    if(united) {
      for(const u of sites) link(u,x,75*wave,'#ffe199');
      pactWings(c,x,cy-20,t,col);
    } else {
      // 從參與爆發的出戰位置引出魂光，沿弧線匯進契印。
      for(const u of sites) {
        const v=Math.min(1,t*2.5),h=48+Math.abs(x-u)*.18;
        if(v<1) {
          link(u,x,h,col+'77');
          pactStar(c,u+(x-u)*v,cy-2*v*(1-v)*h,4+wave*3,'#ffe6ff');
        }
      }
      for(let j=0;j<7;j++) {
        const a=j*.898+t*3.2;
        pactGem(c,x+Math.cos(a)*59*ease,cy-17+Math.sin(a)*54*ease,10,col);
      }
    }
    for(const v of targets) {
      pactPillar(c,v.x,v.y+20,(united?170:112)*ease,united?23:14,col);
      pactRing(c,v.x,v.y,46*ease,.8,col+'bb',2);
    }
  } else if(key==='resonate') {
    for(const u of sites) {
      for(const d of [0,.17]) if(t>d) pactRing(c,u,cy,(t-d)*115,.46,col,2);
      pactSigil(c,u,y,27,col,t);
    }
  } else if(key==='blink'||key==='pullBack') {
    const origins=key==='blink'?[fx.from]:sites;
    for(const u of origins) {
      for(let j=0;j<3;j++) link(u,x,(j-1)*35*wave,j===1?'#ffffff':col);
      pactRing(c,u,cy,10+6*wave,2,col,2);
      pactStar(c,u+(x-u)*ease,cy,14,col);
    }
    pactRing(c,x,cy,12*ease,2.8,col,3);
  } else if(key==='summon'||key==='revive'||key==='remake') {
    for(const u of sites) {
      pactSigil(c,u,y,30*ease,col,t);
      if(key!=='summon') pactWings(c,u,cy-10,t,key==='remake'?'#ffe694':col);
      pactPillar(c,u,y,(key==='remake'?156:key==='revive'?111:75)*ease,19,col);
      if(key==='remake') pactGem(c,u,y-74*ease,15,'#fff19d');
    }
  } else if(key==='awaken'||key==='avatar'||key==='nourish') {
    if(key==='nourish') {
      link(x,chosen,62*wave,col);
      pactGem(c,x+(chosen-x)*t,cy-124*t*(1-t),11,col);
    } else {
      if(key==='avatar') pactPortal(c,chosen,y-37,51*ease,t,col);
      else pactWings(c,chosen,cy-12,t,col);
      pactPillar(c,chosen,y,132*ease,28,col);
      pactSigil(c,chosen,y,41,col,t);
    }
  } else if(key==='infuse'||key==='barrier'||key==='overload') {
    const r=14+32*open;
    if(key==='barrier') {
      for(let j=0;j<6;j++) {
        const a=Math.PI*j/3,b=a+Math.PI/3;
        pactRay(c,x+Math.sin(a)*r,cy+Math.cos(a)*r,x+Math.sin(b)*r,cy+Math.cos(b)*r,col,3);
      }
    } else for(let i=0;i<3;i++) {
      const a=t*6+i*2.094;
      pactRing(c,x,cy,r,1,col,3,a,1.36);
      const u=x+Math.cos(a)*r,h=cy+Math.sin(a)*r;
      if(key==='infuse') pactGem(c,u,h,9,col);
      else poly(c,[[u+6,h-21],[u-9,h+1],[u-2,h],[u-7,h+18],[u+9,h-6],[u+2,h-5]],'#fff9b7');
    }
  } else if(key==='imbue'||key==='ride') {
    for(let j=0;j<7;j++) {
      const a=j*.898+t*3;
      if(key==='ride') pactRing(c,x,y,(43+j*3)*open,1,pactSpectrum[j],3,Math.PI,Math.PI);
      else pactGem(c,x+Math.cos(a)*42,cy+Math.sin(a)*42,j===fx.id?17:7,pactSpectrum[j]);
    }
    if(key==='imbue') for(const u of sites) link(x,u,36,col);
  } else if(key==='sacrifice'||key==='convert') {
    for(let j=0;j<8;j++) {
      const a=j*Math.PI/4+t*3,r=48*(1-t);
      pactGem(c,x+Math.cos(a)*r,cy+Math.sin(a)*r,8,j%2?col:key==='convert'?'#65deff':'#ff8a85');
    }
    if(key==='sacrifice') pactRing(c,x,cy,48*(1-t),1,col,3);
    else pactPillar(c,x,y,78*ease,21,'#67caff');
  } else if(key==='rage'||key==='rallyPack'||key==='immortal') {
    for(const u of sites) {
      if(key==='immortal') pactRing(c,u,y-57-13*ease,22,.28,col,3);
      else if(key==='rage') for(const d of [-1,0,1]) {
        const v=u+d*10;
        poly(c,[[v-17,y],[v+14,y-76*ease],[v-8,y]],col);
      }
      else pactPillar(c,u,y,88*ease,16,col);
    }
    if(key==='rallyPack') pactWings(c,x,cy,t,col);
    if(key==='immortal') pactPortal(c,x,cy,42,t,col);
  } else if(key==='balance'||key==='mendPack') {
    for(const u of sites) {
      if(key==='balance') {
        link(x,u,42*wave,col);link(x,u,-39*wave,'#ffda83');
        pactGem(c,u,y-48,8,'#ffe796');
      } else pactRing(c,u,y-60*ease,23,.28,col,3);
    }
    pactSigil(c,x,y,37*ease,col,t);
  } else if(key==='purify'||key==='sanctum') {
    const r=(key==='sanctum'?182:93)*ease;
    pactSigil(c,x,y,r,col,t);
    pactRing(c,x,y,r,.66,col,2,Math.PI,Math.PI);
    if(key==='sanctum') for(const side of [-1,1]) {
      pactPillar(c,x+side*r*.78,y,122,15,col);
      pactGem(c,x+side*r*.78,y-98,17,col);
    }
  }
  c.restore();
}
