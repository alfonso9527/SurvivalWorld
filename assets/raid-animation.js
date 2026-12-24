import { BASE } from '../src/data.js';
import { tossDuration } from '../src/ground-gear.js';
import { keysAt } from '../src/raid-rules.js';
import { raidRooms } from '../src/raid-rooms.js';
import { clockGuardian } from './clocktower.js';
import { drawRoomBoss } from './raid-actors.js';
import { raidSheet, raidFrame } from './raid-sheets.js';
import { raidBrush } from './raid-brush.js';

// 每排四格。站姿、呼吸、跨步、騰躍／起手、蓄力、落招、收勢／受擊、倒下、二階段、三階段。
const raidSizes=[.79,.83,.82,.81,.84,.85,.86,.8,.81,.82];
const raidHover=[10,0,13,9,0,0,0,12,11,8];
const raidHeight=[196,170,188,197,179,149,161,196,188,180];

// 只讀戰鬥步進與掉落進度，暫停不跳格。已落地的待撿物沒有拋物線，不重播死亡。
export function raidPose(m,d,toss) {
  if(m.hp<=0) return d.result==='loot' && toss?.left>0 ? (toss.left>tossDuration*.78?8:9) : -1;
  const {ticks,phase,room:r,wind,duration,flash,mark}=d;
  if(r?.rush) {
    const {age,hold}=r.rush;
    if(age<.32 || age>hold) return Math.floor(age*12)%2?3:2;
    return mark?.armed?8:7;
  }
  // 跨界撕裂以張開雙掌的最終型態鎖住兩側，和地面安全區同步。
  if(mark?.key==='tear' && (wind>0 || flash>0)) return flash?6:wind>duration*.8?11:5;
  if(flash>0) return flash>.14?6:7;
  if(wind>0) {
    const remaining=wind/duration;
    if(mark?.shape==='beat' && mark.beat && remaining>.85) return 6;
    if(phase>1 && d.pattern===1 && remaining>.78) return phase===2?10:11;
    if(remaining>.64) return 4;
    // 長蓄力包含一次沉肩與再提力，最後一段保留完整起手姿勢。
    if(duration>2.6 && remaining<.47 && remaining>.37) return 4;
    return 5;
  }
  if(ticks<28) return [2,3,2,0][Math.floor(ticks/7)];
  // 契約獸的多段命中不可卡住起手。短暫硬直只在空檔播放。
  if(m.hurt>0 && ticks%48<6 && !r?.mirrors) return 8;
  if(phase>1) return phase===2?10:11;
  return Math.floor(ticks/28)%2;
}

// 螢幕跟著每一格帽沿傾斜。字碼單獨轉正，轉身仍能讀到相同的樓層。
const keeperFace=[
  [22,-144,.28],[15,-160,-.32],[34,-136,.3],[44,-136,.09],
  [25,-126,.4],[-2,-152,-.34],[43,-114,.48],[31,-108,.5],
  [-40,-154,-.35],null,[18,-148,.24],[14,-151,.35]
];
function keeperDisplay(c,frame,dir,ticks) {
  const [x,y,angle]=keeperFace[frame];
  c.save();c.translate(x,y);c.rotate(angle);c.scale(dir,1);
  if(frame===11) c.scale(1.32,1.32);
  c.fillStyle='#021719';c.fillRect(-11,-7,22,14);
  c.font='bold 15px monospace';c.textBaseline='middle';c.textAlign='center';
  c.fillStyle='#89ffde';c.fillText(String(Math.floor(ticks/12)%100).padStart(2,'0'),0,1);
  c.restore();
}

// 從落招格取出伸出的手套，以鋼索連回兩側。停在預警外緣，保留首領的近戰位置。
function keeperGrasp(c,img,d) {
  const [l,h]=d.mark.zones[0];
  const end=d.wind/d.duration;
  const {bend,light}=raidBrush(c);
  for(const k of [-1,1]) {
    c.save();c.translate(k<0?l:h,BASE-77);c.scale(-k,1);
    c.translate(-3-54*end**2,-23*end);
    light(-36,0,78,'#42ffdf77');
    for(let j=-1;j<=1;j++) {
      const y=70*j;
      bend(-210,y,-135,y*1.8,-147,j*6,-77,0,'#0d1021',13);
      bend(-210,y,-135,y*1.8,-147,j*6,-77,0,'#625a6b',6);
      bend(-210,y,-135,y*1.8,-147,j*6,-77,0,'#b59183',1);
    }
    c.scale(1.17,1.17);
    c.beginPath();c.moveTo(-86,-13);c.lineTo(-51,-13);c.lineTo(-36,-29);
    c.lineTo(0,-29);c.lineTo(0,29);c.lineTo(-55,29);c.lineTo(-64,18);
    c.lineTo(-86,18);c.clip();
    c.drawImage(img,963,312,86,58,-86,-29,86,58);
    c.restore();
  }
}

function raidAura(c,d,t,h,hue) {
  const {light,box,disk,stroke}=raidBrush(c),r=d.room;
  const wind=d.wind?1-d.wind/d.duration:0;
  const hot=r?.heat>=70;
  const color=d.open?'#71ffda':hot?'#ff6728':hue;
  light(0,-h*.47,h*.91,color+(d.open || hot?'7a':'38'));
  // 汽笛、飛雪與爐火各從對應材質散出。所有粒子留在角色後層。
  if(d.tier===1) {
    for(let i=0;i<7;i++) {
      const f=(i/7+t*.76)%1;
      disk(-h*(.09+f*.35),-h*(.74+.39*f),4+f*8,4+f*6,'rgb(231 225 220 / '+(.35*(1-f))+')');
    }
  }
  if(d.tier===4 && hot) {
    for(let i=0;i<19;i++) {
      const f=(i/19+t*.55)%1;
      box(h*.48*Math.sin(i*52+f),-h*f,2,3+i%3,i%3?'#ff7a2b':'#ffd25e');
    }
  }
  if(d.tier===5 && wind>.3) {
    for(let i=0;i<9;i++) {
      const x=h*(.6-(i*.381+t*2)%1),y=-h*(.1+i*.08);
      stroke([x,y,x+14,y-4],'#dcf7ffbb');
    }
  }
  if(r?.shield) {
    c.strokeStyle=r.shield>0?'#ff9484cb':'#67e8ffcb';c.lineWidth=2;
    for(let i=0;i<4;i++) {
      const a=t*1.2+i*Math.PI/2;
      c.beginPath();c.ellipse(0,-h*.49,h*.72,h*.52,0,a,a+1.2);c.stroke();
    }
  }
  if(!wind && d.phase===1 && !d.open && !hot) return;
  for(let j=0;j<16;j++) {
    const f=(j*.38197+t*(.37+wind*.45))%1;
    const x=Math.round(Math.cos(j*13.3+t*1.2)*h*(.58-wind*f*.29));
    const y=-Math.floor(h*f);
    box(x,y,2,2+Math.round(wind*5),color+'ba');
  }
}

// 破碎光點以擊殺位置為原點。垂直運動含重力，裝備落地時整段特效一起結束。
function raidFragments(c,f,hue) {
  const {box}=raidBrush(c);
  for(let i=0;i<30;i++) {
    const x=Math.round(Math.cos(i*3.87)*f*(60+i*2));
    const y=Math.round(-22-f*(i*7%103+26)+80*f*f);
    if(y<0) box(x,y,2+i%3,2+i%4,i%3?hue:'#fff5ce');
  }
}

export function drawRaidActor(c,m,d,t,toss) {
  const frame=raidPose(m,d,toss);
  if(frame<0) return;
  const n=d.tier,img=raidSheet(n),dead=m.hp<=0;
  if(!img) {
    if(dead) return;
    if(n) return drawRoomBoss(c,m,d,t);
    raidBrush(c).disk(m.x,BASE,63,8,'#030518bb');
    return clockGuardian(c,m,d,t);
  }
  const r=d.room,clones=!dead && r?.mirrors,hide=!dead && r?.hidden;
  const spots=clones?keysAt:[dead?toss.from:m.x];
  const dir=r?.rush && !dead?Math.sign(r.rush.offset)*(r.rush.age>r.rush.hold?-1:1):m.dir<0?-1:1;
  const f=dead?1-toss.left/tossDuration:0,hue=raidRooms[n].color;
  const s=clones ? .58 : n===9 && d.phase===3 ? .94 : raidSizes[n];
  const h=raidHeight[n]*s,hover=raidHover[n];
  const rise=dead?0:(hover?hover+3*Math.sin(t*2.9):0)+(frame===3?7:0);
  const {width:w,height:b,x:px,y:py,columns}=raidFrame;
  const {disk,light}=raidBrush(c);
  for(const x of spots) {
    c.save();c.translate(x,BASE);
    if(dead) c.globalAlpha*=Math.min(1,(1-f)*2.3);
    if(hide) c.globalAlpha*=.065;
    if(!hide && (!clones || x===m.x)) {
      disk(0,-1,clones?40:64,7,'#020519db');
      disk(0,-1,clones?29:50,4,'#010216dc');
    }
    c.translate(0,-Math.round(rise));
    if(!dead && !clones && !hide) {
      c.save();c.scale(dir,1);raidAura(c,d,t,h,hue);c.restore();
    }
    c.save();c.scale(dir*s,s);
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.drawImage(img,frame%columns*w,Math.floor(frame/columns)*b,w,b,-px,-py,w,b);
    if(n===9 && !dead) keeperDisplay(c,frame,dir,d.ticks);
    c.restore();
    if(dead) raidFragments(c,f,hue);
    else if(!hide && !clones) {
      if(m.hurt>.085 && d.ticks%8<3) light(0,-h*.48,38,'#fff4c487');
      if(d.flash) light(dir*h*.38,-h*.37,61,hue+'86');
      if(n===1) for(let i=0;i<r.plates;i++) {
        disk((i-1)*11,-h-7,4,4,'#ffa550','#281623',2);
      }
    }
    c.restore();
  }
  if(!dead && d.mark?.key==='tear' && (d.wind || d.flash)) keeperGrasp(c,img,d);
}
