import { seed, surface } from './paint.js';
import { raidBrush } from './raid-brush.js';
import { raidRooms } from '../src/raid-rooms.js';
import { clockCenter } from '../src/raid-data.js';
import { BASE } from '../src/data.js';

// 每座房間只在切換場景時畫一次遠景。以中央落點為原點，左右留足超寬畫面。
export function raidBackdrop(tier,world=0) {
  const c=surface(1440,360),rng=seed(4100+tier*53+world);
  c.translate(clockCenter,0);
  const {box,light,disk,shape,stroke,bend,at,pair,jewel,gradient,star}=raidBrush(c);
  const theme=raidRooms[tier].color;
  const twilight=(a,b,h)=>box(-720,0,1440,360,gradient(0,270,a,b,h));
  const sparks=(n,ink)=>{for(let i=0;i<n;i++) box(1440*rng()-720,rng()*260,1+rng(),1,ink);};
  const bricks=(y,h,width,col,gap)=>{
    for(let j=0;j<h;j++) for(let x=-720-(j%2)*width/2;x<720;x+=width) box(x,y+j*13,width-2,12,j%2?col:gap);
  };
  const chain=(x,y,n,col)=>{
    for(let i=0;i<n;i++) disk(x,y+i*9,i%2?1:3,6,null,col,2.3);
  };
  const glass=(x,y,w,h,a,b)=>{
    box(x-4,y-4,w+8,h+8,'#080f20');box(x,y,w,h,gradient(y,h,a,b));
    shape([x,y,x+w*.64,y,x,y+h*.66],'#d6fdff12');
    box(x,y+3,w,2,'#c1ffff35');
  };
  function mountain(y,h,col) {
    let prev=y;
    for(let x=-740;x<730;x+=77) {
      const peak=y-rng()*h-22,base=y+rng()*8;
      shape([x,prev,x+43,peak,x+77,base,x+77,270,x,270],col);
      shape([x+16,peak+(prev-peak)*.62,x+43,peak,x+62,peak+(base-peak)*.56,x+39,peak+13,x+36,peak+21],'#e8feff52');
      prev=base;
    }
  }
  function train() {
    twilight('#100f22','#352a38','#0a121c');
    bricks(47,16,42,'#302e39','#272931');
    for(let x=-640;x<680;x+=154) {
      box(x,67,145,160,'#151a27');disk(x+72,98,70,50,'#121824','#46404a',6);
      box(x+5,109,135,103,'#1f2835');
      for(let i=0;i<4;i++) glass(x+10+32*i,117,26,37,'#85714c','#304350');
      box(x+5,166,137,7,'#975539');box(x+5,175,137,2,'#ffc577');
      for(let j=0;j<3;j++) box(x+12,196+j*6,31,3,'#0f1a25');
      box(x+41,79,62,16,'#040e19');box(x+48,85,47,3,'#db924b');
      box(x+69,113,4,106,'#151724');
      box(x-8,32,13,203,'#100f1b');box(x+4,32,3,204,'#625444');
      stroke([x,111,x+48,48,x+119,48,x+152,94],'#101527',8);
      box(x+38,45,66,4,'#ffc976');light(x+71,53,82,'#ffb75268',.48);
      shape([x+36,48,x+104,48,x+160,222,x-32,222],'#ffcd7020');
      bend(x,61,x,94,x+130,108,x+155,56,'#0b0b14',2);
      for(let i=0;i<2;i++) disk(x-1,139+i*14,4,4,i?'#a5372d':'#ff9057','#090d17',2);
    }
    for(let x=-715;x<715;x+=25) {
      box(x,232,14,20,'#524337');
      shape([x,247,x+10,247,x+6,256,x-4,256],'#daa539');
    }
    for(const y of [224,238]) {box(-720,y,1440,5,'#080c13');box(-720,y,1440,1,'#8d878e');}
  }
  function aquarium() {
    twilight('#072145','#04688a','#101342');
    for(let x=-700;x<=715;x+=138) {
      shape([x-29,0,x+19,0,x-44,257,x-162,257],'#92ffff12');
      box(x-30,0,5,250,'#b9ffff16');
      for(let i=0;i<12;i++) {
        const xx=x+rng()*122-60,y=86+rng()*125;
        disk(xx,y,6,2.6,'#0d3d60');shape([xx+4,y,xx+9,y+3,xx+9,y-3],'#0d3d60');
      }
      for(let i=0;i<17;i++) disk(x-60+rng()*110,32+rng()*188,2,2,null,'#c9faff4d');
    }
    for(let x=-680;x<700;x+=272) {
      disk(x,146,138,129,null,'#09233c',13);disk(x,146,130,122,null,'#4fc1cf',2);
      box(x-141,118,13,145,'#081c38');
      for(let j=0;j<5;j++) box(x-145,135+j*26,21,5,'#285674');
    }
    for(let i=0;i<115;i++) {
      const x=rng()*1430-710,h=8+rng()*57,col=['#16275e','#06435f','#633663','#11716e'][i%4];
      for(let j=0;j<4;j++) bend(x,266,x,245,x+18-j*10,247-h*.5,x+21-12*j,262-h*rng(),col,3+rng()*3);
    }
    light(0,134,280,'#6ce4ff4c',.58);
  }
  function stage() {
    twilight('#170d28','#67233f','#19122b');
    for(let x=-680;x<700;x+=106) {
      glass(x,54,99,187,'#6b3449','#302045');
      for(let j=1;j<7;j++) box(x+14*j,55,2,182,'#220f20');
      for(let j=0;j<5;j++) box(x,57+39*j,100,3,'#241429');
      box(x+4,225,91,6,'#a25544');
    }
    disk(0,134,116,116,'#271e39','#e1a162',5);
    disk(0,134,106,106,gradient(20,194,'#503861','#a94d65','#2d2946'),'#140e22',7);
    disk(0,117,67,67,'#ffc69a99');
    pair(()=>{
      bend(240,168,167,108,155,76,48,92,'#2e1622',7);
      for(let j=0;j<96;j++) {
        const x=55+rng()*140,y=81+(x-108)**2/200+rng()*19;
        disk(x,y,2,2,j%3?'#c84966':'#ffacab');
      }
      for(let x=146;x<650;x+=112) {
        box(x+32,0,13,260,'#240a19');box(x+33,0,3,260,'#bb463c');
        for(let j=0;j<3;j++) bend(x-66,-16,x-34,68-j*8,x+35,104-j*7,x+60,-13,j===2?'#bb3f38':'#5b162b',17);
        const y=80+(x%3)*17;
        light(x,y,56,'#ff512173');box(x-1,0,2,y,'#301226');
        disk(x,y,13,22,'#df493e','#551327',3);disk(x,y,6,19,'#ff8152');
        for(let k=-2;k<=2;k++) box(x-11,y+k*8,22,1,'#561b2199');
        for(const k of [-22,19]) box(x-7,y+k,14,4,'#ffc177');
        box(x-1,y+22,2,16,'#ebb04d');box(x-3,y+34,6,11,'#e12e43');
      }
    });
  }
  function furnace() {
    twilight('#180f1e','#6d251e','#ee5322');
    bricks(0,18,32,'#2d1a25','#351c22');
    for(let x=-645;x<700;x+=180) {
      box(x-41,22,82,216,'#160f20');
      box(x-23,61,46,203,gradient(62,210,'#c43614','#ffbc44','#ff4511'));
      for(let i=0;i<15;i++) box(x-23+rng()*45,64+rng()*143,2,42,'#ffef8444');
      light(x,220,120,'#ff4d18ad');
      for(const dx of [-45,45]) {
        box(x+dx,0,15,256,'#131420');box(x+dx+3,0,6,256,'#593434');
        for(let y=0;y<245;y+=42) box(x+dx-4,y,23,8,'#27202c');
      }
      for(let j=0;j<3;j++) box(x-30,60+j*10,60,4,'#291525');
      chain(x+69,0,16,'#0b101b');bend(x+69,138,x+30,173,x+73,189,x+83,162,'#12101c',7);
      box(x-76,207,150,4,'#1c1421');
      for(let j=0;j<6;j++) box(x-70+j*24,207,3,57,'#1c1421');
    }
    for(let x=-720;x<720;x+=20) shape([x,266,x+10,234+rng()*24,x+25,266],'#1a1421');
  }
  function snow() {
    twilight('#08152f','#214979','#75b7da');
    for(let x=-720;x<720;x+=3) {
      const y=50+30*Math.sin(x*.012)+14*Math.cos(.059*x);
      box(x,y-60,3,88,gradient(y-60,88,'#19b8cb00','#6befcc4a','#a4f5dd0c'));
    }
    sparks(400,'#f1f9ff89');
    light(126,77,93,'#74e9ffff');disk(126,77,31,31,'#def6ff');
    mountain(165,66,'#45648a');mountain(203,61,'#233d62');
    for(let i=0;i<94;i++) {
      const x=rng()*1440-720,y=213+rng()*54,h=35+rng()*91;
      for(let k=0;k<4;k++) {
        const b=y-h+k*h*.20,w=h*(.09+k*.045);
        shape([x,b,x-w,b+.44*h,x+w,b+.44*h],'#102942');
        shape([x,b,x-w*.7,b+.32*h,x,b+.26*h,x+w*.55,b+.30*h],'#81b7cf92');
      }
    }
    for(let x=-720;x<720;x+=80) disk(x,269,105,20+rng()*13,'#cee8fa');
  }
  function temple() {
    twilight('#172558','#466898','#cea4b0');
    for(let i=0;i<240;i++) {
      const x=rng()*1440-720,y=rng()<.36?rng()*62:rng()*59+204;
      disk(x,y,50+rng()*58,19+rng()*16,y<75?'#17193858':'#f8d2bb52');
    }
    for(let x=-650;x<680;x+=166) {
      const y=119+rng()*74;
      shape([x-43,y,x+34,y,x+12,y+23,x-3,y+42],'#253457');
      box(x-46,y-5,84,7,'#bfaa9b');
      for(let j=0;j<5;j++) box(x-32+j*14,y-33,6,28,'#988e9c');
      shape([x-42,y-31,x-4,y-47,x+35,y-31],'#d9b588');
    }
    pair(()=>{
      for(let i=0;i<4;i++) at(193+i*163,264,i%2?.085:-.045,()=>{
        const h=i%2?140:211;
        box(-18,-h,37,h,gradient(-h,h,'#baadad','#47486d'));
        for(let j=-12;j<=12;j+=8) box(j,-h,4,h,'#1a24435a');
        for(const y of [-24,-33,-h+6,-h+16]) box(-26,y,52,6,'#d8b078');
        stroke([-17,-h+25,6,-h+51,-7,-h+65,9,-h+112],'#282a4b',3);
        jewel(0,-h+11,7,12,'#824f28','#fff6a6');
      });
    });
  }
  function concert() {
    twilight('#0c0d25','#4b274d','#190f2c');
    for(let x=-640;x<720;x+=320) {
      for(let j=-12;j<=12;j++) {
        const y=42+Math.abs(j)*9;
        box(x+j*11,y,10,240-y,'#503a54');box(x+j*11+1,y,4,240-y,'#b78968');
        box(x+j*11,y+8,9,13,'#251731');box(x+j*11,y,9,3,'#fad585');
      }
      box(x-148,207,296,42,'#211326');
      for(let k=0;k<4;k++) bend(x-160,-32,x-110,84+k*8,x+68,64+k*7,x+160,-16,k===3?'#c38a72':'#661739',k===3?3:15);
      for(let j=0;j<8;j++) bend(x+164,-20,x+138,149,x+108+j*10,161,x+104+j*11,239,j%2?'#431335':'#7b2043',12);
      const l=x+148;box(l,0,3,96,'#99755c');light(l,100,69,'#ffb262a0');
      for(let j=-3;j<=3;j++) {
        const xx=l+j*12,y=95+Math.abs(j)*4;
        bend(l,114,l,y+28,xx,y+10,xx,y,'#e5ac65',2);
        jewel(xx,y-5,3,7,'#e8a044','#fff5b6');
      }
    }
  }
  function library() {
    twilight('#0b0b22','#402764','#100e2c');
    light(0,105,235,'#714cdd');
    sparks(650,'#dabcff99');
    for(let n=0;n<4;n++) disk(0,139,63+n*27,63+n*27,null,'#c392de61',1.4);
    pair(()=>{
      for(let j=0;j<5;j++) at(147+j*112,0,.08,()=>{
        box(0,0,108,275,'#130f2d');
        for(let k=0;k<7;k++) {
          for(let x=4;x<103;x+=6) {
            const h=15+15*rng(),y=(k+1)*38;
            box(x,y-h,5,h,['#422953','#523263','#314061','#64344b','#453266'][Math.floor(rng()*5)]);
            box(x,y-h+4,5,2,'#dcbd8366');
          }
          box(0,37+k*38,111,4,'#a16a5a');
        }
        box(0,0,5,275,'#2b1937');box(2,0,1,275,'#eeaa6f');
      });
    });
    for(let i=0;i<25;i++) at(rng()*640-320,rng()*211+17,rng()*3,()=>{
      box(-10,-7,20,14,'#6c487f');box(-7,-7,14,13,'#dfc6ae');box(-1,-7,2,14,'#996c67');
    });
  }
  function shaft() {
    const sky=['#173550','#815133','#503d76'][world];
    twilight('#050b16',sky,'#070818');
    for(let x=-710;x<720;x+=54) {
      box(x,0,3,263,'#050b14');box(x+4,0,1,263,'#c2ffff4f');
      for(let y=0;y<264;y+=64) stroke([x,y,x+54,y+64,x+54,y],'#0d1727',3);
    }
    for(let i=-5;i<=5;i++) {
      const x=i*143,y=20+Math.abs(i%3)*24;
      at(x,y,Math.sin(i)*.12,()=>{
        const glowColor=['#7dffe6','#ff955e','#ba90ff'][(i+6+world)%3];
        box(-49,-9,98,155,'#0e1626');box(-45,-4,90,148,'#324058');
        glass(-40,3,80,133,glowColor,'#292749');
        for(let k=-39;k<39;k+=7) {
          const h=20+65*rng();box(k,136-h,7,h,'#131929');
          for(let j=1;j<h/7;j++) if(rng()<.55) box(k+2,136-h+j*6,2,3,glowColor);
        }
        box(-37,4,8+13*rng(),132,'#253146');box(25,4,14,132,'#253146');
        box(-12,-9,24,5,glowColor);light(0,0,29,glowColor+'88');
      });
    }
  }
  [null,train,aquarium,stage,furnace,snow,temple,concert,library,shaft][tier]();
  box(-720,0,1440,BASE,gradient(0,BASE,'#040c2244','#080b1d11','#07082057'));
  box(-720,BASE,1440,100,gradient(BASE,94,'#16162b','#080f20'));
  const tile=[0,31,40,47,36,45,51,19,38,61][tier];
  for(let x=-720;x<720;x+=tile) {
    box(x,BASE,tile-2,11,theme+'66');box(x,BASE,tile-1,2,theme);
    box(x,BASE+12,tile-2,4,'#080d1c');
    if(tier===7) box(x,BASE,17,11,'#fbdfc7');
    if(tier===1) shape([x,BASE+1,x+11,BASE+1,x+5,BASE+10,x-6,BASE+10],'#f7bd43');
    if(tier===4 || tier===9) box(x+4,BASE+16,tile-10,3,theme+'77');
    if(tier===5) shape([x,BASE+5,x+8,BASE+27,x+14,BASE+3],theme+'88');
    if(tier===3 || tier===6 || tier===8) jewel(x+tile/2,BASE+17,4,6,'#464576',theme);
  }
  return c.canvas;
}
