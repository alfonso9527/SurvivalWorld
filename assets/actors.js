import { swingProgress, attackStance } from './attack-motion.js';
import { wearsDeathCrown, deathMantle } from './reaper-regalia.js';
import { graveArms } from './reaper-art.js';
import { bloodMantle, bloodLegs, bloodArms } from './blood-doll.js';
import { bloodClaws } from './blood-art.js';
import { twinKnives } from './shadow-art.js';
import { drawHandBow } from './archery.js';
import { possessionBack, possessionCrown } from './possession.js';
import { readMotion } from '../src/sword-focus.js';
import { swordCombo, swordAngle } from './sword.js';
import { SUMMONER } from '../src/summon-data.js';
import { castPose, grimoire, palmSeal, spiritBolt } from './spirit-cast.js';
import { basicAttack } from '../src/job-combat.js';
import { ponytail, handWeapon } from './accessories.js';
import { chinHeight, makeDollHead } from './doll.js';
import { fabrics, drawAccessory, tailoredCoat } from './fashion.js';
import { rect, line, poly, glow, surface } from './paint.js';
import { foldedRiderLegs } from './rider-pose.js';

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
const dyes=[
  palette,
  {...palette,o:'#2bb39f',y:'#79f0ca',r:'#258682',h:'#c8ffe3',u:'#26747d'},
  {...palette,o:'#9358dc',y:'#ca97ff',r:'#6645a6',h:'#f4deff',u:'#512f7a'},
  {...palette,o:'#e74765',y:'#ff88a3',r:'#be374f',h:'#fff2be',u:'#8e2f52'},
];
// 只建立看過的組合，避免預先繪製所有頭飾、髮型、臉飾及眨眼排列。
const headCache=new Map();
function headFrame(color,hat,closed=false,hair='',face='',red=false) {
  const key=[hat||color,hair,face,closed,red].join('/');
  if(!headCache.has(key)) {
    const v=fabrics[hat];
    const dye=v?{...palette,t:v.b,g:v.a,c:v.h}:dyes[color]||palette;
    if(headCache.size>=64) headCache.delete(headCache.keys().next().value);
    headCache.set(key,makeDollHead(dye,hat,closed,hair,face,red));
  }
  return headCache.get(key);
}
export function avatar(c,color=0,hat='',hair='',accessory='') {
  const face=headFrame(color,hat,false,hair,accessory);
  c.imageSmoothingEnabled=false;
  c.clearRect(0,0,64,64);
  c.drawImage(face,1,5,62,54);
}
function mitten(c,x,y,v) {
  rect(c,x-3,y-5,6,10,'#17172c');rect(c,x-4,y-3,8,6,'#17172c');
  rect(c,x-2,y-4,4,7,v?.m||'#325872');rect(c,x-3,y-2,6,4,v?.m||'#325872');
  rect(c,x-2,y+1,4,2,v?.l||'#58b6bf');rect(c,x-2,y-3,4,2,v?.h||'#a5fff4');
  rect(c,x+2,y-1,2,3,'#17172c');rect(c,x+2,y,1,2,v?.l||'#58b6bf');
}
function boot(c,x,y,wear,fabric) {
  const heel=fabric?.d||'#6f3740',toe=fabric?.m||'#d37541';
  rect(c,x-4,y-6,8,10,'#10152b');rect(c,x-3,y-5,6,4,'#405575');
  rect(c,x-4,y,10,5,'#10152b');rect(c,x-3,y-2,6,5,heel);
  rect(c,x-2,y,6,3,toe);rect(c,x+2,y+1,3,2,toe);
  rect(c,x-3,y+3,8,1,fabric?.b||'#f4b74b');
  rect(c,x+1,y,2,1,fabric?.h||'#ffdea2');
  if(wear) rect(c,x-3,y-2,7,2,'#60efcf');
}
export function hero(c,p,t,dead,walk=0,stride=0,shot=null) {
  const progress=p.attackPhase??swingProgress(p);
  const stance=!dead && attackStance(p,progress);
  const pose=p.bloodPose,seated=p.seated && !dead;
  const bob=seated || pose?.hover?0:p.grounded?Math.round(walk*walk+(1-stride)*Math.sin(t*3)*.75):0;
  // 副本裝備借用六欄原有紙娃娃輪廓，不改動裝備旗標或時裝優先順序。
  if(p.raidGear) {
    const w=p.raidGear.wear,wear={...p.wear};
    for(const [slot,id] of Object.entries({weapon:'blade',body:'coat',feet:'boots',hands:'grip',charm:'focus',ring:'ruby'}))
      if(w[slot]) wear[id]=true;
    p={...p,wear};
  }
  const motion=readMotion(p.swordplay);
  const sheathe=!dead && !p.carry && (p.sheatheEnd!==undefined || motion?.hold || motion?.finale>.08 || motion?.draw?.age>.2);
  const phase=p.pack || p.swordplay?progress:Math.max(0,1-p.swing/.34);
  const summoner=p.career?.job===SUMMONER;
  const caster=summoner && !dead && !p.carry;
  const gesture=!dead && !p.carry?p.gesture:null;
  const spell=gesture?.kind==='pact' && !p.swing;
  const castPhase=spell?gesture.q:phase;
  const cast=caster && (p.swing || spell)?castPose(castPhase):null;
  if(spell && cast){
    cast.hand-=Math.round(8*gesture.pulse);
    cast.lift+=Math.round(12*gesture.pulse);
  }
  const angle=p.swordplay?swordAngle(p,phase):(p.combo?1:-1)*(-1.38+3.22*Math.min(1,phase*1.7));
  c.save();c.translate(p.x,p.y);c.scale(cast && shot?shot.dir:p.dir,1);
  if(pose?.lean && !seated) c.rotate(pose.lean);
  if(sheathe && !seated) {c.translate(1,2);c.rotate(.1);}
  if(dead) { c.rotate(Math.PI/2); c.translate(-24,31); }
  if(p.hurt && Math.floor(p.hurt*14)%2===1) c.globalAlpha=.48;
  const look=p.look||{},fabric=fabrics[look.suit];
  const gloves=fabrics[look.gloves]||(p.wear.magnet?fabrics.fox:p.wear.grip?fabrics.pilot:null);
  const shoes=fabrics[look.shoes]||(p.wear.greaves?fabrics.tide:null);
  // 凡人的神兵由神明圖層繪製。召喚師的普通及副本佩劍只套用屬性，保留自選時裝。
  const commonArms=!p.legion && !p.blood && !p.assassin && !p.bow && !p.divine;
  const swingWeapon=commonArms && !summoner && !sheathe && p.swing;
  const weapon=look.weapon||(p.wear.blade && !summoner?'blade':p.wear.hammer?'hammer':p.swordplay?'practiceBlade':'');
  const possessed=summoner && !dead && p.pack?.possession;
  if(possessed) possessionBack(c,p,t,bob,stride);
  if(pose?.royal) bloodMantle(c,pose,stride);
  if(look.back) drawAccessory(c,look.back,t,bob,stride);
  else if(!dead && wearsDeathCrown(p)) deathMantle(c,t,stride);
  else if(!pose?.royal) {
    const trail=Math.round(Math.sin(t*8)*2);
    const back=26+Math.round(8*stride);
    poly(c,[[-4,-24],[-17,-25],[-back,-23+trail],[-back+6,-21+trail],[-back+1,-17+trail],[-12,-20],[-4,-17]],'#761833');
    poly(c,[[-4,-24],[-17,-24],[-back,-23+trail],[-back+7,-21+trail],[-back+4,-19+trail],[-13,-22],[-4,-18]],'#ff5251');
  }
  const spread=p.grounded?Math.round(5-3*stride-9*walk):7;
  const shoe=(x,y)=>boot(c,x,y,p.wear.boots && !look.shoes,shoes);
  if(!seated && pose?.hover) bloodLegs(c,pose,shoe,false);
  else if(!seated) {
    shoe(-spread,-5-Math.max(0,walk*5));
    shoe(spread,-5-Math.max(0,-walk*5)-(p.grounded?0:4));
  }
  if(stance && !sheathe){
    c.translate(stance.reach,stance.drop-10);c.rotate(stance.lean);c.translate(0,10);
  }
  if(gesture && !seated && !sheathe && !stance){
    const turn={shade:.19,grave:-.12,bow:-.09,pact:-.14,blade:.1}[gesture.kind]||0;
    c.translate(0,-11);c.rotate(turn*gesture.pulse);c.translate(0,11);
  }
  c.translate(cast?.lean||0,-bob);
  ponytail(c,look.hair,t,stride);
  if(fabric) tailoredCoat(c,look.suit,false);
  else {
    const v=dyes[p.color]||palette;
    rect(c,-10,-22,20,14,v.k);rect(c,-8,-20,16,13,v.k);
    rect(c,-8,-19,16,10,v.r);rect(c,-5,-17,13,7,v.o);
    rect(c,-4,-17,11,4,v.y);rect(c,2,-18,1,9,v.u);
    rect(c,-7,-11,15,2,'#643549');rect(c,1,-12,4,3,'#ffe185');
    rect(c,-10,-23,21,5,'#731e3b');rect(c,-9,-22,19,3,'#fb3c45');
    rect(c,-7,-21,6,1,'#ffb55b');
    rect(c,-12,-19,7,8,v.k);rect(c,-11,-18,5,6,v.o);rect(c,-10,-18,4,2,v.h);
    if(p.wear.vest) {
      rect(c,-9,-19,17,9,'#326256');rect(c,-6,-18,12,6,'#71ad88');
      line(c,-7,-19,5,-12,'#643438',2);rect(c,2,-14,4,3,'#ffdb63');
    }
    if(p.wear.coat) {
      rect(c,-10,-22,19,13,'#405676');rect(c,-9,-20,16,6,'#86b2cd');
      rect(c,-11,-22,5,10,'#cbe3f6');rect(c,4,-22,5,10,'#cbe3f6');
      rect(c,-9,-13,16,2,'#efd987');
    }
  }
  if(p.wear.lens) {
    rect(c,-2,-18,6,6,'#632e44');rect(c,-1,-17,4,4,'#ffcf70');rect(c,0,-17,2,3,'#33ebbc');
  }
  if(p.wear.focus) {
    rect(c,-1,-19,5,5,'#e2a2ff');glow(c,1,-17,12,'#e59affac');
  }
  if(seated) {
    c.save();c.translate(-(cast?.lean||0),bob);
    foldedRiderLegs(c,fabric,shoes,p.wear.boots && !look.shoes);c.restore();
  } else if(pose?.sit) bloodLegs(c,pose,shoe,true);
  const resting=seated && p.legion?.court?.seat;
  const hx=p.swing>.18 && !resting && !pose?.royal?2:0;
  const closed=dead || pose?.closed || ((resting || !p.swing) && !pose?.moon && t%3.8>3.68);
  const face=headFrame(p.color,look.hat,closed,look.hair,look.face,!!pose?.crown);
  const drawHead=()=>{
    if(pose?.royal) {
      c.save();c.translate(-3*pose.chin,-23+pose.chin);
      c.rotate(-.16*pose.chin+.09*pose.raise);c.translate(0,23);
    }
    c.drawImage(face,hx-face.width/2,-chinHeight-face.height);
    if(pose?.royal) {
      if(!closed && pose.crown && !look.face) for(const x of [-2,14]) glow(c,x,-33,8,'#ff0e4c85');
      c.restore();
    }
  };
  // 抬劍經過眼睛時，劍身從角色背後揮過。
  const raised=swingWeapon && angle<-.4;
  // 施法時武器移至背側，保留已穿戴的外觀，讓出前手與法印的位置。
  if(cast && weapon) {
    c.save();c.translate(-9,-12);c.rotate(-2.38);handWeapon(c,weapon);c.restore();
  }
  if(sheathe) {
    const slide=p.sheatheEnd??(motion.finale?Math.min(1,Math.max(0,(motion.finale-.18)*3)):0);
    c.save();c.translate(4,-13);c.rotate(-.25);
    rect(c,-33,-3,38,6,'#09152c');rect(c,-32,-2,36,3,'#336083');
    rect(c,-31,-2,4,4,'#f3c45b');rect(c,1,-3,3,6,'#ffe8a3');
    const h=5+slide*22;
    if(slide) {
      rect(c,4,-2,h-4,3,'#c7faff');
      if(p.sheatheEnd!==undefined) line(c,4,-2,h,-2,'#ffffff');
    }
    rect(c,h,-5,2,10,'#ffcc6a');rect(c,h+2,-2,11,4,'#37859e');
    mitten(c,h+6,0,gloves);c.restore();
  } else if(commonArms && !p.swing && !p.carry && weapon && !dead) {
    c.save();c.translate(10+Math.round(walk*3),p.grounded?-12-Math.round(walk*2):-17);
    c.rotate(p.swordplay?.guard?-1.32:-.75+Math.sin(t*3)*.04);handWeapon(c,weapon);c.restore();
  }
  if(!raised) drawHead();
  if(possessed) possessionCrown(c,p,t,hx);
  if(!p.carry && !p.legion && !p.blood && !p.assassin && !p.bow) {
    const left=-10-Math.round(walk*3),wrist=-12+Math.round(walk*2);
    mitten(c,left,wrist,gloves);
    if(p.wear.sunring || p.wear.ruby) {
      rect(c,left-2,wrist,5,2,'#ffce66');
      rect(c,left-1,wrist-1,3,3,p.wear.ruby?'#ff4562':'#ffff92');
    }
  }
  if(caster && (cast || !weapon)) grimoire(c,t,cast?castPhase:0,cast?.reach||0);
  if(p.legion && !p.carry && !dead) {
    graveArms(c,p,t,(x,y)=>mitten(c,x,y,gloves));
  } else if(p.blood && !p.carry && !dead) {
    const hand=(x,y)=>mitten(c,x,y,gloves);
    if(pose && (pose.tier>=6 || pose.cast && pose.key!=='basic')) bloodArms(c,pose,hand);
    else bloodClaws(c,p,t,hand);
  } else if(p.assassin && !p.carry && !dead) {
    twinKnives(c,p,t,(x,y)=>mitten(c,x,y,gloves),progress);
  } else if(p.bow && !p.carry && !dead) {
    drawHandBow(c,p,t,(x,y)=>mitten(c,x,y,gloves));
  } else if(cast) {
    const x=cast.hand,y=-13-cast.lift;
    line(c,5,-18,x-2,y-2,palette.k,6);
    line(c,6,-17,x-2,y-1,fabric?.l||dyes[p.color]?.y||palette.y,4);
    mitten(c,x,y,gloves);
    palmSeal(c,x+7,y,castPhase);
  } else if(swingWeapon) {
    c.save();c.translate(2,-17);c.rotate(angle);
    if(weapon) {
      c.translate(9,0);c.scale(1.38,1.38);handWeapon(c,weapon);
    } else {
      rect(c,6,-4,16,8,'#16192a');rect(c,7,-3,10,5,'#ec9e31');
      rect(c,15,-6,4,12,'#fed876');
      poly(c,[[19,-3],[50,-3],[57,-9],[53,2],[19,3]],'#a9fcff');
      rect(c,20,-1,31,2,'#3cfbff');
    }
    c.restore();
    if(raised) drawHead();
    mitten(c,2+9*Math.cos(angle),-17+9*Math.sin(angle),gloves);
    if(phase<.74) {
      c.globalAlpha=1-phase;
      const basic=basicAttack(p);
      if(p.swordplay) swordCombo(c,p.swordplay,phase,p);
      else if(basic.limit===1) {
        const x=basic.range*Math.min(1,phase*2.2);
        line(c,12,-22,x,-22,basic.color,3);
        glow(c,x,-22,13,basic.color+'99');
        poly(c,[[x+8,-22],[x-4,-27],[x-4,-17]],basic.color);
      } else {
        const r=basic.range-5;
        c.beginPath();c.arc(3,-21,r,-1.08,1.12);c.arc(3,-21,r-13,1.12,-1.08,true);
        c.fillStyle=basic.color+'96';c.fill();
        c.strokeStyle='#d6ffff';c.lineWidth=2;c.stroke();
      }
    }
  } else if(p.carry) {
    for(const side of [-1,1]) {
      line(c,side*8-2,-18,side*16-2,-25,'#17172c',6);
      line(c,side*8-1,-17,side*16-1,-24,fabric?.l||dyes[p.color]?.y||palette.y,4);
      mitten(c,side*18,-26,gloves);
    }
  } else if(!sheathe) {
    mitten(c,10+Math.round(walk*3),p.grounded?-12-Math.round(walk*2):-17,gloves);
  }
  c.restore();
  if(cast && !spell) spiritBolt(c,shot,phase);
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
