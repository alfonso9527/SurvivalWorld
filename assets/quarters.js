import { rebelEnd, rebelHit, rebelRange } from '../src/resident-care.js';
import { hero } from './actors.js';
import { rect, line, glow, fade, textAt } from './paint.js';
import { prop } from './props.js';
import { frontierRealms } from '../src/horizon-data.js';
import { calendarAt } from '../src/calendar.js';


export function quartersHatch(c,t,x,y){
  c.save();c.translate(x,y);
  rect(c,-28,-90,56,90,'#151b29');rect(c,-25,-87,50,87,'#82634b');
  fade(c,-22,-82,44,82,'#27425a','#102231');
  for(const x of [-19,3]){
    rect(c,x,-76,16,32,'#0c1925');rect(c,x+2,-74,12,27,'#bb7456');
    rect(c,x+2,-74,12,14,'#ffda92');rect(c,x+7,-74,2,28,'#634349');
    rect(c,x,-35,16,26,'#345067');
  }
  rect(c,-1,-82,2,82,'#0d1827');
  rect(c,22,-46,8,16,'#192131');rect(c,24,-44,4,6,'#7af2ca');
  glow(c,0,-87,32,'#f8ae664d',.64+.1*Math.sin(t*2));c.restore();
}
function berthRoom(c,i,t,night){
  const accent=['#82e5c9','#ffc173','#caabf4'][i];
  fade(c,0,0,200,166,'#263348','#503c40');
  for(let j=0;j<10;j++)rect(c,j*20,0,2,160,'#141e2c66');
  rect(c,0,0,200,13,'#19192a');rect(c,0,12,200,3,'#997457');
  rect(c,3,0,6,166,'#171c2d');rect(c,9,15,2,151,'#906557');
  rect(c,26,31,94,63,'#171d32');rect(c,29,34,88,57,'#926259');
  fade(c,32,37,82,51,night?'#152655':'#508bbb',night?'#965989':'#ffd598');
  for(let j=0;j<14;j++)rect(c,35+(j*29+i*11)%77,40+j*13%42,2,2,'#ffecbb');
  for(let j=0;j<12;j++){
    const y=67+(j*9+i*7)%17;
    rect(c,32+j*7,y,5,88-y,'#283753');rect(c,34+j*7,y+3,1,3,accent);
  }
  rect(c,71,35,4,54,'#282538');rect(c,31,63,86,3,'#282538');
  rect(c,20,91,106,5,'#bb8054');rect(c,20,96,106,3,'#38202b');
  for(const x of [21,111]) {
    rect(c,x,26,15,56,'#6c3650');rect(c,x+3,28,3,54,'#ad5c63');rect(c,x,65,15,4,'#edac69');
  }
  rect(c,133,81,59,5,'#c38155');
  for(let j=0;j<6;j++)rect(c,137+j*8,63+j%3*3,6,18-j%3*3,[accent,'#e68568','#6ca1b0'][j%3]);
  line(c,154,10,154,28,'#241f30',3);rect(c,143,26,23,7,'#a66946');rect(c,147,33,15,6,'#fff2b8');
  glow(c,154,35,49+Math.sin(t*2+i),'#ffd0786b');
  rect(c,0,154,200,40,'#251f31');
  for(let j=0;j<4;j++) for(let k=0;k<5;k++)rect(c,k*40,158+j*9,39,8,['#a16449','#86503e','#6d4339','#4e3434'][j]);
  rect(c,12,161,171,13,'#523343');rect(c,14,163,167,2,'#be8362');
  prop(c,'bed',51,157,true,t);
  prop(c,['plant','stove','bookcase'][i],166,157,true,t);
  rect(c,24,18,57,3,accent);
}
export function drawQuarters(canvas,s,people,t) {
  if(!canvas)return;
  const c=canvas.getContext('2d');
  if(canvas.dataset.closed==='yes'){
    rect(c,0,0,200,194,'#030609');
    quartersHatch(c,t,100,126);
    return;
  }
  paintCabinLife(c,s,people[0],t,canvas.dataset);
}
export function paintCabinLife(c,s,p,t,speaker={}){
  const {hour}=calendarAt(s),night=hour<6 || hour>=21;
  {
    const i=p?p.index%3:0;
    c.save();berthRoom(c,i,t,night);
    const talk=p && Number(speaker.speaker)===p.id && t<Number(speaker.until);
    if(p?.lost){
      rect(c,27,116,51,25,'#202c42');rect(c,32,113,7,22,'#e8d8ae');
      glow(c,35,109,23,'#fdd17285');rect(c,33,105,4,7,'#ffe59b');
      textAt(c,'已故 · '+p.lost,94,83,14,'#ffcfad');
    }else if(p && !p.duty){
      const cycle=p.care?.rebel?15:(t+p.id%13*6)%24;
      const sleep=night && !talk && cycle<8,reading=!night && !talk && cycle<8;
      const walking=cycle>=8 && cycle<12 || cycle>=20;
      const x=cycle<8?58:cycle<12?58+18*(cycle-8):cycle<20?130:130-18*(cycle-20);
      const y=sleep?136:reading?144:163;
      const dir=cycle>=20?-1:1,kind=p.kind<0?0:p.kind;
      c.save();c.translate(x,y);c.scale(.87,.87);
      if(sleep){c.translate(23,-1);c.rotate(-Math.PI/2);}
      hero(c,{x:0,y:0,dir,wear:{},look:{suit:frontierRealms[kind].suit},color:p.index%3,grounded:true,swing:0,
        seated:reading,bloodPose:sleep?{closed:true}:undefined},t+i,false,walking?Math.sin(11*t):0,walking?1:0);
      c.restore();
      if(sleep){
        rect(c,44,122,38,18,'#467c90');rect(c,44,122,5,18,'#afd1bc');
        textAt(c,'z Z',36,95+Math.sin(t*2)*4,13,'#ffe8ad');
      }else if(reading){
        rect(c,x+4,y-19,17,12,'#693c2d');rect(c,x+5,y-18,15,8,'#ffdc8c');rect(c,x+12,y-18,1,9,'#a07a53');
      }else if(!walking && !talk && !p.care?.rebel && i===0) {
        for(let j=0;j<3;j++)rect(c,145+j*4,136+(t*26+j*3)%13,2,3,'#84e8ff');
      }
      const alarm=p.care?.rebel?'造反':p.care?.water?'缺水':p.care?.food?'飢餓':'';
      const label=alarm || (talk?'♥':sleep?'熟睡':reading?'看書':walking?'散步':['澆水','煮茶','整理書架'][i]);
      rect(c,x-30,68,60,19,alarm?'#9e3526':'#12192aeb');textAt(c,label,x,78,12,talk?'#ff939b':'#fff4cf');
    }else {
      rect(c,49,107,100,20,'#141b2ced');textAt(c,p?'值班中':'空床',99,117,12,p?'#ffc279':'#9ab5c7');
    }
    c.restore();
  }
}

export function privateCabin(c,x,y,t,approved,width){
  c.save();
  rect(c,x-width/2,y-155,width,155,'#010203');
  rect(c,x-width/2+2,y-154,width-4,2,approved?'#6bdab6':'#42382f');
  quartersHatch(c,t,x,y);
  if(approved){
    glow(c,x,y-28,60,'#6df4b554');
    for(const side of [-1,1]){
      const dx=side*(43+(t*14)%12);
      line(c,x+dx,y-38,x+dx-side*7,y-31,'#91efc6',3);
      line(c,x+dx,y-24,x+dx-side*7,y-31,'#91efc6',3);
    }
  }else{
    rect(c,x-5,y-29,10,11,'#e7bf83');rect(c,x-3,y-27,6,9,'#261c1b');
    rect(c,x-8,y-23,16,12,'#f6cc8a');rect(c,x-1,y-20,3,6,'#332331');
  }
  c.restore();
}
export function drawRebel(c,a,person,t){
  const wait=a.at<rebelHit,escape=a.at>rebelHit+.4;
  const dash=Math.max(0,Math.min(1,(a.at-rebelHit+.22)/.22));
  const run=escape?(a.at-rebelHit-.4)/(rebelEnd-rebelHit-.4):0;
  const x=a.x-a.dir*(68-48*dash)+(214-a.x+20*a.dir)*run;
  c.save();
  if(wait){
    rect(c,a.x-rebelRange,a.y-8,rebelRange*2,9,'#ff452582');
    rect(c,a.x-rebelRange,a.y-3,rebelRange*2*a.at/rebelHit,4,'#ffcb84');
    for(const side of [-1,1])line(c,a.x+side*rebelRange,a.y-26,a.x+side*rebelRange,a.y,'#ff6743',3);
  }
  const kind=Math.max(0,person.kind);
  glow(c,x,a.y-26,47,'#f33b2966');
  hero(c,{x,y:a.y,dir:escape?1:a.dir,wear:{},look:{suit:frontierRealms[kind].suit},color:person.index%3,grounded:true,swing:dash && !escape?.18:0},t,false,Math.sin(18*t),escape || dash?1:0);
  if(!escape){
    c.save();c.translate(x,a.y-24);c.scale(a.dir,1);
    c.rotate(wait?-1.4+dash*1.55:.22);
    line(c,6,0,43,0,'#5e1521',8);line(c,10,-1,43,-1,'#ffedce',4);
    line(c,13,-7,13,7,'#ff8e46',4);c.restore();
  }
  if(a.result && !a.damage && a.at<rebelHit+.92){
    const py=a.y-102-23*(a.at-rebelHit);
    rect(c,a.x-37,py-11,74,22,'#470d1c');
    textAt(c,a.result,a.x,py,14,'#ffe0bc');
  }
  if(!wait && !escape){
    c.beginPath();c.arc(x,a.y-29,40,a.dir>0?-1.1:2,a.dir>0?.65:3.85);
    c.strokeStyle='#ff985d';c.lineWidth=5;c.stroke();
  }
  if(escape){rect(c,x-21,a.y-32,15,21,'#a05d41');rect(c,x-22,a.y-29,17,4,'#f3bc69');}
  rect(c,x-49,a.y-91,98,21,'#611c26');
  textAt(c,escape?'搶奪逃離':wait?(a.at<rebelHit-.55?'造反！鎖定':'快跳開！'):'突襲',x,a.y-80,13,'#ffedc9');
  c.restore();
}
