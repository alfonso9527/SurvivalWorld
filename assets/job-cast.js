import { glow, poly, rect } from './paint.js';

// 使用角色局部座標，前方永遠是正向。射程從原技能讀取，動畫不執行命中。
export function drawJobCast(c,key,spec,t) {
  const col=spec.color,light='#fffde4',e=1-(1-t)**2,wave=Math.sin(Math.PI*t);
  const r=(spec.range||44)*e;
  function line(x,y,X,Y,ink=col,w=2) {
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=ink;c.lineWidth=w;c.stroke();
  }
  function arc(x,y,r,h,a=0,n=6.283,w=2,ink=col) {
    c.beginPath();c.ellipse(x,y,r,h,0,a,a+n);c.strokeStyle=ink;c.lineWidth=w;c.stroke();
  }
  function blade(x,y,w,h,angle) {
    c.save();c.translate(x,y);c.rotate(angle);
    poly(c,[[0,0],[-w,-h*.41],[0,-h],[w,-h*.41]],col);
    poly(c,[[0,0],[0,-h],[w,-h*.41]],light);
    c.restore();
  }
  function shield(x,y,r) {
    poly(c,[[x-r,y-r],[x,y-r*1.3],[x+r,y-r],[x+r*.75,y+r*.33],[x,y+r],[x-r*.75,y+r*.33]],col+'b5');
    line(x,y-r,x,y+r,light);line(x-r*.6,y-r*.5,x+r*.6,y-r*.5,light);
  }
  if(key==='cleave'||key==='rushCut') {
    for(const d of [-1,1]) {
      if(key==='cleave') {
        c.save();c.scale(1,d);c.rotate(.42);
        arc(23,-19,r*.72,42,-1.18,2.3*e,6);
        arc(23,-19,r*.72+3,43,-1.18,2.3*e,2,light);c.restore();
      } else {
        line(4,d*16,r,d*4,col,3);blade(r-28,d*4,5,35,Math.PI/2);
      }
    }
  } else if(key==='whirl') {
    for(let i=0;i<4;i++) {
      const a=i*1.57+t*6;
      arc(0,0,r,r*.46,a,1.3,4);
      arc(0,0,r+3,r*.46+2,a,1.1,1,light);
    }
  } else if(key==='quake') {
    for(const d of [-1,1]) for(let j=0;j<6;j++) {
      const x=d*r*(1-j*.16);
      blade(x,22,12,11+wave*(j%2?31:45),d*.31);
      rect(c,x-6,-10-34*t-j*3,4,4,light);
    }
  } else if(key==='thorn') {
    line(10,7,r,0,'#277050',4);
    for(let j=0;j<8;j++) blade(r*j/8,3,5,17,j%2?.69:2.55);
    blade(r-17,0,6,21,1.57);
  } else if(key==='bloom'||key==='purge'||key==='renewal') {
    const bloom=key==='bloom',renew=key==='renewal';
    for(let j=0;j<8;j++) {
      const a=j*Math.PI/4+t*2;
      const x=renew?Math.cos(a)*37:bloom?Math.cos(a)*r:r-j*5;
      const y=renew?17-e*65:bloom?Math.sin(a)*r*.46:Math.sin(a)*25;
      blade(x,y,6,17,a+1.57);
      glow(c,x,y,14,'#64ff9b99');
    }
    if(renew) {
      rect(c,-3,-59,6,23,light);rect(c,-11,-51,22,6,light);
      arc(0,-41,34,8);
    } else if(bloom) arc(0,8,r,r*.39);
    else arc(r,0,10,32,0,6.28,3,light);
  } else if(key==='iceLance'||key==='shatter'||key==='coldMist'||key==='blizzard') {
    if(key==='iceLance') {
      line(16,0,r,0,col,5);blade(r-54,0,9,57,1.57);
      for(let j=1;j<=3;j++) arc(r*.24*j,0,5,14);
    } else if(key==='shatter') {
      for(let i=0;i<12;i++) {
        const a=i*.524;
        blade(Math.cos(a)*r*.78,Math.sin(a)*r*.49,6,27,a+1.57);
      }
    } else {
      for(let i=0;i<18;i++) {
        const x=r*((i*7)%18-8.5)/9;
        if(key==='blizzard') blade(x,-94+(t*185+i*33)%104,5,22,3.47);
        else glow(c,x,10-((i*37+t*48)%35),29,col+'99',.56);
        rect(c,x,15-((i*37+t*72)%76),3,3,light);
      }
    }
  } else if(key==='shieldBash'||key==='bulwark'||key==='ward'||key==='repulse'||key==='sanctuary') {
    if(key==='shieldBash') {shield(r,0,21);arc(r,0,29,32,-1,2,4,light);}
    if(key==='ward') {shield(0,-33,15);arc(0,0,r,r);}
    if(key==='bulwark') for(const d of [-1,1]) {
      shield(d*r,0,17);line(d*r,20,d*r,-58,light);
    }
    if(key==='repulse') for(const d of [-1,1]) {
      arc(0,0,r,44,d===1?-1:Math.PI-1,2,5);
      shield(d*r,0,13);
    }
    if(key==='sanctuary') {
      arc(0,19,r*1.6,r,Math.PI,Math.PI,3);arc(0,19,r*1.6,10);
      for(let j=0;j<6;j++) shield(Math.cos(j*1.04+t)*r,8-53*t,8);
    }
  } else if(key==='burstShot'||key==='railgun') {
    if(key==='railgun') {
      line(16,0,r,0,'#ff7328',11);line(16,0,r,0,light,4);
      for(let j=1;j<6;j++) arc(r*.17*j,0,6,23);
    } else for(let j=-1;j<=1;j++) {
      const u=r*(1-Math.abs(j)*.18);
      line(u*.45,j*6,u,j*15,col,3);rect(c,u,j*15-2,9,5,light);
    }
  } else if(key==='shockMine') {
    arc(0,19,r,21);
    for(const d of [-1,1]) for(let i=0;i<6;i++) {
      const x=d*r*i/6,h=i%2?17:-6;
      line(x,h,x+d*r/6,11-h,light,3);
      rect(c,x-2,h,5,6,col);
    }
  } else if(key==='overdrive') {
    for(let j=0;j<12;j++) {
      const a=j*.524+t*3;
      blade(Math.cos(a)*r,Math.sin(a)*r,5,12,a+1.57);
    }
    arc(0,0,r,r,0,6.28,4);arc(0,0,r*.8,r*.8);
  } else if(key==='sprint') {
    for(let i=0;i<3;i++) for(const d of [-1,1]) line(-20-i*13*e,d*10,-10-i*13*e,0,col,4);
  }
}
