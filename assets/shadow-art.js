import { ravenJudgment } from './legend-arts.js';
import { edgeRibbon } from './attack-motion.js';
import { rect, poly, line, glow, textAt, surface, seed } from './paint.js';
import { readShadows, shadeCount } from '../src/assassin-state.js';
import { shadePosition } from '../src/assassin-combat.js';
import { listTiming } from '../src/death-list.js';

// 兩把匕首分別前握與反握，保留紙娃娃手套、衣裝和頭部。以攻擊剩餘秒數交替揮刃。
function nightKnife(c,x,y,angle,red,hand) {
  c.save();c.translate(x,y);c.rotate(angle);
  const tint=red?'#ff547f':'#be94ff';
  rect(c,-6,-2,11,5,'#100f2b');rect(c,-5,-1,8,2,'#994468');
  rect(c,2,-5,3,10,'#312048');rect(c,3,-4,1,8,'#ffcd70');
  poly(c,[[5,-3],[17,-2],[23,-6],[19,0],[11,4],[5,3]],'#251839');
  poly(c,[[5,-2],[18,-1],[22,-5],[18,0],[10,3],[5,2]],tint);
  line(c,6,2,17,0,'#ffeaff');line(c,17,0,21,-4,'#fff');
  rect(c,7,-1,6,1,'#824aa8');rect(c,-6,-1,2,2,tint);
  hand?.(0,0);c.restore();
}
export function twinKnives(c,p,t,hand,phase=1-Math.min(1,p.swing/.17)) {
  const q=readShadows(p.assassin)?.list;
  if(!q && !p.swing && p.gesture?.kind==='shade')phase=p.gesture.q;
  const swing=1-phase,cut=Math.sin(Math.PI*phase**.8),beat=p.combo?1:-1;
  const cross=q && q.age>=listTiming.impact-.38;
  const flick=q?.paid?Math.min(1,(q.age-listTiming.impact)*3):0;
  const left=cross?-5-8*flick:-9+cut*21,right=cross?5+8*flick:10+cut*9;
  if(!cross && (p.swing || p.gesture?.kind==='shade')){
    for(const s of [-1,1]){
      c.save();c.globalAlpha*=cut;
      edgeRibbon(c,f=>{
        const q=Math.min(1,Math.max(0,phase*1.75-(1-f)*.65-(s<0?.13:0)));
        const x=9+36*Math.sin(q*Math.PI*.82);
        return [x,-15+beat*s*(q-.5)*45,1,-s*beat*.37];
      },s<0?'#cd9bff':'#ff4a7d',6);
      c.restore();
    }
  }
  for(const side of [-1,1]) {
    const x=side<0?left:right,y=-13+(cross?0:Math.round(beat*side*cut*6+Math.sin(t*5)*1.3));
    const angle=cross?(side<0?-.69-flick*2.1:3.85+flick*2.1):side<0?3.48+cut*2.85-beat*cut*(phase-.42)*2:.48+beat*(swing*1.65-cut*1.8);
    line(c,side*5,-18,x,y,'#1a1233',4);line(c,side*5,-18,x,y,'#a673d8',2);
    nightKnife(c,x,y,angle,side>0,hand);
  }
  if(cross && flick>0) for(let j=0;j<10;j++){
    const x=(j%2?1:-1)*(18+flick*(j+15)),y=-19+flick*(j%4)*6;
    rect(c,x,y,2,1,'#ff497c');
  }
}
// 影衛的兜帽、眼縫、肩甲與束帶。奔掠姿勢、披巾與武器獨立運動。
let shadeSprite,scarletMoon;
function shadePortrait() {
  if(shadeSprite) return shadeSprite;
  const c=surface(23,31),colors={k:'#0d0920',v:'#341c5d',b:'#563090',p:'#9363e6',w:'#eadaff',r:'#fc326b',s:'#830f4d'};
  const rows=[
    '         kkkkk','       kkvvbbbkk','     kkvvbbbpppbk','    kvvbbppbbvbbpk',
    '   kvvbppbvkkkvvbpk','  kvvbpvvkkvvvkkvbp','  kvbpvkkvbbbbbvkkpk',
    ' kvbpvkvvbbpppbbbvkk',' kvpbkvbbppwwwpppbvk',' kvbkkpppkkkbbkkkppk',
    ' kbbvkkkkrwkkkkkrwkk','  kvvbkkkrrrkkkrrrkk','  kvvbvkkkkskkkskkk',
    '   kbbvvkkkvvvvvkk','    kvppvvkkvvvkk','    kssrrsssssssskk',
    '   kbsrrrkkkkssrrrsk','  kppbbvvsrrrrsskvbk',' kbpvkkvvvvsrsvvbppk',
    ' kvvk kbbvvkkvvbkvvk',' kkk  kvpbbvvbbvk kk','     kkkvvpbbpvvk',
    '     ksrssswwsrsk','    kvbbvkkkkvbvvk','   kvbpvk    kvbvk',
    '   kbbvk      kvbvk','  kkbbk       kvvvk','  kvvkk       kbbvkk',
    '  kppbk        kpppbk','  kkkkk        kkkkkk'];
  rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(colors[v]) rect(c,x,y,1,1,colors[v]);}));
  shadeSprite=c.canvas;return shadeSprite;
}
function drawShade(c,x,y,dir,t,opacity,attack) {
  const phase=Math.sin(t*15);
  c.save();c.globalAlpha*=opacity;c.translate(Math.round(x),Math.round(y));c.scale(dir,1);
  for(let j=0;j<2;j++) {
    const dy=Math.sin(t*8+j)*3;
    poly(c,[[-5,-15],[-18,-20+dy+j*4],[-28,-18+j*6],[-19,-17+dy+j*5],[-7,-12]],j?'#98154f':'#ec346e');
  }
  c.drawImage(shadePortrait(),-12,-30);
  nightKnife(c,-7,-10,3.5+phase*.23,false);
  nightKnife(c,9,-11,attack?phase*1.4:-.32,true);
  c.restore();
}
function bloodMoonSprite() {
  if(scarletMoon) return scarletMoon;
  const c=surface(104,104),rng=seed(131);
  for(let y=-50;y<=50;y++) for(let x=-50;x<=50;x++) {
    const r=Math.hypot(x,y);
    if(r>50) continue;
    const band=Math.cos(x*.21+y*.09)*.14+Math.sin(y*.43-x*.06)*.1;
    const v=(x-y)/156+band+rng()*.24;
    const color=r>49?'#ffaf95':r>47?'#fc617c':v>.48?'#ff6172':v>.22?'#ec365c':v>0?'#c5174a':v>-.2?'#941741':'#731438';
    rect(c,x+52,y+52,1,1,color);
  }
  for(let j=0;j<27;j++) {
    const x=3+rng()*86,y=4+rng()*93;
    if(Math.hypot(x-52,y-52)>39) continue;
    const r=1+rng()*5;
    for(let i=-r;i<=r;i++) rect(c,x-Math.sqrt(r*r-i*i),y+i,Math.sqrt(r*r-i*i)*2,1,'#64153f4f');
    line(c,x-1,y+r,x+2,y+r,'#ff999451');
  }
  scarletMoon=c.canvas;return scarletMoon;
}
function ravenFeather(c,x,y,angle) {
  c.save();c.translate(x,y);c.rotate(angle);
  poly(c,[[0,0],[-4,-6],[-3,-12],[0,-14],[-3,-13],[0,-19],[3,-12],[2,-5]],'#120e2c');
  line(c,0,1,0,-15,'#8352ae');line(c,1,-9,3,-12,'#cb7be5');c.restore();
}
export function shadowBack(c,p,cam,w,t,visible) {
  const m=readShadows(p.assassin);
  if(!m) return;
  const b=m.buff,q=m.list,x=cam+w/2;
  if(q || b.nightFall || b.nightRealm || b.bloodZone) {
    c.save();
    if(q) c.globalAlpha=Math.min(1,q.age*4,(listTiming.end-q.age)*3);
    rect(c,cam-200,-200,w+400,630,q?'#080418dc':b.bloodZone?'#67052459':'#1407378f');
    glow(c,x,118,138,q?'#c50c5099':'#971b7744');
    if(q || b.nightRealm) {
      c.drawImage(bloodMoonSprite(),Math.round(x)-52,64);
      for(let j=0;j<13;j++) {
        const cx=x-155+(t*12+j*63)%300,cy=83+(j*29)%92;
        rect(c,cx-35,cy,44+j*3,1+j%4,'#180e30ac');
      }
    }
    for(let j=0;j<31;j++) {
      const xx=cam+((j*67+t*29)%w),yy=((j*41+16*t)%300);
      if(j%4===0) ravenFeather(c,xx,yy,Math.sin(j+t)*1.1);
      else rect(c,xx,yy,2,1,'#ed4c7b');
    }
    c.restore();
  }
  if(q)ravenJudgment(c,cam,w,q);
  if(q && q.age<listTiming.assault) {
    for(const o of q.targets) if(visible(o)) for(let j=0;j<10;j++) {
      const a=j*Math.PI*.2+q.age*1.53,attack=q.age>listTiming.reveal;
      const r=attack?67+24*Math.cos(j*13+q.age*19):120-70*q.age;
      const dx=r*Math.cos(a);
      drawShade(c,o.x+dx,o.y-36+Math.sin(a)*r*.48,dx<0?1:-1,t+j,.82,attack);
    }
  } else if(!q) {
    for(let j=shadeCount(m)-1;j>=0;j--) {
      const pos=shadePosition(p,m,j);
      if(!visible(pos)) continue;
      drawShade(c,pos.x,pos.y,pos.x<(b.encircle?m.focus.x:p.x)?1:-1,t+j,.78,!!(p.swing || b.encircle));
    }
  }
  if(b.reaperForm || b.mergeShades || b.killGuard) {
    glow(c,p.x,p.y-21,48,b.killGuard?'#ffd288b3':'#d83cddaf');
    for(let j=0;j<6;j++) ravenFeather(c,p.x+Math.cos(t*3+j)*26,p.y-8-(j*13+t*41)%54,Math.sin(j+t));
  }
}
function skullRune(c,x,y) {
  glow(c,x,y,17,'#fd144fb5');
  for(const d of [-1,1]) {
    line(c,x+4*d,y-4,x+9*d,y-9,'#ff5473',2);
    line(c,x+4*d,y-2,x+10*d,y-5,'#cb2155',2);
  }
  rect(c,x-5,y-6,11,9,'#fd4b6f');rect(c,x-6,y-4,13,5,'#ff7692');
  rect(c,x-3,y+3,7,3,'#ff4067');rect(c,x-3,y-6,7,2,'#ffc3bf');
  for(const d of [-1,1]) {
    rect(c,x+(d<0?-5:2),y-2,4,3,'#190920');rect(c,x+d,y+4,1,2,'#3f0e30');
  }
}
export function shadowFront(c,p,t,visible) {
  const m=readShadows(p.assassin);
  if(!m) return;
  for(const v of m.trails) {
    c.save();c.globalAlpha*=v.left/.28;
    if(v.kind==='step') {
      drawShade(c,v.x,v.y,v.to>v.x?1:-1,t,.75,true);
      for(let j=0;j<4;j++) line(c,v.x,v.y-8-7*j,v.to,v.ty-18-j*2,j%2?'#ff4674':'#9b64db',1);
    } else if(visible({x:v.to})) {
      const n=Math.min(v.n,5),red=v.kind==='back' || v.kind==='list';
      for(let j=0;j<n;j++) {
        const a=j*1.92+(red?.64:-.5)+v.left*2,dx=Math.cos(a)*(27+j*6),dy=Math.sin(a)*23;
        poly(c,[[v.to-dx,v.ty-dy],[v.to-3,v.ty+2],[v.to+dx,v.ty+dy],[v.to+2,v.ty-4]],red?'#ff226eaa':'#924affc7');
        line(c,v.to-dx*.85,v.ty-dy*.85,v.to+dx,v.ty+dy,'#fff2ed');
      }
    }
    c.restore();
  }
  for(const [o,tag] of m.marks) if(o.hp>0 && visible(o) && (tag.count || tag.timer || tag.curse || m.list)) {
    const y=o.y-(o.big?102:63);
    if(m.list) skullRune(c,o.x,y-10);
    const str=(tag.timer?Math.ceil(tag.timer)+'秒 ':'')+(tag.curse?'咒 ':'')+'◆ '+tag.count;
    const width=11+str.length*6;
    rect(c,o.x-width/2,y,width,13,'#130720dc');textAt(c,str,o.x,y+7,9,'#ff8ea9');
  }
  if(m.shield) {
    c.save();c.strokeStyle='#fb477b';c.lineWidth=2;
    c.beginPath();c.ellipse(p.x,p.y-21,22,28,0,0,Math.PI*2);c.stroke();c.restore();
  }
}
export function shadowCaption(c,p,w) {
  const m=readShadows(p.assassin),q=m?.list;
  if(!q) return;
  const x=w/2,t=listTiming;
  const countdown=q.age>=t.assault && q.age<t.impact;
  const top=countdown?Math.ceil(t.impact-q.age):q.paid?'處　決':'死 亡 名 單';
  const sub=countdown?'死 亡 倒 數':q.paid?'印 記 引 爆':q.targets.length+' 體鎖定　·　'+(q.wave*40)+' 斬';
  if(q.paid) rect(c,0,0,w,360,'#f7103c2b');
  const y=137;
  glow(c,x,y,61,'#210619dc');
  textAt(c,top,x+1,y+1,countdown?32:15,'#1d0519');textAt(c,top,x,y,countdown?32:15,'#fff3e1');
  rect(c,x-53,y+18,106,16,'#18071cd9');
  textAt(c,sub,x,y+26,10,'#ffadbe');
  rect(c,x-52,y+34,104*Math.min(1,q.age/t.impact),2,'#ff3661');
}
