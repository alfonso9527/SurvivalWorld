import { orbitSky, orbitLens, orbitWind } from './observatory.js';
import { rect, line, poly, glow, fade, textAt } from './paint.js';
import { visitorSprite } from './outbreak-cast.js';
import { inWorldRoom, worldRooms, routePosition, diving } from '../src/world-rooms.js';
import { squall } from '../src/voyage.js';
import { BASE, GATE } from '../src/data.js';

// 道具以地面為錨點。角色和生物沿用訪客及獵獸圖集，場景不寫入遊戲狀態。
function expeditionFixture(c,id,first,active,lit,t,color,playerX) {
  const bar=(x,y,w,h,paint)=>rect(c,x,y,w,h,paint);
  const trim='#b5cfde',shade='#111830',gold='#ffc665';
  bar(-34,-4,68,5,'#071123cc');
  if(!first && ['twilight','outbreak'].includes(id)) {
    if(lit) visitorSprite(c,id==='twilight'?'merchant':'survivor',0,0,t,playerX);
    return;
  }
  if(id==='orbit') return orbitLens(c,first,active,t);
  if(id==='market' || id==='harvest') {
    for(const dx of [-31,27]) {
      bar(dx,-62,5,62,shade);bar(dx+1,-61,2,60,trim);
    }
    for(let i=0;i<3;i++) {
      const y=-4-i*19;
      bar(-31,y-3,62,5,shade);bar(-30,y-3,60,2,'#ab8563');
      for(let j=0;j<5;j++) {
        const x=-25+j*10;
        if(!active && (j+i)%3===1) continue;
        if(id==='harvest') {
          bar(x,y-8,8,5,'#bc6a44');bar(x+3,y-14,2,6,'#8cd16a');
          bar(x,y-13,4,3,'#61af69');bar(x+4,y-15,4,3,'#bef986');
          if(lit) bar(x+2,y-10,4,3,'#ffb64b');
        } else {
          bar(x,y-15,8,12,['#cf5856','#4198ae','#e3ad52'][(j+i)%3]);
          bar(x,y-16,8,2,trim);bar(x+1,y-10,6,3,'#ffe9c0');bar(x+1,y-13,1,8,'#fff7');
        }
      }
    }
  } else if(id==='relic' || id==='dunes' && !first) {
    for(let i=0;i<4;i++) {
      bar(-30+4*i,-6-6*i,60-8*i,6,'#765273');bar(-30+4*i,-6-6*i,60-8*i,2,gold);
    }
    const y=-48+Math.sin(t*2)*3;
    for(let j=0;j<12;j++) {
      const a=t*.4+j*Math.PI/6;
      bar(Math.sin(a)*22-1,y+Math.cos(a)*22,3,3,j%3?color:'#fff9d3');
    }
    poly(c,[[0,y-15],[9,y],[0,y+15],[-9,y]],active?color:'#614673');
    poly(c,[[0,y-15],[0,y+6],[-9,y]],active?'#fffce0':'#ad8091');
  } else if(id==='dunes') {
    for(let i=0;i<12;i++) {
      bar(-8+Math.sin(i*.24)*10,-6-i*5,9,6,'#985940');
      bar(-7+Math.sin(i*.24)*10,-6-i*5,7,2,'#dda760');
    }
    for(const d of [-1,1]) for(let j=0;j<3;j++)
      for(let i=0;i<10;i++) bar(d*(2+i*3-j*.5),-59-j*9+Math.round((i-4)**2*.48),5,6,j===2?'#93d963':'#359374');
    for(let i=0;i<4;i++) bar(-33+i*4,-i*2-3,66-i*8,2,i%2?'#99f7f1':'#449cb3');
  } else if(id==='twilight') {
    bar(-12,-6,24,6,trim);bar(-4,-58,8,54,shade);bar(-2,-56,2,52,trim);
    bar(-14,-74,28,25,shade);bar(-11,-72,22,20,lit?'#fff2a2':'#473463');
    bar(-1,-72,3,20,shade);
    poly(c,[[-19,-74],[0,-86],[19,-74]],'#76496c');
    if(lit) glow(c,0,-62,75,'#ffcc66aa');
  } else if(id==='frost' && first) {
    bar(-22,-77,12,68,shade);bar(-20,-76,3,63,'#77899b');
    bar(-27,-40,54,40,'#4c3848');bar(-29,-43,58,6,trim);bar(-22,-34,44,28,shade);
    if(lit) for(let j=-3;j<=3;j++) {
      const h=10+9*Math.sin(t*6+j)**2;
      bar(j*5-3,-9-h,6,h,'#fa6d28');bar(j*5-2,-9-h*.6,4,h*.6,'#ffe461');
    }
    for(let j=-2;j<=2;j++) bar(j*8,-15,2,10,'#5f3840');
    if(lit) glow(c,0,-17,60,'#ff73268a');
  } else {
    const h=first?62:38;
    bar(-26,-h,52,h,shade);bar(-23,-h+3,46,h-6,'#3e5466');
    bar(-20,-h+6,40,h-13,'#1c3042');bar(-26,-h,52,3,trim);
    for(const dx of [-23,18]) bar(dx,-h+4,5,h-6,'#7792a5');
    if(first) {
      bar(-15,-52,30,15,'#0b1a20');bar(-13,-50,26,11,lit?'#298576':'#824650');
      for(let j=0;j<4;j++) bar(-10+j*6,-43-j%3*2,3,3+j%3*2,lit?'#aaffd3':'#ffdf7c');
      for(let j=0;j<5;j++) bar(-14,-13-j*3,28,1,trim);
      bar(-12,-31,9,7,lit?'#64ffab':'#ef6a50');bar(3,-31,9,7,gold);
    } else {
      bar(-26,-27,52,4,gold);bar(-6,-28,12,12,gold);bar(-2,-25,4,6,shade);
      if(['warehouse','frost'].includes(id) && !lit) {
        poly(c,[[-31,-1],[-27,-45],[-16,-55],[5,-48],[18,-61],[29,-40],[33,-2]],'#75d7ffd6');
        line(c,-19,-39,-8,-50,'#eeffff',3);line(c,3,-30,23,-50,'#cefaff',2);
      }
    }
  }
  if(active) glow(c,0,-30,52,color+'47');
}
export function expeditionRoom(c,f,t,playerX) {
  if(!inWorldRoom(f)) return;
  const id=f.world.id,v=f.exploration,w=worldRooms[id],room=f.rooms[v.room];
  const color=w.color;
  if(id!=='outbreak') fade(c,room.left,50,room.right-room.left,214,color+'11',color+'42');
  for(let i=0;i<2;i++) {
    const x=routePosition(f,i),active=v.step<w.actions.length && v.step%2===i;
    const lit=i===0?v.step>0:v.step>0 && !v.timer;
    c.save();c.translate(x,BASE);
    if(i===0 || !['twilight','outbreak'].includes(id) || v.step===1)
      expeditionFixture(c,id,!i,active,lit,t,color,playerX-x);
    if(active) {
      const label=id==='orbit' && v.timer?'接收星圖 · '+Math.ceil(v.timer)+' 秒':v.timer && id!=='relic'?'等待 '+Math.ceil(v.timer)+' 秒':w.actions[v.step].split(' · ')[0];
      const width=label.length*11+16;
      const y=-103+Math.round(Math.sin(t*3)*2);
      rect(c,-width/2,y-10,width,19,'#081122f2');
      rect(c,-width/2,y-10,width,1,color);
      textAt(c,label,0,y,10,color);
      poly(c,[[-4,y+10],[4,y+10],[0,y+15]],color);
    }
    c.restore();
  }
}
export function expeditionWeather(c,f,cam,width,t) {
  if(f.world.id==='orbit' && f.room<0 && f.started) orbitWind(c,f,cam,width,t);
  if(diving(f)) {
    const y=BASE-85;
    fade(c,cam,y,width,91,'#21cff92b','#06568880');
    for(let j=0;j<width;j+=8) rect(c,cam+j,y+Math.sin(t*2+(cam+j)/19)*1.7,8,2,'#98f5ff9c');
    for(let j=0;j<58;j++) {
      const h=(t*16+j*37)%80,x=cam+(j*83%width)+Math.sin(t+j)*3;
      rect(c,x,BASE-h,2,2,'#b4ffff85');
    }
  }
  if(f.room>=0 || !squall(f)) return;
  const left=Math.max(GATE+6,cam),w=cam+width-left;
  if(w<=0) return;
  const snow=f.world.id==='frost';
  fade(c,left,40,w,230,snow?'#e2ffff15':'#f7af5b22',snow?'#bbfaff75':'#faab486f');
  for(let i=0;i<135;i++) {
    const x=left+((i*53-t*(170+i%5*32))%w+w)%w,y=55+(i*119+t*(snow?48:7))%208;
    rect(c,x,y,snow?3:12,i%2+1,snow?'#f1ffffbe':'#ffd0748a');
  }
}

// 只在進入房間時烘焙遠景，延用原有地板、平台與碰撞座標。
export function worldRoomBackdrop(c,id,span) {
  if(id==='orbit') return orbitSky(c,span);
  const color=worldRooms[id].color;
  const band=(x,y,w,h,tint)=>rect(c,x,y,w,h,tint);
  if(id==='flood') {
    fade(c,0,0,span,264,'#09172e','#136484');
    for(let x=10;x<span;x+=109) {
      band(x,0,99,230,'#0e334b');
      for(const y of [98,174]) {
        band(x+6,y,87,66,'#081e32');band(x+9,y+3,81,60,'#286384');
        fade(c,x+12,y+6,75,54,'#2599af','#113a5e');
        for(let j=0;j<4;j++) band(x+12+j*20,y+30+(j*17+x)%15,17,10,'#236585');
        band(x+48,y+5,4,56,'#0c2b41');
      }
      for(let j=0;j<16;j++) band(x-6,40+j*14,2,3,'#43839b');
      band(x,247,99,5,'#35647a');
      for(let j=0;j<7;j++) band(x+4+13*j,249,6,2,'#c68b49');
    }
    for(let i=0;i<4;i++) poly(c,[[i*192,42],[i*192+64,42],[i*192+10,262],[i*192-100,262]],'#7eeaff17');
  } else if(id==='twilight') {
    for(let i=0;i<7;i++) {
      const x=i*108,h=100+i%3*17,light=i%2?'#bd72e2':'#50dbe4';
      band(x,h,103,260-h,'#17142b');band(x+5,h+6,92,23,'#351744');
      for(const y of [h+6,h+28]) band(x+5,y,92,1,light);
      textAt(c,['虹 藥 房','夜 航','星 光','風 鈴 屋'][i%4],x+51,h+17,11,light);
      glow(c,x+51,h+17,58,light+'4c',.55);
      for(let j=0;j<9;j++) band(x+7,h+34+8*j,88,5,'#372550');
    }
  } else if(['warehouse','fallout'].includes(id)) {
    fade(c,0,0,span,264,'#091c2e',id==='warehouse'?'#205372':'#435c39');
    for(let x=8;x<span;x+=86) {
      band(x,92,79,165,'#0a2031');
      for(let i=0;i<7;i++) band(x+6+i*10,96,8,21,'#2a4454');
      band(x+5,122,68,6,'#3e6070');band(x+8,128,62,111,'#183342');
      fade(c,x+13,137,52,86,color+'46',color+'11');
      band(x+18,137,4,86,color+'38');
      if(id==='fallout') {
        for(let j=0;j<18;j++) {
          const offset=12*Math.sin(j*.59+x);
          band(x+39+offset,141+4*j,3,3,color+'b0');
          band(x+39-offset,141+4*j,3,3,'#79c98c');
        }
      } else for(const y of [159,184,209]) {
        band(x+22,y-14,31,15,'#455e73');band(x+25,y-12,26,2,color+'88');band(x+11,y,55,3,'#6aa5bf');
      }
      band(x+17,243,8,3,color);band(x+29,243,32,3,'#385965');
    }
  } else if(id==='dunes' || id==='relic') {
    for(let x=12;x<span;x+=128) {
      for(let i=0;i<10;i++) {
        const w=i===0 || i===9?56:36;
        band(x-w/2,64+20*i,w,19,'#291b30');band(x-w/2,64+20*i,w,3,'#9d6860');
        band(x-13,66+20*i,5,17,'#5c3a45');band(x+9,66+20*i,4,17,'#784545');
      }
      for(let i=0;i<5;i++) band(x+14*i,72-6*i,18,6,'#593547');
      glow(c,x,172,71,color+'33');
    }
  } else if(id==='frost' || id==='harvest') {
    for(let x=0;x<span;x+=95) {
      band(x,70,6,195,'#142728');band(x+2,85,2,179,color+'45');
      band(x+5,91,89,168,color+'12');
      if(id==='frost') for(let j=0;j<8;j++) {
        const a=x+8+j*10;
        poly(c,[[a,90],[a+10,90],[a+4,109+(j*31+x)%46]],'#b9eeff96');
      }
      else for(let j=0;j<7;j++) {
        const a=x+14+j*11;
        band(a,111,1,119,'#7ea571');
        for(let i=0;i<4;i++) band(a-3,120+i*25+j%3*6,7,4,'#659869');
      }
    }
    band(0,82,span,9,'#162938');band(0,88,span,3,color+'82');
  }
}
