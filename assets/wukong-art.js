import { divineSheet } from './divine-sheet.js';
import { glow, rect, poly, textAt, surface } from './paint.js';
import { inkBurst, inkBeam, inkCrater, inkStar, inkStroke, inkSweep, godFire, godClamp, godOut } from './divine-ink.js';
import { deityDoll, godArm } from './divine-doll.js';
import { heavenEye } from './divine-finish.js';
import { staffFall, sageFocus } from '../src/wukong-data.js';

const sageGold=godFire.wukong,seaJade=['#045278','#22dfe0','#ddffff'];
// 由本作悟空紙娃娃預繪棍法格。遠處分身用同一批格子，避免逐幀重算七十二套骨架。
const sageFrames=new Map();
function sageFrame(form,index,action) {
  if(typeof document==='undefined') return null;
  const key=(form*2+Number(action))*12+index+(divineSheet()?100:0);
  if(!sageFrames.has(key)) {
    const g=surface(192,144),t=index/12;
    g.translate(96,108);
    const actions=action?[{at:0,life:1,basic:true,combo:0,period:1}]:[];
    deityDoll(g,'wukong',t,{actions,t,sage:form},Math.sin(t*Math.PI*2)*.6);
    sageFrames.set(key,g.canvas);
  }
  return sageFrames.get(key);
}
export function sageArmy(c,p,m,field,t) {
  const a=p.divine,v=a.wu;
  if(!v || !m.sage || !v.count) return;
  const foes=field.enemies.filter(o=>o.hp>0),n=v.count;
  const hit=godClamp((m.t-(m.volley??-10))/.38),slam=Math.sin(Math.PI*hit);
  const gather=godClamp(((m.gather||0)-m.t)*3);
  const last=m.actions.findLast(o=>o.key==='gdGiant');
  const final=last && m.t-last.at;
  for(let i=n-1;i>=0;i--) {
    const sign=i%2===0?-1:1,row=Math.floor(i/12),slot=Math.floor(i%12/2);
    const phase=slot*.54+row*.7+t*2.7,foe=foes.length?foes[Math.floor(i/2)%foes.length]:null;
    const x=foe?.x??p.x,y=foe?.y??p.y;
    const depth=row/5,k=(.43-.14*depth)*(1-.33*gather);
    const approach=slam*(.65-.25*depth);
    const reach=56+slot*(29-6*depth)+row*6;
    let dx=x+sign*(reach*(1-approach)+Math.cos(phase)*2);
    let dy=y-5-row*35-slot*3+Math.sin(phase)*2-slam*(5+slot*6);
    if(last) {
      const f=godClamp((final-.38)/.4);
      if(final>.8 && final<1.05) continue;
      const move=final<1.05?f:1-godOut((final-1.05)*4);
      dx+=(last.x-dx)*move;dy+=(last.y-178-dy)*move;
    }
    c.save();c.translate(dx,dy);c.scale(-sign*k,k);
    const nearHero=Math.abs(dx-p.x)<64 && Math.abs(dy-p.y)<80;
    c.globalAlpha*=(.79-.54*depth)*(foe?1:.55)*(1-.55*gather)*(nearHero?.33:1);
    // 前鋒展開多臂，後隊收棍列陣，在狹窄畫面保留臉與頭冠的輪廓。
    const pic=sageFrame(i<2 || slam>.35?m.sage:1,Math.floor((hit<1?hit*11:t*8+i*3)%12),hit<1);
    if(pic) c.drawImage(pic,-96,-108);
    else if(i<4) deityDoll(c,'wukong',t,m);
    if(slam>.35 && i<8) inkSweep(c,5,-25,49,-2.5+hit*2,2.7,4,sageGold,0,.54);
    c.restore();
  }
}
function tideGate(c,x,y,t,r,ratio) {
  c.save();c.translate(x,y);c.scale(1,ratio);c.rotate(t);
  for(let j=0;j<3;j++) {
    c.strokeStyle=['#ffbd56','#fcffdc','#41e7d7'][j];c.lineWidth=j===1?1.2:2;
    c.beginPath();c.arc(0,0,r*(1-.105*j),0,2*Math.PI);c.stroke();
  }
  for(let j=0;j<16;j++) {
    c.rotate(Math.PI/8);
    poly(c,[[-4,-r],[0,-r-(j%2?6:13)],[4,-r],[0,-r+6]],j%2?'#60e2dc':'#ffdf79');
    for(let h=0;h<3;h++) rect(c,-3,-r*.74+h*3,(j>>h)&1?3:7,1.6,'#fff2ac');
  }
  c.restore();
}
// 赤鐵立柱、鎏金箍節、青綠海紋。地面衝擊與命中共用同一個落點及時間。
function seaNeedle(c,h) {
  const body=['#340e20','#792037','#a32725','#de3e23','#ff9940','#f65726','#b92426','#68122b','#380e24'];
  for(let j=0;j<body.length;j++) rect(c,j*4-18,-h,4,h,body[j]);
  for(let j=0;j<6;j++) {
    const a=-67-j*26;
    for(const d of [-1,1]) inkStroke(c,[[d*13,a-17],[d*6,a-11],[d*8,a-5],[0,a+1]],'#fca43c',1);
  }
  for(const q of [0,-h+53]) {
    rect(c,-21,q-56,42,56,'#512221');
    for(let j=0;j<7;j++) rect(c,-19+j*5.5,q-55,6,54,['#784123','#e39127','#ffcd42','#fff6a6','#ffc33a','#cd651a','#783324'][j]);
    for(const z of [-54,-49,-41,-16,-8,-4]) {
      rect(c,-23,q+z,46,5,'#8c4618');rect(c,-22,q+z,44,2,'#ffe895');
    }
    rect(c,-20,q-37,40,20,'#15595c');
    for(let j=-1;j<=1;j++) {
      const x=j*14;
      poly(c,[[x-7,q-27],[x,q-36],[x+7,q-27],[x,q-18]],'#fbcb55');
      poly(c,[[x-4,q-27],[x,q-32],[x+4,q-27],[x,q-22]],'#0d686e');
      rect(c,x-1,q-29,2,4,'#c4ffee');
    }
  }
  rect(c,-9,-164,18,76,'#541a19');rect(c,-8,-163,16,74,'#7e2720');
  [...'定海神針'].forEach((ch,i)=>textAt(c,ch,0,-153+18*i,14,'#ffe481'));
}
export function sageStaff(c,m) {
  const v=m.pillar;
  if(!v) return;
  const age=m.t-v.at,q=age-staffFall,end=v.hold+.26;
  if(q>=end) return;
  const {x,y}=v,f=godClamp((end-q)/.26),fall=godClamp((age-.13)/(staffFall-.13));
  c.save();c.globalAlpha*=f;
  if(q<.45) {
    const k=godOut(age*9);
    glow(c,x,y-180,135,'#0bd8e5ac',.46);
    tideGate(c,x,y-179,age*3,Math.max(1,83*k),.35);
    for(let i=0;i<16;i++) {
      const dx=101*Math.sin(i*2.4);
      inkBeam(c,x+dx,y-238+(i%5)*23,x+dx*.16,y-170,2,seaJade);
    }
  }
  if(age<.22) {
    const k=age/.22,n=v.form===3?2:0;
    for(let j=-n;j<=n;j++) godArm(c,'wukong',k*6.28+j*.14,v.origin+(x-v.origin)*k+31*j*(1-k),y-36-235*k,.6,true);
  }
  glow(c,x,y-7,101,'#38ead18c',.34);
  tideGate(c,x,y-2,m.t*1.7,48+10*v.form,.24);
  const drop=248*(1-fall**3);
  c.save();c.translate(x,y-drop-78*(1-f));c.scale(.75+.085*v.form,1);
  glow(c,0,-102,51,'#ffd569c0',3.3);
  seaNeedle(c,240);
  c.restore();
  if(q>=0 && q<.86) {
    const u=godOut(q/.8);
    inkCrater(c,x,y,q/.86,sageGold,1.44);
    inkBurst(c,x,y-6,q/.63,sageGold,1.8,24);
    for(const dir of [-1,1]) {
      c.save();c.translate(x,y);c.scale(dir,1);c.globalAlpha*=1-q/.86;
      const s=238*u;
      for(let j=0;j<3;j++) {
        const xx=s*(1-j*.22);
        inkSweep(c,xx,-13,32-j*5,-2.5+u*.9,4,6,seaJade,.3,1.45);
        inkBeam(c,0,0,xx,-4-j*6,6-j,seaJade);
      }
      c.restore();
    }
  }
  c.restore();
}
export function sageAura(c,p,m,t) {
  if(m.sage!==3) return;
  const n=sageFocus(p.divine),x=p.x,y=p.y;
  if(n>=10000) {
    rect(c,x-900,y-500,1800,600,'#ffac3135');
    for(let i=-6;i<=6;i++) inkBeam(c,x+i*53,y-310,x+i*42,y,3,sageGold);
  }
  if(n>=3000) heavenEye(c,x,y-181,43,t);
  if(n>=1000) tideGate(c,x,y-36,t*.6,48,1);
  if(n>=500) for(const dir of [1,-1]) {
    inkStroke(c,Array.from({length:14},(_,j)=>[x+dir*(24+Math.sin(t*29+j*7)*10),y-j*6]),'#ffee70',2);
  }
}
export function sageFlash(c,v,r) {
  if(v.key==='shower') {
    for(let j=-6;j<=6;j++) {
      const u=godClamp(r*2.4-Math.abs(j)*.062);
      if(u<=0) continue;
      const x=j*17,y=28-168*(1-u);
      inkBeam(c,x,y-95,x,y,2,sageGold);
      godArm(c,'wukong',0,x,y-18,.76,true);
      if(u===1) inkStar(c,x,27,8,'#fff191',r);
    }
  } else if(v.key==='palm') {
    c.translate(0,-110+godOut(r*2.4)*111);
    glow(c,0,-26,65,'#ffbe388a');
    for(const [x,h] of [[-17,40],[-7,48],[3,52],[13,43]]) {
      rect(c,x,-h,9,h,'#ff9f28');rect(c,x+2,-h+2,5,h-3,'#fff491');
    }
    poly(c,[[-21,-18],[-28,-24],[-34,-21],[-28,-4],[-15,12],[13,12],[22,-12]],'#ffd556');
    textAt(c,'佛',0,-7,14,'#a54520');
  } else if(v.key==='breakSeal') inkBurst(c,0,0,r,sageGold,1.4,16);
}
