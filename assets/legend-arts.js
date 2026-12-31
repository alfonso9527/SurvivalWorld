import { artEase, legendSprite, legendRing, legendSpire, legendDial, legendBurst } from './legend-brush.js';
import { glow, rect, poly, fade } from './paint.js';
import { regentPortrait } from './reaper-regalia.js';
import { seatSprite } from './court-sheet.js';
import { endTiming } from '../src/blade-end.js';
import { sunArc } from '../src/bow-sun.js';
import { listTiming } from '../src/death-list.js';
import { godFire } from './divine-ink.js';
import { sageFinisher } from '../src/wukong-data.js';

const nightGold='#ffcb63',frostLight='#67ecff',spiritMint='#6effc7';
function streakSky(c,x,y,r,t,ink,count,reverse=false){
  for(let i=0;i<count;i++){
    const a=2.4*i+t*.13,k=(t+i*.618)%1;
    const d=r*(reverse?1-k:k);
    c.save();c.globalAlpha*=Math.sin(k*Math.PI);
    legendSpire(c,x+Math.cos(a)*d,y+Math.sin(a)*d*.65,a+(reverse?Math.PI:0),10+i%6*6,1+i%2,ink);
    c.restore();
  }
}
// 終焉：五卷期間分針逆行，萬刃後鐘輪向刀鞘收束，結算瞬間破裂。
export function frozenHours(c,p,q,cam,w,col){
  const t=q.age,cut=t-endTiming.impact,returning=artEase((t-endTiming.sheathe)/.6);
  const cx=cam+w/2,x=cx+(p.x-cx)*returning,y=182+(p.y-195)*returning;
  const r=Math.min(w*.33,113)*(1-.89*returning);
  c.save();c.globalAlpha*=artEase(t/.21)*artEase((endTiming.done-t)/.26);
  if(cut<0){
    glow(c,x,y,r*1.7,'#0e297be0');
    legendDial(c,x,y,r,-t*.24,12,col);
    c.save();c.translate(x,y);
    for(let j=0;j<60;j++){
      c.rotate(Math.PI/30);
      const k=j%5===0;
      rect(c,-1,-r*.81,2,k?9:3,k?nightGold:'#a6dbff9a');
    }
    for(const [a,d] of [[-t*.56,.57],[-t*2.7,.78]]){
      legendSpire(c,0,0,a,r*d,4,nightGold);
      legendSpire(c,0,0,a+Math.PI,r*.17,2,col);
    }
    legendRing(c,6,nightGold,2);c.restore();
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7-t*.55;
      const d=r*1.23;
      c.save();c.translate(x+Math.cos(a)*d,y+Math.sin(a)*d);c.rotate(a+Math.PI);
      legendSpire(c,-11,0,0,35,3,col);rect(c,-10,-6,2,12,nightGold);rect(c,-20,-1,10,2,nightGold);c.restore();
    }
    if(t>endTiming.storm)streakSky(c,x,y,180,t*1.8,col,23,true);
  }else{
    const f=cut/(endTiming.done-endTiming.impact);
    legendBurst(c,x,y,f,170,nightGold,.65);
    for(let i=0;i<16;i++){
      const a=i*.393+f*.55,d=22+f*(95+i%4*32);
      const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d;
      legendSpire(c,u,v,a+.47,37,6,i%2?col:nightGold);
    }
  }
  c.restore();
}
// 冥門開啟後，巨王在門後現身，五波軍團出擊依序點亮封印。
export function abyssPalace(c,x,y,age){
  const open=artEase((age-.33)/1.02)*(1-artEase((age-3.1)/.52));
  const strike=age-3.62,h=212+12*artEase(age/.6),cy=y-h/2;
  c.save();c.globalAlpha*=artEase(age/.32)*artEase((4.5-age)/.58);
  glow(c,x,cy,215,'#1635b6d9');
  legendDial(c,x,cy,108,-age*.34,14,frostLight);
  // 以拱形遮罩讓門縫從中央展開。門楣骷髏、塔尖及兩側火炬留在原位。
  legendSprite(c,3,x,cy,h);
  if(open>0){
    const r=h*.19,top=cy+h*.019,bottom=cy+h*.38;
    c.save();c.beginPath();c.arc(x,top,r,Math.PI,Math.PI*2);
    c.lineTo(x+r,bottom);c.lineTo(x-r,bottom);c.closePath();c.clip();
    const half=r*open;
    rect(c,x-half,top-r,half*2,bottom-top+r,'#030b25');
    glow(c,x,top,58,'#2d74edbc');
    for(const side of [-1,1])rect(c,x+half*side,top-r,2,bottom-top+r,frostLight);
    c.restore();
    c.save();c.globalAlpha*=open;
    c.translate(x,cy-11+29*(1-open));c.scale(.7,.7);
    regentPortrait(c,age,open);c.restore();
  }
  for(let j=0;j<5;j++){
    const lit=age>=1.42+j*.37;
    const dx=(j-2)*27;
    glow(c,x+dx,y-10,13,lit?'#52fafa':'#161046');
    legendSpire(c,x+dx,y-4,-Math.PI/2,lit?21:10,4,lit?frostLight:'#6873aa');
  }
  for(const side of [-1,1]){
    const u=x+side*h*.34;
    glow(c,u,cy-2,19+Math.sin(age*12)*4,'#2893ffbe');
    for(let i=0;i<8;i++)rect(c,u+9*Math.sin(i*5+age*3),cy-((i*8+age*51)%61),2,5,frostLight);
  }
  streakSky(c,x,cy,199,age*1.3,frostLight,37,true);
  if(age>2.84){
    const v=artEase((age-2.84)/.57),fall=artEase((age-3.44)/.18);
    c.save();c.translate(x,y-182+fall*144);c.rotate(Math.PI);
    c.globalAlpha*=v*(1-artEase(strike/.41));
    glow(c,0,-54,38,'#42b8ffae',2);
    seatSprite(c,3,0,-111,72,153);c.restore();
  }
  legendBurst(c,x,y-22,strike/.72,236,frostLight,.42);
  c.restore();
}
export function solarCrest(c,p,s,cam,w){
  const t=s.age,{draw,flight,count,interval}=sunArc,final=draw+flight+(count-1)*interval;
  const end=t-final,aim=artEase(t/draw),x=p.x-p.dir*62,y=p.y-111-19*aim;
  c.save();c.globalAlpha*=artEase(t/.26)*artEase((final+.51-t)/.45);
  fade(c,cam,-24,w,338,'#190c38d4','#8a381aac');
  glow(c,x,y,162,'#ff9521eb');
  legendDial(c,x,y,80+8*aim,t*.55,9,nightGold);
  const flap=3*Math.sin(t*5),size=152+42*aim;
  legendSprite(c,0,x,y+flap,size);
  for(let i=0;i<count;i++){
    const a=-Math.PI*.93+i*.337,q=(t-draw-i*interval)/flight;
    if(q>1)continue;
    const r=103-28*artEase(q);
    const xx=x+r*Math.cos(a),yy=y+Math.sin(a)*65;
    glow(c,xx,yy,15,'#ff7916');
    legendSpire(c,xx-4,yy,0,12,5,nightGold);
  }
  streakSky(c,x,y,161,t,nightGold,23,true);
  if(end>=0)for(const pt of s.points.slice(0,8)){
    legendBurst(c,pt.x,pt.y-34,end/.56,102,nightGold,.74);
  }
  c.restore();
}
export function ravenJudgment(c,cam,w,q){
  const t=q.age,wait=artEase((t-listTiming.assault)/.42),cut=t-listTiming.impact;
  const x=cam+w*.5,y=139+21*wait+4*Math.sin(t*4);
  c.save();c.globalAlpha*=artEase(t/.5)*artEase((listTiming.end-t)/.35);
  for(const side of [-1,1]){
    const u=x+side*(Math.min(153,w*.28)-wait*19);
    glow(c,u,y+4,114,'#99114abb');
    c.save();c.globalAlpha*=.79;
    legendSprite(c,2,u,y,126+wait*35);c.restore();
    for(let j=0;j<7;j++){
      const k=(j*.143+t*.61)%1,d=side*(28+22*Math.sin(3*k+j));
      legendSpire(c,u+d,y+k*123,Math.PI*.62,13,3,'#c83e91');
    }
  }
  for(const o of q.targets.slice(0,8)){
    const u=o.x,v=o.y-28;
    if(wait && cut<0){
      const r=20+Math.max(0,-cut)*12;
      legendDial(c,u,v,r,-t*1.8,6,'#ff3873',.62);
      for(let j=0;j<3;j++){
        const a=t*1.6+j*2.094;
        legendSpire(c,u+r*Math.cos(a),v+r*Math.sin(a),a+Math.PI,18,4,'#ff4179');
      }
    }
    legendBurst(c,u,v,cut/.44,94,'#ff236c');
  }
  if(cut>=0)for(const a of [-.45,.45]){
    const d=w*.68;
    legendSpire(c,x-d*Math.cos(a),199-d*Math.sin(a),a,d*2,13,'#ff1e56');
  }
  c.restore();
}
// 血月十二次心跳逐段展開翼骨，第十三拍用原本的響指時刻驅動崩解。
export function lunarCrown(c,m,q,frame,r){
  const beat=m.beat,pulse=1-artEase((q.t-m.beatTime)/.2),out=artEase(q.after/.5);
  const scale=artEase(q.age/.6)*(frame.compact?.8:1);
  c.save();c.scale(scale,scale);
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(r*.62,0);
    c.rotate(-.06-pulse*.09+Math.sin(q.age*3)*.055-out*.4);
    c.globalAlpha*=1-out;
    const span=74+beat*1.9;
    for(let j=0;j<6;j++){
      const a=-1+j*.235;
      const dx=span*Math.cos(a),dy=span*Math.sin(a),lit=j*2+(side>0?2:1)<=beat;
      poly(c,[[0,0],[dx,dy],[dx-10,dy+13],[dx+1,dy+32],[10,22]],'#300421');
      poly(c,[[1,2],[dx-1,dy+2],[dx-12,dy+15],[dx-9,dy+19],[10,18]],lit?'#a30635':'#5b092e');
      legendSpire(c,0,0,a,span,2,lit?'#ff9e5c':'#a73a54');
      if(lit)glow(c,dx,dy,9+pulse*5,'#ff2057b8');
    }
    c.restore();
  }
  for(let j=-3;j<=3;j++){
    const a=-1.57+j*.3;
    legendSpire(c,r*Math.cos(a),r*Math.sin(a),a,(j%2?23:34)+pulse*6,5,nightGold);
  }
  if(q.burst){
    legendBurst(c,0,0,q.after/.64,196,'#ff2759');
    for(let j=0;j<26;j++){
      const a=j*2.4,d=(r+out*(97+j%5*23));
      legendSpire(c,d*Math.cos(a),d*Math.sin(a),a+.12,22,4,j%3?'#ff1749':nightGold);
    }
  }
  c.restore();
}
// 萬靈歸一由龍口放出契約星核，神域和附生則收回召喚師身上。
export function pactManifest(c,fx){
  const {key,age,life,x,y}=fx,t=age/life;
  const united=key==='unite',burst=key==='soulBurst',avatar=key==='avatar';
  const col=burst?'#d890ff':united || key==='sanctum'?nightGold:spiritMint;
  const u=avatar?fx.chosen:x,v=y-128-18*artEase(t*3);
  const open=artEase(t*4),release=artEase((t-.39)/.33);
  c.save();c.globalAlpha*=open*artEase((1-t)*4);
  glow(c,u,v,162,'#081336f2');
  legendDial(c,u,v,63+open*16,-t*1.6,12,col);
  legendDial(c,u,v,59,t*2.4,7,spiritMint);
  for(let i=0;i<11;i++){
    const a=i*2.4+t*3,d=(112-74*open)+(i%3)*13;
    const dx=Math.cos(a)*d,dy=Math.sin(a)*d;
    legendSpire(c,u+dx,v+dy,a+1.57,18,3,col);
  }
  if(!avatar && !burst)legendSprite(c,1,u,v-13+9*release,114+37*open);
  else streakSky(c,u,v,145,t*2,col,27,true);
  const cy=v+19,sites=united || burst?fx.targets?.slice(0,8):null;
  glow(c,u,cy,19+22*(1-release),col);
  for(const o of sites?.length?sites:[{x:u,y:y-21}]){
    const dx=o.x-u,dy=o.y-cy;
    const tipX=u+release*dx,tipY=cy+release*dy-17*Math.sin(release*Math.PI);
    if(t>.39){
      const k=Math.max(0,release-.28);
      legendSpire(c,u+k*dx,cy+k*dy-17*Math.sin(k*Math.PI),Math.atan2(dy,dx),
        Math.hypot(dx,dy)*(release-k),6,col);
      glow(c,tipX,tipY,20,col);
    }
    legendBurst(c,o.x,o.y,(t-.66)/.34,78,col,.7);
  }
  c.restore();
}
// 各神技的重擊取自招式本身，天罰與九天神火為多波，收刀和落斧則只震一次。
export function heavenStage(c,v,t){
  const {x,y,key,weapon}=v;
  const mark={gdGiant:sageFinisher,gdRay:.25,gdDuel:.62,gdLotus:.81,gdEnd:.5}[key];
  if(mark===undefined)return;
  const col=godFire[weapon][1],hit=t-mark,q=artEase(t/mark);
  c.save();c.globalAlpha*=artEase(t/.15)*artEase((v.life-t)/.34);
  glow(c,x,y-97,208,'#090827db');
  legendDial(c,x,y-4,56+q*93,t*1.9,12,col,.2);
  if(key==='gdGiant'){
    for(let j=-6;j<=6;j++){
      const dx=j*21*(1-q*.85);
      legendSpire(c,x+dx,y-228+13*Math.abs(j),Math.PI/2,60+125*q,3,nightGold);
    }
  }else if(key==='gdRay'){
    for(let i=-2;i<=2;i++){
      const dx=i*58,dy=Math.abs(i)*17;
      legendDial(c,x+dx,y-184+dy,20,t*4+i,6,col,.43);
      if(hit>0)legendSpire(c,x+dx,y-184+dy,Math.atan2(159-dy,-dx),Math.hypot(dx,159-dy),6,col);
    }
  }else if(key==='gdLotus'){
    for(let j=-4;j<=4;j++){
      const a=-1.57+j*.315*(.53+.47*q);
      const r=75+66*q;
      legendSpire(c,x,y-7,a,r,19,j%2?'#ff4135':'#ff8a39');
      legendSpire(c,x,y-8,a,r*.8,8,nightGold);
    }
  }else if(key==='gdDuel'){
    for(let j=0;j<22;j++){
      const a=j*2.4+t*3,r=150-105*q;
      legendSpire(c,x+r*Math.cos(a),y-80+r*Math.sin(a)*.69,a+1.7,48,3,col);
    }
    if(hit>=0)legendSpire(c,x-260,y-25,-.21,550,10,spiritMint);
  }else{
    for(let j=-4;j<=4;j++){
      const d=j*31,dx=d*(.4+.6*q);
      legendSpire(c,x+dx,y-247,Math.PI*.5,32+q*172-Math.abs(d)*.4,5,j%2?col:nightGold);
      if(hit>=0)legendSpire(c,x+dx,y,-1.57+j*.12,23+56*Math.sin(q+j)**2,11,col);
    }
  }
  legendBurst(c,x,y-27,hit/.49,172,col,.56);
  c.restore();
}
