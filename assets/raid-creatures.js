import { raidBrush } from './raid-brush.js';
import { textAt } from './paint.js';

// 局部原點是軀幹，腳底約在下方 94。巨獸與獵王朝向鎖定的一側。
export function paintBeast(c,d,t,wind,hit) {
  const {box,disk,stroke,shape,bend,at,pair,light,jewel,gradient,star}=raidBrush(c);
  const dark='#100f22',bone='#fff0c5',brass='#efa557',steel='#536379';
  const r=d.room,sway=Math.sin(t*3.2),bob=sway*3+wind*7-hit*8;
  function wheel(x,y) {
    at(x,y,r.rush?t*10:0,()=>{
      disk(0,0,17,17,'#172334','#050b18',4);
      disk(0,0,14,14,null,'#a7774a',3);
      for(let i=0;i<4;i++) at(0,0,i*.785,()=>box(-2,-13,4,26,'#896346'));
      disk(0,0,6,6,brass,dark,2);
    });
  }
  function boar() {
    for(const x of [-34,35,69]) {
      shape([x-24,25,x+12,23,x+9,65,x-11,81,x-26,68],'#493447',dark,4);
      wheel(x,75);
    }
    at(0,bob,0,()=>{
      // 火車頭、破甲後露出的鍋爐與背鬃。
      for(let i=0;i<8;i++) {
        const x=-51+i*17,y=-58+Math.abs(3-i)*7;
        shape([x-10,y+27,x+11,y-7,x+8,y+16,x+20,y+35],'#452236',dark,3);
      }
      disk(18,13,79,53,gradient(-41,103,'#924528','#431e2c','#171829'),dark,4);
      for(let x=0;x<=78;x+=14) {
        box(x,-13,8,43,'#1b1523');
        box(x+2,-9,4,33,r.plates?'#ff8534':'#ffff78');
      }
      for(let i=0;i<r.plates;i++) {
        const x=10+i*25;
        shape([x-13,-33,x+10,-30,x+26,-6,x+28,31,x+10,42,x-12,28],steel,dark,4);
        stroke([x-10,-29,x+8,-24,x+20,-6],'#bdb4a0',4);
        for(const y of [5,22]) disk(x+12,y,3,3,brass,dark);
      }
      box(-3,-75,23,45,'#2a2f40');box(-8,-79,33,10,steel);box(-8,-74,33,4,brass);
      for(let j=0;j<5;j++) {
        const u=(t*1.2+j*.2)%1;
        disk(7+u*40,-82-u*27,3+u*13,4+u*7,'#f6d8ac54');
      }
      at(-36,5+hit*13,-.09-wind*.08,()=>{
        for(let i=0;i<4;i++) shape([0,-42+i*20,54,-60+i*20,32,5+i*17],'#872f2a',dark,3);
        shape([-56,-31,-28,-47,14,-39,36,-8,30,23,4,56,-55,50,-72,19],'#904438',dark,4);
        shape([0,-35,25,-60,26,-20],'#ef9970',dark,5);
        shape([-64,-30,-12,-55,14,-39,14,-22,-19,-8,-59,-6],steel,dark,4);
        stroke([-61,-28,-15,-49,7,-39],'#efcc85',3);
        disk(-28,-34,13,13,'#ffae40',dark,4);disk(-28,-34,8,8,'#fffac1');
        light(-28,-34,34,'#ffb531b0');
        shape([-42,3,5,-14,-15,11,-36,14],'#170e19',dark,3);
        shape([-37,4,-5,-7,-19,6],'#ff4d27');star(-25,3,6,'#ffdf5e');
        shape([-79,10,-62,3,-27,8,-25,36,-42,43,-75,37],'#c38166',dark,4);
        for(const x of [-68,-48]) disk(x,23,5,10,dark,'#e49c74',1);
        shape([-59,45,-88,19,-87,43,-74,62,-43,63],'#f4cb88',dark,3);
        shape([-11,26,-41,53,-64,53,-82,32,-79,55,-61,71,-31,69,6,44],bone,dark,4);
        stroke([-60,68,-34,65,2,43],brass,4);
      });
      box(11,47,80,9,dark);box(20,49,57,3,brass);
    });
  }
  function queen() {
    const cyan='#79ffed',pink='#ffadff';
    at(0,bob-13,0,()=>{
      for(let i=-4;i<=4;i++) {
        const x=i*14,k=11*Math.sin(t*2+i),end=96-Math.abs(i)*5;
        for(const [color,w] of [['#243060',9],['#92e9ffc9',5],[i%2?pink:cyan,1.5]])
          bend(x,-8,x*1.7+k,33,x*.44-k,70,x*1.38+k,end,color,w);
        jewel(x*1.38+k,end,3,8,'#5286ce',cyan);
      }
      light(0,-9,106,'#00e1eea1');
      disk(0,-19,74+2*sway,53,gradient(-74,100,'#deffff','#5cdbeae0','#773edfd9','#151e53a3'),'#10264e',4);
      for(let i=-4;i<5;i++) {
        bend(0,-67,i*15,-58,i*19,-25,i*16,4,'#ceffffa1',1.5);
        disk(i*15,9-Math.abs(i)*2,14,11,'#805cda8c',cyan,2);
        star(i*15,7-Math.abs(i)*2,3+i%2,pink);
      }
      pair(()=>{
        bend(7,-59,42,-56,27,-78,53,-77,'#4e2867',7);
        bend(7,-59,42,-56,27,-78,53,-77,pink,3);
        stroke([26,-62,30,-84,40,-89],pink,4);stroke([39,-75,42,-88],pink,3);
        shape([0,-62,16,-88,25,-65,49,-72,34,-52,0,-48],brass,dark,2);
        bend(16,-23,61,25,17,42,67,65,'#454aaa',13);
        bend(16,-23,61,25,17,42,67,65,cyan,4);
      });
      jewel(0,-69,11,22,'#608dff',cyan);
      disk(0,-21,29,38,'#273779c9','#7cf4ff',2);
      disk(0,-23,16,18,'#ffe0db',dark,2);
      pair(()=>{
        shape([0,-43,17,-40,23,-25,19,-8,9,-27,-1,-16],'#5064b4',dark,2);
        stroke([4,-19,10,-21],dark,2);
        shape([0,-4,16,-8,14,9,34,52,5,39,-1,67],'#424ba4','#a0ebff',2);
        bend(12,1,42,9,44,32,54,24-24*wind,cyan,6);
      });
      jewel(0,15,12,23,'#4ce7d3','#fff9ed');light(0,12,30,'#71fff5c0');
    });
  }
  function titan() {
    const fire=r.heat>=70?'#ffec75':'#ff672d',rock=r.heat>=70?'#9e382b':'#393142';
    pair(()=>{
      shape([8,36,39,30,60,81,68,92,19,92],rock,dark,5);stroke([25,49,51,68,35,79,60,88],fire,3);
    });
    at(0,bob*.6,0,()=>{
      pair(()=>{
        for(let i=0;i<2;i++) {
          const x=i?84:66,y=i?37:-36;
          const lift=wind*(i?34:22),slam=hit*(i?12:71);
          stroke([25,-28+29*i,58,y+22,x,y-lift+slam],dark,30);
          stroke([25,-28+29*i,58,y+22,x,y-lift+slam],fire,15);
          at(x,y-lift+slam,.18+sway*.08,()=>{
            shape([-23,-14,-11,-30,12,-27,29,-9,22,17,3,28,-18,12],rock,dark,4);
            shape([-20,-13,-10,-26,6,-23,-9,-3],'#907264');
            stroke([19,-20,3,-10,10,3,-9,19],fire,3);
            for(let j=-1;j<=1;j++) {
              box(-10+j*13,5,14,25,dark);box(-8+j*13,8,10,18,rock);box(-7+j*13,21,8,3,fire);
            }
          });
        }
        shape([0,-48,60,-61,46,13,21,54,0,59],rock,dark,5);
        stroke([0,-37,47,-52,37,-25,47,-16],fire,4);
        shape([8,-48,37,-88,31,-41],'#5f4550',dark,3);
      });
      disk(0,7,38,41,'#742321',dark,5);
      disk(0,7,29,32,gradient(-20,61,'#a92715','#ff6d27','#fff76c'),brass,3);
      for(let x=-20;x<=20;x+=10) box(x-2,-15,5,46,dark);
      light(0,13,44+r.heat*.22,fire+'ac');
      shape([-21,-60,0,-81,21,-60,15,-32,0,-23,-15,-32],rock,dark,4);
      pair(()=>shape([4,-45,18,-55,13,-43,5,-40],'#fff9a5'));
      jewel(0,-63,6,13,'#fb382b',fire);
      for(let i=0;i<9;i++) {const u=(t+i*.13)%1;box(Math.sin(i*56)*30,-38-u*60,2,6,fire);}
    });
  }
  function tiger() {
    const ice='#95eaff',pelt='#e9f2f1',gray='#7788a7';
    bend(36,22,119,59,134,-63,88,-63+sway*21,dark,15);
    bend(36,22,119,59,134,-63,88,-63+sway*21,ice,9);
    for(let i=0;i<4;i++) {
      const x=-58+i*38;
      shape([x-17,19,x+12,23,x+22,55,x+6,79,x+5,90,x-24,90,x-24,78,x-13,61],i%2?pelt:gray,dark,3);
      for(let j=0;j<3;j++) shape([x-22+j*8,79,x-12+j*8,85,x-26+j*8,94],ice,dark,1);
    }
    at(4,9+bob*.58,-wind*.12,()=>{
      disk(7,2,79,48,gradient(-41,83,pelt,'#a2bdd3',gray),dark,4);
      for(let j=0;j<4;j++) {
        const x=j*17;
        shape([x,-41+j*4,x+15,-39+j*4,x+6,3+j*3,x+2,-13,x-12,-3],'#333d5a');
      }
      for(let j=0;j<11;j++) {
        const y=22+30*Math.sin(Math.PI*j/10);
        disk(-28+j*12,y,8,5,null,dark,4);disk(-28+j*12,y-1,8,5,null,'#a19d97',2);
      }
      at(-46,-14-wind*5+hit*15,.04*sway,()=>{
        for(let i=0;i<3;i++) {
          const x=-45+i*27;
          shape([x-3,-12,x-11,-60+i*6,x+25,-38,x+21,-10],pelt,dark,3);
          shape([x+3,-29,x-5,-50+i*6,x+13,-32],gray);
          shape([x+12,-10,x+20,-69+i*8,x+37,-34,x+32,-7],pelt,dark,3);
        }
        shape([-49,-23,-2,-48,39,-35,56,-6,34,2,50,13,29,18,39,32,15,28,-9,51,-55,35,-64,6],pelt,dark,4);
        shape([-18,-39,-4,-28,-2,-14,18,-41,20,-21,40,-24,15,8,-5,11],'#31405c');
        shape([-53,22,-7,14,-16,53,-44,55],'#561c42',dark,4);
        for(const x of [-53,-17]) {
          shape([x,16,x+18,14,x+13,46,x-8,68,x+2,39],ice,dark,3);
          stroke([x+7,22,x+7,42,x-3,57],'#fff',3);
        }
        disk(-42,12,18,14,pelt,dark,2);
        shape([-63,6,-40,6,-51,17],dark);
        for(let j=0;j<5;j++) {
          const x=-51+j*14;
          at(x,-10+j*.55,.43,()=>jewel(0,0,11,17+j%2*6,'#3c9adc',ice,'#122746'));
        }
        light(-21,-9,42,'#83fdff93',.4);
      });
    });
  }
  function dragon() {
    const gold='#ffca64',white='#fff4d9',sky='#7e98c9',electric='#a5f8ff';
    at(0,bob*.8,0,()=>{
      for(let i=0;i<19;i++) if(i%5) at(0,-16,i*.331+t*.14,()=>{
        box(-9,-75,18,5,gold);box(-7,-74,12,2,white);
        if(i%3===0) jewel(0,-81,3,10,gold,white);
      });
      pair(n=>{
        at(20,-12,-.19+sway*.105-wind*.32,()=>{
          shape([0,14,21,-38,102,-65,80,-31,94,-32,67,6,80,3,47,34,55,41,11,52],sky,dark,4);
          for(let j=0;j<4;j++) {
            const x=96-j*13,y=-61+32*j;
            shape([7,16,28,-24,x,y,x-18,y+27],j%2?white:'#d6ddf0',dark,1.5);
            stroke([9,12,25,-31,x,y],gold,4);
          }
          stroke([0,2,22,-38,95,-63,77,-39,93,-41,61,-1],electric,3);
        });
        shape([0,-24,38,-1,50,33,27,67,0,79],white,dark,3);
        for(let j=0;j<4;j++) stroke([0,15+j*13,20,7+j*14,29,6+j*14],gold,4);
        at(45,35+hit*13,.2*n,()=>{
          disk(0,0,12,19,gold,dark,3);
          for(let j=0;j<3;j++) shape([j*9-15,7,j*9-3,9,j*8-18,31],white,dark,2);
        });
      });
      bend(0,71,61,112,147,8,75,5,dark,17);bend(0,71,61,112,147,8,75,5,white,10);
      jewel(77,6,11,15,sky,gold);
      pair(()=>{
        shape([0,-43,22,-47,54,-83,34,-24,54,-36,31,3,38,9,5,28],white,dark,3);
        shape([16,-36,47,-72,29,-29],gold);
        shape([3,-10,32,-22,17,2,8,1],dark);
        shape([8,-8,25,-15,16,-5],electric);
      });
      shape([-15,5,0,-24,15,5,12,21,0,30,-12,21],white,dark,3);
      jewel(0,-31,10,21,'#438cbf',gold);
      for(const x of [-5,5]) disk(x,14,2,3,dark);
      if(r.shield) {
        const col=r.shield>0?'#ff9e83':'#77ebff';
        disk(0,0,92,85,col+'14',col,2);disk(0,45,14,14,dark,col,2);
        textAt(c,r.shield>0?'＋':'−',0,45,20,col);
      }
    });
  }
  ({1:boar,2:queen,4:titan,5:tiger,6:dragon})[d.tier]();
}
