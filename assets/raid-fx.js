import { BASE } from '../src/data.js';
import { clockCenter } from '../src/raid-data.js';
import { raidRooms, towerRules } from '../src/raid-rooms.js';
import { roomState, keysAt, bufferAt, valveAt, fieldAt, doorAt, ghostAreas } from '../src/raid-rules.js';
import { clockTower, towerMotion } from './clocktower.js';
import { raidBackdrop } from './raid-scenes.js';
import { raidBrush } from './raid-brush.js';
import { drawRaidActor } from './raid-animation.js';
import { raidScenery, waitRaidArt } from './raid-sheets.js';
import { raidIllustration } from './raid-stage.js';
import { textAt } from './paint.js';

// 只快取當前房間。司梯者切換樓層後換景，場景不參與戰鬥運算。
export function raidStage() {
  let scene,key,texture;
  return (c,d,t,zoom=1)=>{
    const n=d.tier,r=d.room,world=r?.world??0,id=n*10+world;
    const img=raidScenery(n,world);
    if(key!==id || texture!==img) {
      scene=img?raidIllustration(img,n,world):n?raidBackdrop(n,world):clockTower();
      key=id;texture=img;
      if(n===9 && !d.preview) {raidScenery(n,1);raidScenery(n,2);}
    }
    if(!n && !img) return towerMotion(c,scene,t,d);
    const {box,light,stroke,disk,star,gradient}=raidBrush(c),color=raidRooms[n].color;
    if(zoom<1) {
      // 直向畫面延展天花板與地基，維持地面和角色的等比例縮放。
      const extra=1/zoom-1,top=BASE*extra,foot=(360-BASE)*extra;
      c.drawImage(scene,0,0,1440,62,0,-top,1440,62+top);
      c.drawImage(scene,0,62,1440,246,0,62,1440,246);
      c.drawImage(scene,0,308,1440,52,0,308,1440,52+foot);
      box(0,-top,1440,62+top,gradient(-top,62+top,'#050921c9','#05092100'));
    } else c.drawImage(scene,0,0);
    if(r?.mirrors && !d.result) {
      box(0,0,1440,BASE,'#2f0b46aa');
      for(const x of keysAt) {
        const glass=r.mirrors && d.mark.key==='swap' && !d.mark.swapped?'#d2a8ff':'#ff8ead';
        disk(x,159,50,98,glass+'26',glass,2);
        disk(x,159,46,93,null,glass+'80',1);
        stroke([x-36,154,x+11,79],glass+'6a',5);
      }
    }
    if(n===2 && !d.result) {
      box(0,BASE-r.water,1440,r.water,'#086cac42');
      for(let i=0;i<94;i++) {
        const x=240+i*10,y=BASE-r.water+Math.sin(.032*x+t*3)*2;
        box(x,y,11,2,'#8bfffe88');
      }
    }
    if(n===5 && r.hidden && !d.result) box(0,0,1440,BASE,'#c4ddff51');
    if(n===4 && !d.result) light(clockCenter,BASE,285,'#ff4d2644',r.heat/170);
    const speed=n===5?(r.hidden?230:39):n===9?98:22;
    for(let i=0;i<(n===5?87:38);i++) {
      const x=clockCenter-440+(i*137+t*(n===5?speed:7))%880,y=(i*113+t*(speed+i%19))%264;
      if(n===2) disk(x,BASE-y,2+i%4,2+i%4,null,'#bcffff77');
      else if(n===5) stroke([x,y,x+(r.hidden?12:2),y+2],'#f2feffb0',1+i%2);
      else if(n===7) {
        disk(x,BASE-y,3,2,color+'77');box(x+2,BASE-y-9,1,10,color+'77');
      } else if(n===9) box(x,y,1,i%11+7,'#a1ffdf59');
      else if(n===3) disk(x,y,1.6,3.5,color+'88');
      else star(x,BASE-y,1+i%3,color+'98');
    }
  };
}

const raidPreviewTier=new WeakMap();
export function paintRaidPreview(canvas,tier) {
  raidPreviewTier.set(canvas,tier);
  waitRaidArt(tier,()=>{
    if(raidPreviewTier.get(canvas)!==tier || canvas.isConnected===false) return;
    const c=canvas.getContext('2d'),m={x:clockCenter,dir:-1,hurt:0,hp:1};
    const d={tier,phase:1,room:roomState(tier),ticks:56,flash:0,wind:0,open:0,preview:true};
    c.save();c.translate(156,190);c.scale(.92,.92);c.translate(-clockCenter,-BASE);
    raidStage()(c,d,.7);
    drawRaidActor(c,m,d,.7);
    c.restore();
  });
}

// 預警與機關最後繪製，避免大型契約獸擋住地面。紅色為危險，薄荷綠為安全。
export function drawRoomWarnings(c,d,p,t) {
  const {disk,box,stroke,light,gradient,shape,at,jewel,star,bend}=raidBrush(c);
  const n=d.tier,r=d.room,a=d.wind || d.flash?d.mark:null,x0=clockCenter,y=BASE;
  const color=raidRooms[n].color,green='#70ffcf',red='#ff544e',gold='#ffd15d',dark='#0f1428';
  const fraction=d.wind?1-d.wind/d.duration:1,flash=d.flash/.34;
  function badge(x,Y,label,hue) {
    const w=label.length*12+12;
    box(x-w/2-1,Y-10,w+2,20,hue);box(x-w/2,Y-9,w,18,dark);
    textAt(c,label,x,Y,12,hue);
  }
  function pad(x,w,hue,active) {
    if(active) {
      light(x,y,70,hue+'88',.5);
      const z=y-70-Math.sin(6*t)*4;
      stroke([x-8,z,x,z+8,x+8,z],dark,6);
      stroke([x-8,z,x,z+8,x+8,z],hue,3);
    }
    box(x-w,y-2,w*2,9,dark);box(x-w+2,y-1,w*2-4,active?6:3,hue);
  }
  function charge(x,Y,sign) {
    const hue=sign<0?'#62deff':'#ff8973';
    disk(x,Y,10,10,dark,hue,2);
    box(x-6,Y-1,12,3,hue);
    if(sign>0) box(x-1,Y-6,3,12,hue);
  }
  c.save();
  if(r.laws?.includes(3)) {
    const shade=c.createRadialGradient(p.x,p.y-26,17,p.x,p.y-26,160);
    shade.addColorStop(0,'#03081909');shade.addColorStop(.54,'#03081980');shade.addColorStop(1,'#030819bf');
    box(0,-1200,1440,2000,shade);
    light(x0,150,115,'#807cff30');
  }
  if(r.laws?.includes(2)) for(const k of [-1,1]) {
    const edge=x0+k*r.limit;
    box(edge,y,230*k,98,'#06091c');box(edge-2,y-66,4,78,red);
    for(let j=0;j<8;j++) shape([edge+k*j*19,y,edge+k*(j+1)*19,y,edge+k*(j*19+3),y+13+j%3*6],'#811e37');
  }
  if(r.cycle>5.35) for(let i=-3;i<=3;i++) {
    const Y=y-10-(t*80)%150,x=x0+i*51;
    stroke([x-6,Y,x,Y-9,x+6,Y],'#b4e2ffcc',3);
  }
  if(r.pool) {
    const [l,h]=r.pool.zone;
    disk((l+h)/2,y,(h-l)/2,8,n===8?'#12082b':'#e13815',color,2);
    for(let i=0;i<9;i++) disk(l+6+i*(h-l-12)/8,y-(t*25+i*11)%19,2,3,color);
  }
  if(a && !a.done) for(const [l,h] of a.zones) {
    const x=(l+h)/2,w=h-l,low=['jump','rail'].includes(a.shape),z=low?32:118;
    const tint=a.safe?green:red;
    box(l,y-z,w,z,gradient(y-z,z,tint+'04',tint+(d.flash?'aa':'4d')));
    box(l,y-z,2,z,tint);box(h-2,y-z,2,z,tint);
    box(l,y,w,4,dark);box(l,y,w*fraction,4,tint);
    if(low) for(let X=l+25;X<h-10;X+=47) {
      const Y=y-6-fraction*18;
      stroke([X-6,Y,X,Y-7,X+6,Y],fraction>.71?'#fffa9d':red,3);
    }
    else if(!a.safe) {
      const Y=y-128+fraction*88;
      jewel(x,Y,6,12,red,'#ffe7bb');
      if(a.key==='book') at(x,Y,-.16,()=>{
        box(-27,-24,54,33,dark);box(-25,-21,49,27,'#6e48ae');
        box(-22,-18,3,23,gold);box(-24,3,47,3,'#ffdda4');star(3,-9,7,gold);
      });
    } else if(a.shape==='gap') for(const edge of [l,h]) {
      const k=edge===l?-1:1;
      box(edge,0,k*290,y,a.key==='tear'?'#03111b40':'#03111b6b');box(edge,0,2,y,green);
      for(let i=0;i<7;i++) stroke([edge+k*11,45+i*32,edge+2*k,52+i*32,edge+k*11,59+i*32],gold,2);
      if(a.key==='tear' && flash) star(edge,y-77,flash*14,'#c6fff4');
    }
    if(flash && !a.safe) {
      c.save();c.globalAlpha=flash;
      for(let k=l+11;k<h;k+=24) {
        const H=low?29:72+34*Math.sin(k);
        if(n===6 || n===9) stroke([k,y-H*3,k-9,y-H,k+7,y-H*.75,k,y],'#ffffcf',3);
        else if(n===2) bend(k,y,k+42,y-H,k-35,y-H*.6,k+2,y-H,color,6);
        else if(n===3) for(let i=1;i<8;i++) disk(k+9*Math.cos(i),y-H*i/8,3,6,color);
        else if(n===7) stroke([k,y-H*2,k,y],color,2);
        else shape([k-13,y,k+6,y-H,k+11,y],color,'#fff6bd',1.5);
      }
      c.restore();
    }
  }
  if(n===1) for(const x of bufferAt) {
    const active=a?.pad===x,hue=active?(a.armed?green:gold):'#828ca4';
    pad(x,39,hue,active);
    for(let j=-2;j<3;j++) stroke([x+j*12-4,y+21,x+j*12+3,y+10],hue,5);
    if(active) badge(x,y+36,a.armed?'就緒':'車擋',hue);
  }
  if(n===2) {
    const x=r.bubble,Y=y-33+3*Math.sin(t*3);
    light(x,Y,46,'#3ff9ff99');disk(x,Y,32,32,'#42d5fe39','#b2ffff',2);
    disk(x-14,Y-17,6,4,'#fbffff');badge(x,y+17,'O₂',green);
  }
  if(a?.key==='fan') {
    // 同一把折扇沿地面折返，起跳時機仍由共用的低空警戒線指示。
    const dir=r.chain?1:-1,dx=dir*((flash?1-flash:fraction-1)*290);
    at(x0+dx,y-23,t*8*dir,()=>{
      light(0,0,55,'#ff548989');
      for(let i=-5;i<5;i++) {
        const u=i*.29,v=(i+1)*.29;
        shape([0,0,40*Math.sin(u),-40*Math.cos(u),40*Math.sin(v),-40*Math.cos(v)],i%2?'#c82147':'#fa6382',gold,1.4);
      }
      disk(0,0,5,5,gold,dark,2);
    });
  }
  if(r.mirrors) {
    const x=keysAt[r.mirrors.index];
    disk(x,y+4,40,8,'#060313','#ffb0ac',2);
    if(a.key!=='swap' || a.swapped) badge(x,y-64,'J','#ffd2c1');
  }
  if(n===4) for(const x of valveAt) {
    const ready=!r.cool,hue=ready?'#77edff':'#91929d';
    pad(x,34,hue,ready && (r.heat>=70 || a?.key==='overload' && !a.done));
    at(x,y+20,r.cool*4,()=>{
      disk(0,0,12,12,dark,hue,3);
      for(let i=0;i<3;i++) at(0,0,i*Math.PI/3,()=>box(-1,-12,2,24,hue));
    });
    if(r.valve && Math.abs(p.x-x)<35) box(x-34,y-7,68*r.valve/.32,3,green);
  }
  if(r.hidden && a) {
    if(a.key==='stalk') for(let i=0;i<9*fraction;i++) {
      const x=x0+a.side*(18+i*21),Y=y+8+i%2*7;
      disk(x,Y,6,4,dark);
      for(let j=-1;j<2;j++) disk(x+a.side*7,Y+j*4,2,2,dark);
    }
    if(a.key==='hush') {
      disk(p.x,p.y-24,18+r.noise*.43,19+r.noise*.46,null,r.noise?red:green,2);
      badge(p.x,y+21,r.noise?'停手':'安靜',r.noise?gold:green);
    }
  }
  if(n===6) {
    fieldAt.forEach((x,i)=>{
      const q=i?1:-1;
      pad(x,29,i?'#ff8973':'#62deff',r.shield===-q && r.pole!==q);charge(x,y+20,q);
    });
    charge(p.x,p.y-67,r.pole);
    if(r.shield) {charge(x0,120,r.shield);pad(x0,37,gold,r.shield!==r.pole);}
  }
  if(n===7) keysAt.forEach((x,i)=>{
    const target=a?.shape==='beat' && i===r.notes[a.beat];
    pad(x,39,target?green:'#c5b0ce',target);
    badge(x,y+19,['左','中','右'][i],target?green:'#e1cbff');
    if(target) disk(x,y-7,39+32*(1-fraction),10+27*(1-fraction),null,'#e9ffb5',2.5);
  });
  if(n===8) {
    const tracks=r.play?.tracks??a?.tracks;
    for(const path of tracks??[]) {
      stroke(path.flatMap(g=>[g.x,g.y-24]),'#f0aeffbb',3);
      for(const g of path) disk(g.x,g.y-24,3,3,'#442b7a');
    }
    if(tracks) for(const g of ghostAreas(tracks,Math.floor((r.play?.frame??0)/6))) {
      const [l,h]=g.zone;
      box(l,g.y-46,h-l,46,'#bf4aff42');box(l,g.y-2,h-l,3,r.play?red:color);
      disk(g.x,g.y-41,11,11,dark,color,2);
      shape([g.x-8,g.y-31,g.x+8,g.y-31,g.x+14,g.y,g.x-12,g.y],dark,color,2);
      if(g.attack) stroke([g.x,g.y-19,g.dir>0?h:l,g.y-38],'#ffd8ff',4);
    }
  }
  if(a?.choices && !a.done) doorAt.forEach((x,i)=>{
    const hue=i?gold:green;
    box(x-34,y-95,68,94,dark);box(x-31,y-92,62,92,gradient(y-92,92,hue+'4e',hue+'aa'));
    for(const k of [-1,1]) box(x+k*29,y-94,2,94,hue);
    badge(x,y-104,towerRules[a.choices[i]],hue);pad(x,34,hue,true);
  });
  c.restore();
}
