import { hero } from './actors.js';
import { rect, line, poly, textAt, glow, fade } from './paint.js';
import { prop } from './props.js';
import { frontierSite, frontierUnlocked } from '../src/horizon.js';
import { frontierRealms } from '../src/horizon-data.js';
import { BASE, GOODS } from '../src/data.js';
import { BAY, DECK, deckOf, widths } from '../src/building.js';

function horizonWalker(c,x,y,k,t,dir,walking){
  c.save();c.translate(x,y);c.scale(.78,.78);
  hero(c,{x:0,y:0,dir,wear:{},look:{suit:frontierRealms[k].suit},color:k,grounded:true,swing:0},t,false,walking?Math.sin(t*10):0,walking?.8:0);
  c.restore();
}
export function drawFrontier(c,s,t,cam,w,lift){
  if(!frontierUnlocked(s) || s.floor.room!==-1)return;
  c.save();
  if(cam<215)for(const {deck,kind,person} of s.home.frontier?.staff??[]){
    const y=BASE-DECK*deck;
    if(deck>s.elevator.decks.length || y+lift<0 || y+lift>430)continue;
    const phase=t*.73+person;
    const x=90+48*Math.sin(phase),r=frontierRealms[kind];
    rect(c,45,y-107,76,15,'#091929dc');
    textAt(c,(deck+1)+'F · '+r.room,83,y-99,10,r.tint);
    horizonWalker(c,x,y,kind,t,Math.cos(phase)>0?1:-1,Math.abs(Math.cos(phase))>.25);
  }
  if(!s.floor.started){c.restore();return;}
  const site=frontierSite(s);
  if(site && !site.log){
    const r=frontierRealms[site.k],x=site.x??site.marks.at(-1);
    if(x>=cam-70 && x<=cam+w+70){
      const y=BASE-76+Math.sin(t*3)*4;
      fade(c,x-21,BASE-114,42,114,r.tint+'00',r.tint+'70');
      for(let i=0;i<12;i++){
        const a=t*1.7+i*2.3;
        rect(c,x+Math.sin(a)*19,BASE-(t*29+i*17)%100,2,3,r.tint);
      }
      for(const d of [-1,1])poly(c,[[x,y-14],[x+10*d,y],[x,y+12],[x,y-14]],d===1?r.tint:'#fff4d4');
      glow(c,x,y,24,r.tint+'77',.3);
      rect(c,x-46,y-35,92,16,'#091524eb');
      textAt(c,site.ready?'航站 · 0':site.pulse || (site.special?r.feature+' '+(site.stage+1)+'/3':r.name),x,y-27,10,r.tint);
      if(site.ready)horizonWalker(c,x,BASE,site.k,t,-1,false);
    }
  }
  c.restore();
}

function horizonVista(c,k,t){
  const r=frontierRealms[k],tint=r.tint;
  const [top,mid,far,near]=[['#15314a','#74d9bb','#2e7780','#15404e'],['#312653','#ff9965','#9a5155','#472e48'],['#14183f','#937bda','#4a4a8d','#242957']][k];
  fade(c,0,0,600,126,top,mid);
  for(let j=0;j<74;j++)rect(c,(j*137)%600,(j*41)%82,1,1,'#ffffffaa');
  glow(c,452,48,71,tint+'99',.55);
  for(let y=-26;y<27;y++){
    const w=Math.round(Math.sqrt(26*26-y*y));rect(c,451-w,y+48,w*2+1,1,k===2?'#fbdfdb':'#ffe7ad');
  }
  if(k===2){
    c.save();c.translate(451,48);c.rotate(-.31);c.strokeStyle='#edcbfe';c.lineWidth=3;
    c.beginPath();c.ellipse(0,0,48,7,0,0,Math.PI*2);c.stroke();c.restore();
  }
  for(let i=0;i<16;i++){
    const x=(i*139+t*3)%680-80,y=33+(i*31)%55;
    rect(c,x,y,32,2,'#fffadd44');rect(c,x+9,y-2,11,2,'#fffadd55');
  }
  for(let j=0;j<2;j++)for(let x=-12;x<620;x+=23){
    const top=76+Math.sin(x*.023+j)*14+Math.cos(x*.09)*9+j*21;
    const color=j?near:far;
    if(k===0)poly(c,[[x-42,126],[x+4,top-15],[x+8,top-15],[x+60,126]],color);
    else{
      rect(c,x,top,24,126-top,color);
      rect(c,x+5,top-8,10,10,color);
      for(let z=0;z<5;z++)rect(c,x+3+z%2*8,top+z*6+3,5,2,z%2?'#ffd38caa':'#edd8ff77');
    }
  }
  for(const [x,y] of [[106,86],[296,88],[517,87]]){
    poly(c,[[x-61,y],[x+54,y],[x+30,y+15],[x+6,y+32],[x-20,y+17]],near);
    rect(c,x-62,y-3,119,4,far);rect(c,x-56,y-5,110,2,tint);
    if(k===0){
      for(let i=0;i<5;i++){
        const a=x-40+i*19,h=12+(i*13)%31;
        rect(c,a,y-h,4,h-3,'#2d4147');
        for(let q=0;q<3;q++)poly(c,[[a-11,y-h+5-q*6],[a+2,y-h-14-q*6],[a+15,y-h+5-q*6]],['#156059','#248272','#6ed28a'][q]);
      }
      for(let i=0;i<3;i++)rect(c,x+27+i*3,y+2,3,36+i*3,i===1?'#b2ffe9':'#53b7ce');
    }else if(k===1){
      for(let i=0;i<3;i++){
        const h=[24,49,34][i],a=x-32+i*21;
        rect(c,a,y-h,15,h-4,near);rect(c,a-2,y-h,19,4,'#eb8a58');
        for(let n=0;n<h-10;n+=7)rect(c,a+3,y-h+8+n,9,3,'#ffc570');
        for(let n=0;n<5;n++)rect(c,a+4+n*3,y-h-3-(t*12+n*7)%34,8+n,4,'#a97d8755');
      }
    }else{
      rect(c,x-21,y-15,42,11,'#443960');rect(c,x-4,y-55,8,46,near);
      for(let i=0;i<3;i++){rect(c,x-9-i*4,y-45+i*12,18+i*8,4,tint);rect(c,x+4,y-49+i*12,2,4,'white');}
      glow(c,x,y-53,17,'#bbedff99',.6);rect(c,x-2,y-59,4,7,'#fff5ec');
    }
  }
  for(let i=0;i<24;i++){
    const x=(i*83+t*8)%600,y=126-(t*7+i*17)%82;
    rect(c,x,y,2,2,tint);
  }
  fade(c,0,80,600,46,'#07112400','#071124ef');
}

export function horizonCanvas(cv,model,t){
  if(!cv)return;
  const c=cv.getContext('2d'),k=Number(cv.dataset.realm);
  c.save();
  horizonVista(c,k,t);
  if(cv.dataset.tour){
    const {cabin,deck,walk}=model;
    const wide=widths(cabin)[deck]*BAY;
    const left=170-wide,cam=Math.max(left-16,Math.min(walk.x-300,186-600));
    c.translate(wide<568?(600-wide)/2-left:-cam,0);
    for(let i=Math.max(0,Math.floor(-(cam+630)/BAY));i<Math.min(wide/BAY,Math.ceil((200-cam)/BAY)+1);i++){
      const x=-BAY*i;
      if(x<cam-200 || x>cam+630)continue;
      rect(c,x,5,BAY,117,'#101e36b0');rect(c,x,4,5,116,'#445972');
      rect(c,x,4,BAY,4,'#82a8be');rect(c,x,116,BAY,10,'#24364b');rect(c,x,116,BAY,2,'#95e7cf');
      rect(c,x+54,9,62,3,'#ffdda6');
    }
    for(const o of cabin.items)if(deckOf(o)===deck && Math.abs(o.x-walk.x)<640 && Object.hasOwn(GOODS,o.type))
      prop(c,o.type,o.x,116-(o.rise??0)%DECK,true,t);
    const dt=Math.max(0,Math.min(.07,t-walk.last));walk.last=t;
    const dx=walk.goal-walk.x;
    if(dx)walk.dir=Math.sign(dx);
    walk.x+=walk.dir*Math.min(dt*165,Math.abs(dx));
    horizonWalker(c,walk.x,116,2,t,walk.dir,!!dx);
  }
  c.restore();
}
