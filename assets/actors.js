import { fabrics, tailorHead, drawAccessory, tailoredCoat } from './fashion.js';
import { rect, line, poly, glow, surface } from './paint.js';

// 外套與兜帽、髮色、臉部共用一張色表。頭像和角色使用同一個圖樣。
const palette = {
  k:'#0b1122',b:'#382439',u:'#924139',r:'#d66225',o:'#f59a22',y:'#ffca40',
  h:'#fff59a',w:'#fff8e9',s:'#c1bdd2',a:'#807da1',p:'#ffc188',f:'#ffe1b2',
  m:'#ee8378',t:'#55f6eb',d:'#234054',g:'#54819c',c:'#abfbff',
};
function sprite(rows,colors=palette) {
  const c=surface(Math.max(...rows.map(s=>s.length)),rows.length);
  rows.forEach((row,y)=>[...row].forEach((k,x)=>{if(colors[k]) rect(c,x,y,1,1,colors[k]);}));
  return c.canvas;
}
const pattern = [
 '...kk.............kk....',
 '..kyykk.........kkyyk...',
 '..khoyyk kkkkkkkyyoyk...',
 '..kybroyyhhhhhhyyubok...',
 '..kyuryooyyyyyyooorryk..',
 '..koryyyhhhhhhhhyyyork..',
 '.kroyyhyyooooooyyhyyork.',
 '.koyoyokkkkkkkkkkoyyoork',
 '.kookkbsswwwwwwwwbkkork.',
 '.krkbasswwwwwwwswwsbbk..',
 '.kkbsaawwwwwswwpswwsbk..',
 'kkkksaswwswwswwppswsk...',
 'kgdkbaswspswppffffpsk...',
 'kctgkaswpfspfkbfpfkbk...',
 'kgtgkabsffpffkwfffkwk...',
 'kddkksapfmfffkkfffkkk...',
 '.kkbkbsfpmmmmffffffmk...',
 '..krbkssppffffbbfffk....',
 '...krrkbssppfffffpk.....',
 '....kkukkkppppppkk......',
 '......kkkkkkkkkk........',
].map(s=>s.replace(' ','k'));
const dyes=[
  palette,
  {...palette,o:'#2bb39f',y:'#79f0ca',r:'#258682',h:'#c8ffe3',u:'#26747d'},
  {...palette,o:'#9358dc',y:'#ca97ff',r:'#6645a6',h:'#f4deff',u:'#512f7a'},
  {...palette,o:'#e74765',y:'#ff88a3',r:'#be374f',h:'#fff2be',u:'#8e2f52'},
];
const heads=dyes.map(colors=>sprite(pattern,colors));
const wardrobeHeads=Object.fromEntries(Object.entries(fabrics).map(([id,v])=>{
  const colors={...palette,u:v.d,r:v.d,o:v.m,y:v.l,h:v.h,t:v.b,g:v.a,c:v.h};
  return [id,tailorHead(id,sprite(pattern,colors))];
}));
export function avatar(c,color=0,hat='') {
  c.imageSmoothingEnabled=false;
  c.clearRect(0,0,64,64);
  if(wardrobeHeads[hat]) c.drawImage(wardrobeHeads[hat],-2,2,68,60);
  else c.drawImage(heads[color],-4,1,72,63);
}
function boot(c,x,y,wear,fabric) {
  rect(c,x-4,y-6,8,9,'#091322');
  rect(c,x-3,y-5,6,5,'#375077');
  rect(c,x-4,y,10,5,'#091322');
  rect(c,x-3,y+1,7,2,'#ad573b');
  rect(c,x-3,y+3,8,1,'#f4b74b');
  if(fabric) {
    rect(c,x-3,y-5,6,5,fabric.d);rect(c,x-3,y+1,7,2,fabric.m);rect(c,x-3,y+3,8,1,fabric.b);
  }
  if(wear) rect(c,x-3,y-1,7,3,'#60efcf');
}
export function hero(c,p,t,dead,walk=0,stride=0) {
  const bob=p.grounded?Math.round(walk*walk+(1-stride)*Math.sin(t*3)*.75):0;
  const phase=1-p.swing/.34;
  c.save();c.translate(p.x,p.y);c.scale(p.dir,1);
  if(dead) { c.rotate(Math.PI/2); c.translate(-15,-14); }
  if(p.hurt && Math.floor(p.hurt*14)%2===1) c.globalAlpha=.48;
  const look=p.look||{},fabric=fabrics[look.suit];
  if(look.back) drawAccessory(c,look.back,t,bob,stride);
  else {
    const trail=Math.round(Math.sin(t*8)*2);
    const back=26+Math.round(8*stride);
    poly(c,[[-4,-24],[-17,-25],[-back,-23+trail],[-back+6,-21+trail],[-back+1,-17+trail],[-12,-20],[-4,-17]],'#761833');
    poly(c,[[-4,-24],[-17,-24],[-back,-23+trail],[-back+7,-21+trail],[-back+4,-19+trail],[-13,-22],[-4,-18]],'#ff5251');
  }
  boot(c,-4+Math.round(walk*6),-5-Math.max(0,walk*5),p.wear.boots,fabric);
  boot(c,4-Math.round(walk*6),-5-Math.max(0,-walk*5)-(p.grounded?0:4),p.wear.boots,fabric);
  c.translate(0,-bob);
  if(fabric) tailoredCoat(c,look.suit,p.wear.coat);
  else {
    rect(c,-11,-23,20,15,'#0a1324');
    rect(c,-9,-21,16,11,'#cc5d29');rect(c,-4,-18,11,7,'#ffbe35');
    rect(c,2,-18,2,8,'#623b34');rect(c,-6,-11,15,3,'#272338');
    rect(c,2,-11,4,3,'#fff0a2');
    rect(c,-14,-20,9,12,'#101627');rect(c,-13,-19,6,8,'#30707b');
    rect(c,-13,-19,6,2,'#63cebf');rect(c,-12,-14,4,2,'#fa9961');
    rect(c,-10,-25,21,7,'#901d34');rect(c,-9,-24,20,4,'#ff4340');
    rect(c,-8,-22,5,2,'#ff9050');
    rect(c,-9,-20,15,9,dyes[p.color].o);
    if(p.wear.coat) {
      rect(c,-10,-22,19,13,'#405676');rect(c,-9,-20,16,6,'#86b2cd');
      rect(c,-11,-22,5,10,'#cbe3f6');rect(c,4,-22,5,10,'#cbe3f6');
      rect(c,-9,-13,16,2,'#efd987');
    }
  }
  if(p.wear.focus) {
    rect(c,-1,-19,5,5,'#e2a2ff');glow(c,1,-17,12,'#e59affac');
  }
  const hx=p.swing>.18?2:0;
  if(look.hat) c.drawImage(wardrobeHeads[look.hat],-26+hx,-65,51,44);
  else c.drawImage(heads[p.color],-18+hx,-52,36,31);
  if(p.swing) {
    const a=(p.combo?1:-1)*(-1.38+3.22*Math.min(1,phase*1.7));
    c.save();c.translate(2,-17);c.rotate(a);
    rect(c,6,-4,16,8,'#16192a');rect(c,7,-3,10,5,'#ec9e31');
    rect(c,15,-6,4,12,'#fed876');
    poly(c,[[19,-3],[50,-3],[57,-9],[53,2],[19,3]],'#a9fcff');
    rect(c,20,-1,31,2,'#3cfbff');
    c.restore();
    if(phase<.74) {
      c.globalAlpha=1-phase;
      c.beginPath();c.arc(3,-21,59,-1.08,1.12);c.arc(3,-21,46,1.12,-1.08,true);
      c.fillStyle='#65ecfd96';c.fill();
      c.strokeStyle='#d6ffff';c.lineWidth=2;c.stroke();
    }
  } else {
    const ay=p.carry?-32:-17+walk*3;
    rect(c,6,ay,8,8,'#061727');rect(c,7,ay+1,6,4,fabric?.l||'#ffa62c');
    rect(c,8,ay+6,4,2,fabric?.a||'#459396');
  }
  c.restore();
}
const shade=sprite([
 '....k...............k...',
 '...kbk.............kbk..',
 '...kmbk......k....kbmk..',
 '...kubkk....kbk..kkbuk..',
 '...kbbdbkkkkbbkkkdbbbk..',
 '..kkbdddddgggddddddbbkk.',
 '..kbddgdddddggdddddddbk.',
 '.kkddddddddddddddddddbk.',
 '.kdddkkkkkkkkkkkdddbdbkk',
 '.kddkkbbbbbbbbbkkkddbbbk',
 'kkbkkkbbbbbbbbbbkkkdbbbk',
 'kbkkkmmukkkkkkummkkkbbbk',
 'kkbkkhmrmkkkkmrhhkkkbbkk',
 '.kkbkkmmkkkkkkmmkkkbbkk.',
 '.kkbkkkkkbkkbkkkkkkbbk..',
 'kbbbddkkkwkkwkkkdddbbbk.',
 'kbbddbbbbkkkkkbbbbdbbak.',
 'kkbbbbbdddddddddbbbbkkk.',
 '..kkbbkkkbbbbbkkkbbkk...',
 '...kkk...kkkkk...kkk....',
]);
export function foe(c,m,t) {
  c.save();c.translate(Math.round(m.x),Math.round(m.y));c.scale(-m.dir,1);
  const k=m.kind==='king'?3.25:m.big?2.5:1.65;
  const squish= Math.round(1.5*Math.sin(t*(m.vx?17:4)+m.x*.03))+(m.wind?4:0);
  const y=-20*k+squish;
  if(m.kind==='king' && (m.burst || (m.target==='shock' && m.wind))) {
    const width=m.burst?156:Math.min(156,156*(1-m.wind/.92));
    rect(c,-156,-4,312,5,'#ff456789');
    rect(c,-width,-5,width*2,6,'#ffc075');
    if(m.burst) for(let i=-150;i<=150;i+=15) {
      poly(c,[[i,-3],[i+7,-27*m.burst/.22],[i+14,-3]],'#fb89ce');
    }
  }
  if(m.big) {
    poly(c,[[-21,y+15],[-14,y-10],[-6,y+2],[0,y-16],[8,y+3],[16,y-11],[20,y+16]],'#521b43');
    poly(c,[[-16,y+10],[-13,y-6],[-5,y+8],[0,y-10],[4,y+8],[15,y-6],[15,y+14]],'#ff4259');
  }
  if(m.kind==='runner') {
    for(let j=0;j<3;j++) line(c,8,y+j*5,31-j*3,y-5+j*6,'#51ddbb',3);
    c.filter='hue-rotate(145deg)';
  }
  if(m.kind==='king') {
    for(const dx of [-1,1]) poly(c,[[dx*15,y+20],[dx*46,y-17],[dx*42,y+30],[dx*22,y+42]],'#b076e3');
    rect(c,-21,y-20,42,4,'#ffc567');
    glow(c,0,y,62,'#b469ff88');
  }
  if(m.hurt) c.filter='brightness(3)';
  c.drawImage(shade,-12*k,y,24*k,-y);
  c.filter='none';
  glow(c,0,y*.39,k*10,'#ff18568a',.55);
  if(m.wind) {
    glow(c,0,y/2,36,'#ff456765');
    rect(c,-1,y-17,3,8,'#ffc09a');rect(c,-1,y-7,3,2,'#ff6673');
  }
  if(m.hp<m.max) {
    rect(c,-15,y-6,30,3,'#200f24');
    rect(c,-14,y-5,28*m.hp/m.max,1,'#ff5063');
  }
  c.restore();
}
