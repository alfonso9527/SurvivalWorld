import { drawHound } from './hounds.js';
import { rect, line, poly, glow, textAt } from './paint.js';
import { summonRoster } from '../src/summon-data.js';
import { spiritHealth } from '../src/summons.js';

// 以腳下中心為原點，每種召喚物共用畫素筆刷。朝向、振翅與光效不參與命中計算。
const spiritInk='#12182f';
function spiritBody(c,s,t) {
  const col=s.color,shape=s.shape,ink=spiritInk;
  const wing=()=> {
    const lift=5*Math.sin(t*9);
    poly(c,[[-2,-12],[-21,-31+lift],[-19,-21+lift],[-25,-23+lift],[-16,-12],[-5,-8]],ink);
    poly(c,[[-4,-12],[-19,-28+lift],[-16,-18+lift],[-21,-20+lift],[-14,-12]],col);
    line(c,-13,-16+lift,-6,-12,'#ffe9a8',2);
  };
  const eye=(x,y)=>{rect(c,x-1,y-1,5,4,ink);rect(c,x,y,3,2,'#7bffeb');};
  if(shape==='python'||shape==='dragon') {
    for(const outline of [true,false]) for(let j=0;j<15;j++) {
      const x=-22+j*2.5,y=-6-Math.sin(t*6+j*.65)*3-Math.max(0,j-9)*2;
      if(outline) rect(c,x-2,y-3,8,9,ink);
      else {
        rect(c,x,y-2,5,6,col);rect(c,x,y+2,5,2,'#ffefaa');
        if(j%3===0) rect(c,x,y-2,2,3,shape==='dragon'?'#ee9041':'#258b73');
      }
    }
    if(shape==='dragon') {wing();line(c,13,-22,7,-30,col,2);line(c,17,-20,15,-30,col,2);}
    rect(c,10,-22,15,10,ink);rect(c,11,-21,13,7,col);eye(17,-20);
    line(c,25,-15,29,-14,'#fe6373');return;
  }
  if(shape==='crane'||shape==='phoenix') {
    if(shape==='phoenix') for(let j=0;j<3;j++) line(c,-4,-10,-29,-12+j*7+Math.sin(t*5)*4,['#ff574d','#ffbd44','#fff099'][j],3);
    else for(const j of [-2,2]) line(c,-3,-8,-13+j,-1,'#f1b674',1);
    rect(c,-10,-15,18,10,ink);rect(c,-9,-14,16,8,col);wing();
    line(c,5,-12,9,-23,col,4);rect(c,8,-26,10,8,ink);rect(c,9,-25,8,6,col);
    rect(c,10,-28,6,3,'#ff544b');eye(13,-24);poly(c,[[18,-23],[26,-20],[18,-20]],'#ffc649');return;
  }
  const rabbit=shape==='rabbit',horse=shape==='horse',bull=shape==='bull',ram=shape==='ram';
  const fur=s.fur??col;
  const tail=2*Math.sin(t*7);
  if(horse) {
    ['#ff747c','#ffad63','#ffdf6c','#95fb87','#76ebfa','#8589ff','#eb91ff'].forEach((v,j)=>{
      line(c,-8,-16+j,-22,-20+tail+j*2,v,2);rect(c,3,-25+j*2,5,2,v);
    });
  } else if(rabbit) rect(c,-14,-11,7,7,'#fff');
  else {
    line(c,-8,-9,-18,-13+tail,ink,5);line(c,-18,-13+tail,-20,-19+tail,ink,5);
    line(c,-8,-9,-18,-13+tail,fur,3);line(c,-18,-13+tail,-20,-18+tail,fur,3);
  }
  const h=horse?6:0;
  for(const x of bull?[0]:[-9,5]) {
    const foot=x+Math.sin(t*10)*Math.sign(x)*2;
    line(c,x,-7-h,foot,-3,ink,4);line(c,x+1,-7-h,foot+1,-3,fur,2);
  }
  rect(c,-11,-14-h,22,11,ink);rect(c,-10,-13-h,20,8,fur);
  rect(c,-6,-7-h,12,2,'#e2caad');rect(c,5,-18-h,6,10,fur);
  if(s.fur) {line(c,-9,-13,4,-13,col,1);line(c,-19,-17+tail,-21,-20+tail,col,2);}
  if(horse) {
    for(const [i,v] of ['#ff6561','#ffd05e','#91ff99','#67d6ff','#db90ff'].entries()) line(c,5,-23+i*2,-4,-27+i*2,v,2);
  }
  if(shape==='tiger') {wing();for(const x of [-7,-2,3]) rect(c,x,-13,2,5,ink);}
  c.save();c.translate(0,-h);
  if(horse) {rect(c,7,-22,7,10,ink);rect(c,8,-22,5,10,fur);c.translate(3,-5);}
  if(rabbit) {
    for(const x of [5,12]) {rect(c,x,-30,5,13,ink);rect(c,x+1,-29,3,12,'#ffa5bd');}
  } else if(horse) {
    poly(c,[[4,-16],[3,-22],[10,-17]],ink);
    line(c,8,-17,16,-18,'#fa86ad',2);
  } else if(bull || ram) {
    for(let i=0;i<(ram?4:2);i++) {
      const x=4+i*(ram?4:11);
      line(c,x,-18,x-4,-27+i%2*3,'#fff0b0',3);
    }
  } else {
    poly(c,[[4,-15],[3,-24],[10,-19],[16,-24],[17,-15]],ink);
    poly(c,[[5,-17],[5,-21],[10,-17],[15,-21],[15,-17]],fur);
  }
  rect(c,3,-18,15,12,ink);rect(c,4,-17,13,10,fur);rect(c,14,-12,7,5,ink);
  if(horse) {rect(c,15,-12,9,6,ink);rect(c,16,-11,7,4,'#f5baac');rect(c,21,-10,2,1,ink);}
  rect(c,13,-11,6,3,'#fff2ce');eye(12,-15);rect(c,4,-8,11,2,'#fa645c');rect(c,10,-7,3,3,'#ffdb70');
  c.restore();
}
export function drawSpirits(c,p,t,strikes) {
  const a=p.pack;
  if(!a?.active) return;
  a.units.forEach((u,i)=>{
    if(!u.hp) return;
    const s=summonRoster[a.tier].members[i];
    if(s.shape==='hound') return drawHound(c,p,u,i,s,t,strikes?.get(u));
    const flying=['crane','phoenix','dragon'].includes(s.shape);
    const x=Math.round(p.x+u.dx),y=Math.round(p.y-(flying?25+Math.sin(t*4)*4:i*5));
    const dir=u.flash?Math.sign(u.aim-u.dx)||p.dir:p.dir;
    c.save();c.translate(x,y);
    glow(c,0,-9,22,a.rally?'#ff84d5b0':s.color+'55');
    if(u.flash) {
      const special=u.skill>4;
      line(c,0,-12,u.aim-u.dx,-16,special?s.color:'#fff6ca',special?3:1);
      if(special) textAt(c,s.skill,0,-43,10,'#fff7c3');
    }
    c.save();c.scale(dir,1);spiritBody(c,s,t+i);c.restore();
    rect(c,-13,-36,26,4,spiritInk);rect(c,-12,-35,24*u.hp/spiritHealth(a.tier),2,a.focus?'#ffc277':'#6dffcd');
    c.restore();
  });
}
