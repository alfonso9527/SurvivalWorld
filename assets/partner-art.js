import { petOf, mountOf, mounted } from '../src/partner-data.js';
import { petPositions } from '../src/pet-work.js';
import { beastPosition } from '../src/mount-battle.js';
import { BASE } from '../src/data.js';

// 小夥伴以輪廓、耳角、尾羽和行囊拼成像素分層。所有動作共用腳底錨點。
const partnerFurs=[
  ['#824128','#d67639','#ffbd69','#ffedbd'],['#996783','#f0a9c2','#ffe4ec','#fff9eb'],
  ['#995020','#ed9839','#ffdc60','#fff5cb'],['#8f3331','#ec6740','#ffaf52','#fff0d4'],
  ['#24547a','#24a2b2','#74ece1','#dfffff'],['#493d99','#737ee9','#84e4ff','#ffec9f'],
  ['#694032','#ad6d41','#ebad72','#fff2c8'],['#375373','#799abb','#c6dded','#fbf6dd'],
  ['#283f65','#5989aa','#afd8fa','#ffe196'],['#854346','#db624b','#efc077','#fff5db'],
  ['#554b7e','#8d70b6','#eaafff','#ffe3a5'],['#904622','#dd963b','#ffe274','#fff6b0'],
  ['#533139','#945749','#d58d5a','#ffe3a1'],['#302932','#645163','#ad8272','#ffe29e'],
  ['#394469','#6c7d9b','#b1c5db','#f8e7b2'],['#56332f','#996036','#deab5f','#fff0d1'],
  ['#31409a','#875ddd','#e599ff','#aefffb'],['#212f71','#494fc2','#769dff','#bcfdfa'],
  ['#253a5c','#4f7095','#91bce0','#e0f7ff'],['#384763','#748cad','#bbc9da','#ffd179'],
  ['#64302c','#c86c28','#ffc74f','#bffffc'],['#832531','#d33b26','#ff8935','#ffe77a'],
  ['#2c2358','#584295','#987cec','#5dfcfa'],['#133867','#1167a1','#56d9e7','#ffe084'],
  ['#635788','#b9b9d8','#eaf5ff','#f9d583'],['#763467','#cd6290','#ffafd1','#fff3c1'],
  ['#575d98','#9babdc','#ebeaff','#fada80'],['#2d2867','#6351c6','#b994ff','#68ffea'],
  ['#163f72','#176baa','#7bbafb','#fff4b9']
];
const palShapes=[
  'squirrel','bunny','bird','fox','sprite','dragon','dog','wolf','bird','fox','sprite','lion',
  'bear','ape','rhino','bird','sprite','whale','wolf','rhino','cat','lion','mare','dragon','stag','fox','mare','stag','whale'
];
const furBody=['...000000000...','..03332222220..','.0322222222220.','032211111122220','022111111112210','021111111111210','011111122222110','.0111223333110.','..00001111000..','......0000.....'];
const furHead=['...000000...','..03333220..','.0322222220.','032222222220','022211123220','021123223110','012211230100','012222230440','.0112233440.','..00114440..','....00000...'];
const furWing=['000.............','043000..........','043333000.......','.0434443300.....','..0233344330....','.003222343330...','..034332233220..','...00222333310..','....0333332110..','.....00111100...','.......0000.....'];
const furPlume=furWing.slice(4,9);
const furTail=['..00000..','.0443330.','043322230','032100230','0320.0220','03210000.','.02210...','..032100.','...022110','....00110','......00.'];
const furHorn=['...40..','0.0404.','0404040','.04440.','..040..','...040.','...040.','....00.'];
const furLeg=['01120','01220','0120.','010..','0120.','01440','00000'];
const furBag=['.00000.','0433340','0422240','0114110','0214120','0111110','.00000.'];
const palPixels=new Map();
function furStamp(c,rows,x,y,colors){
  if(!palPixels.has(rows)){
    const pixels=[];
    rows.forEach((r,j)=>{
      for(let i=0,next;i<r.length;i=next){
        next=i+1;while(r[next]===r[i])next++;
        if(r[i]!=='.')pixels.push([i,j,next-i,Number(r[i])]);
      }
    });
    palPixels.set(rows,pixels);
  }
  for(const [i,j,w,k] of palPixels.get(rows)){c.fillStyle=colors[k];c.fillRect(x+i,y+j,w,1);}
}
const palEar=['00...','030..','0320.','02110','01110'];
const palRabbit=['00.00.','030030','032032','012012','012012','011011','011011'];
const palMane=['...40.....','..430.40..','04334430..','.03223330.','043211230.','.03212230.','043221330.','.0332230..','..04330...','...040....'];
const palSpike=['.....04','...0430','004430.','0430...','030....'];
function partnerFigure(c,o,x,y,t,dir,zoom,move=0,air=false,attack=0,load=false){
  const idx=o.group<3?o.group*6+o.i:o.group===3?18+o.i:24+o.i;
  const color=['#111627',...partnerFurs[idx]],kind=palShapes[idx];
  const flying=['bird','sprite','whale'].includes(kind),winged=flying || kind==='dragon' || o.id==='t2';
  const pace=t*(10+move*6),bob=Math.round(Math.sin(t*4)+(flying?Math.sin(t*5)*1.2:move*Math.cos(pace*2)));
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(dir*zoom,zoom);
  const ink=(rows,u,v)=>furStamp(c,rows,u,v,color);
  const dot=(k,u,v,w=1,h=1)=>{c.fillStyle=color[k];c.fillRect(u,v,w,h);};
  const tilt=attack>.2?2:0;
  if(!flying)for(let j=0;j<4;j++){
    const a=pace+(j===0 || j===3?Math.PI:0),lift=air?2:Math.round(move*Math.max(0,Math.sin(a))*2);
    ink(furLeg,(j<2?-8:2)+j%2*2+Math.round(Math.cos(a)*move*2),-7-lift);
  }
  c.translate(tilt,bob-(flying?3:0));
  if(kind==='fox' || kind==='squirrel'){
    if(kind==='fox'){ink(furTail,-14,-22);ink(furTail,-19,-14);}
    ink(furTail,-16,-18+Math.round(Math.sin(t*6)));
  }else if(kind==='whale'){
    ink(furWing,-20,-13);ink(furWing,-19,-18);ink(furBody,-13,-14);
  }else if(!['ape','bear','sprite'].includes(kind)){
    ink(furPlume,-17,-12+Math.round(Math.sin(t*6)));
  }
  ink(furBody,-8,-14);
  if(kind==='dragon'){
    ink(palMane,-13,-16);ink(furHorn,5,-26);
    if(o.group===3){ink(furHorn,10,-25);ink(palSpike,11,-21);}
  }
  if(kind==='lion' || kind==='mare' || kind==='dragon')ink(palMane,-1,-20);
  if(kind==='stag'){ink(furHorn,0,-25);ink(furHorn,6,-26);}
  if(kind==='bunny')ink(palRabbit,4,-23);
  if(['cat','wolf','fox','squirrel','stag','mare','dog'].includes(kind)){
    ink(palEar,8,-20);ink(palEar,2,-20);
  }
  ink(furHead,2,-18);
  if(kind==='bear' || kind==='ape'){dot(0,1,-18,4,4);dot(2,2,-17,2,2);}
  if(kind==='dog')ink(furLeg,2,-16);
  if(kind==='bird')dot(4,13,-12,3,2);
  if(kind==='rhino'){ink(palSpike,11,-16);dot(1,1,-16,10,2);dot(3,3,-16,8,1);}
  if(kind==='cat'){for(const u of [-6,-3,2,6])dot(0,u,-12,1,2);}
  if(kind==='lion')ink(palMane,1,-17);
  if(kind==='whale'){dot(3,4,-14,8,3);dot(4,8,-17,2,1);}
  dot(0,10,-13,2,2);dot(4,10,-13);dot(0,13,-11,2);
  if(kind==='dragon' && o.group===3){
    dot(0,11,-12,8,5);dot(2,12,-12,6,2);dot(4,16,-12,2);dot(4,13,-9,4);
    dot(0,16,-11,1,1);dot(4,9,-15,3);dot(4,12,-14,2);
    dot(4,17,-8,3);dot(4,19,-9,2);dot(4,20,-11,1,2);
    dot(3,14,-7,2,2);dot(3,15,-5,1,2);
  }
  if(winged)ink(furWing,-14,-20+Math.round(Math.sin(t*8)*3));
  if(kind==='sprite'){ink(furWing,0,-22);dot(4,7,-20,5);dot(4,9,-22,1,5);}
  if(o.group>=3){dot(0,-6,-15,9,3);dot(4,-5,-15,7);dot(1,-4,-14,6,2);dot(4,1,-12,1,4);}
  if(o.group===2 || load)ink(furBag,-7,load?-18:-14);
  if(o.group===1){dot(4,2,-9,6);dot(3,5,-8,2,2);}
  if(o.group===4 || o.i===5)for(let j=0;j<5;j++)dot(4,-16+j*5,-Math.round((t*13+j*7)%22));
  c.restore();
}
export function paintPartner(canvas,o){
  const c=canvas.getContext('2d');
  c.clearRect(0,0,84,64);partnerFigure(c,o,44,58,.4,1,2);
}
export function drawPartners(c,s,p,t,stride){
  if(!p.partners || s.travel || s.dead)return 0;
  const poses=petPositions(p),b=p.partners,m=mountOf(p);
  for(let g=0;g<3;g++){
    const pet=petOf(p,g);
    if(!pet)continue;
    const v=poses?.[g],aim=v?.target && !p.guild && !s.duel;
    const x=aim?v.x:p.x-((m?53:27)+g*30)*p.dir,fly=pet.i>=2 && (g!==2 || pet.i>=3);
    partnerFigure(c,pet,x,(aim?BASE:p.y)-(fly?22+g*4:0),t+g,aim?Math.sign(x-p.x)||1:p.dir,1,aim?1:stride,fly,g===2?0:.1,g===2 && b.freight.length);
  }
  if(!m)return 0;
  const r=mounted(p),v=beastPosition(p);
  if(!r && !m.attack)return 0;
  const x=r?p.x:v?.x??p.x-p.dir*51,y=r?p.y:v?BASE:p.y,dir=r?p.dir:v?.dir??p.dir;
  const phase=v?.flash??0;
  c.save();
  if(phase>0){
    const colors=['#ff937d','#ffe3a1','#80eaff','#ff9356','#df99ff','#78ffff'];
    c.globalAlpha=Math.min(1,phase*5);c.fillStyle=colors[m.i];
    c.shadowBlur=6;c.shadowColor=c.fillStyle;
    for(let i=0;i<=38;i++){
      const u=i/38;
      const px=Math.round(x+(v.tx-x)*u),py=Math.round(y-25+(v.ty-y+25)*u-Math.sin(u*Math.PI)*(10+phase*60));
      c.fillRect(px,py,4,2);if(!(i%3))c.fillRect(px-3,py+(i%5-2)*4,2,2);
    }
    c.font='bold 12px sans-serif';c.textAlign='center';c.fillText(v.skill,x,y-78);
  }
  c.restore();
  partnerFigure(c,m,x+dir*6,y,t,dir,3,r?stride:v?.target?1:0,!p.grounded,phase);
  if(m.attack){
    c.fillStyle='#162133';c.fillRect(x-17,y+2,34,4);
    c.fillStyle='#79edbe';c.fillRect(x-16,y+3,Math.ceil(32*b.mounts[m.id].hp),2);
  }
  return r?35-3*Math.round(Math.sin(t*4)+stride*Math.cos(t*(10+stride*6)*2))+(m.id==='t4'?10:0):0;
}
