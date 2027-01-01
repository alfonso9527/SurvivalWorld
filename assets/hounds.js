import { drawSpiritFrame, spiritImpact, spiritTexture } from './spirit-atlas.js';
import { spiritHealth, maxSpirit } from '../src/contract.js';
import { spiritTiming } from '../src/summons.js';
import { rect, line, poly, glow, textAt } from './paint.js';

const houndInk='#0d1129';
const nightCoat={fur:'#29264d',shade:'#16152f',tuft:'#474175',rim:'#9789ed',eye:'#ffbd5e',
  muzzle:'#8278ad',light:'#fad7ff',aura:'#bd73ff',trim:'#d44f63'};
const frostCoat={fur:'#f1faff',shade:'#829ec4',tuft:'#bfdff4',rim:'#fffdfa',eye:'#16dcff',
  muzzle:'#fffaf3',light:'#efffff',aura:'#5ce8ff',trim:'#197dba'};

// 後腿有折起的飛節。前爪向前伸，落地後四足回到同一基線。
function houndLeg(c,v,x,y,step,lift,back,far) {
  const knee=x+(back?2:-1)+step*.3,ankle=x+(back?-2:0)+step;
  const paw=-3-lift;
  for(const edge of [true,false]) {
    const col=edge?houndInk:far?v.shade:v.fur,w=edge?6:4;
    line(c,x-w/2,y,knee-w/2,y+3,col,w);
    line(c,knee-w/2,y+3,ankle-w/2,paw-w/2,col,w);
    rect(c,ankle-w/2,paw-w/2,w+2,w,col);
  }
  if(!far) rect(c,ankle,paw,3,1,v.rim);
}
function houndTail(c,v,white,t,reach) {
  c.save();c.translate(-9,-13);
  c.rotate(Math.sin(t*6)*.14-reach*.48);
  const tip=white?[[-1,3],[-8,1],[-14,-5],[-15,-12],[-11,-17],[-5,-16],[-2,-12],[-4,-8],[-8,-10],[-6,-6],[2,-4]]:
    [[1,4],[-8,2],[-15,-2],[-20,-9],[-15,-7],[-18,-14],[-10,-12],[-5,-6],[2,-5]];
  c.lineJoin='round';c.strokeStyle=houndInk;c.lineWidth=3;
  poly(c,tip,v.shade);c.stroke();poly(c,tip,v.fur);
  if(white) {
    poly(c,[[-1,2],[-9,0],[-13,-6],[-8,-3],[-9,-7],[-5,-4],[0,-3]],v.tuft);
    line(c,-13,-10,-11,-14,v.aura,2);
  } else {
    poly(c,[[-19,-8],[-14,-6],[-17,-13],[-10,-10],[-6,-6],[-13,-8],[-10,-4]],v.rim);
    line(c,-16,-12,-12,-11,v.light);
  }
  c.restore();
}
function houndHead(c,v,white,bite,t) {
  const ink=houndInk;
  // 雙耳錯開，黑犬的耳尖向後，白犬的額毛和頰毛較蓬鬆。
  poly(c,[[1,-6],[8,-15],[10,-6],[7,-3]],ink);
  poly(c,[[4,-7],[8,-12],[8,-6]],v.tuft);
  poly(c,[[-9,-2],[-7,-8],[0,-10],[7,-8],[10,-3],[10,1],[15,1],[13,6],[8,8],[0,9],[-9,5],[-12,2],[-9,1],[-12,-2]],ink);
  poly(c,[[-8,-1],[-5,-7],[0,-9],[6,-7],[9,-3],[9,3],[6,6],[0,7],[-9,3],[-6,2],[-10,-1]],v.fur);
  poly(c,[[-7,0],[-4,-3],[-2,2],[2,5],[-2,6],[-8,3],[-4,3]],v.tuft);
  const ear=white?-8:-12;
  poly(c,[[-8,-3],[ear,-16],[-1,-11],[2,-6],[-3,-2]],ink);
  poly(c,[[-7,-4],[ear+2,-13],[-2,-10],[0,-6]],v.rim);
  poly(c,[[-6,-5],[ear+3,-11],[-2,-6]],white?'#ffa7ad':'#ba70c9');
  if(white) {
    poly(c,[[-2,-6],[0,-12],[3,-9],[6,-10],[4,-6],[2,-4]],v.tuft);
    line(c,1,-8,4,-7,v.rim,2);
  } else {
    poly(c,[[-1,-6],[0,-9],[7,-7],[4,-6],[6,-4]],v.tuft);
    line(c,0,-6,5,-4,v.rim);
  }
  rect(c,3,-3,5,5,ink);rect(c,2,-3,3,1,ink);
  if(bite || t%4.1<3.96) {
    rect(c,4,-2,3,3,v.eye);rect(c,5,-2,2,1,'#ffffff');rect(c,6,0,1,1,ink);
  }
  const jaw=Math.round(4*bite);
  rect(c,4,4,8,4+jaw,ink);
  rect(c,5,6+jaw,6,1,v.muzzle);
  if(jaw>0) {rect(c,6,5,5,jaw,'#b43c63');rect(c,9,5,2,2,'#fffce3');}
  poly(c,[[1,2],[6,2],[9,1],[13,2],[12,4],[8,5],[5,4]],v.muzzle);
  rect(c,11,1,4,2,ink);rect(c,12,1,2,1,'#7c8098');
  rect(c,1,2,2,1,v.rim);
}
function houndBody(c,white,t,reach,bite,running) {
  const v=white?frostCoat:nightCoat,ink=houndInk;
  const gait=running?Math.sin(t*15):0;
  const bob=Math.round((running?Math.abs(gait)*2:Math.sin(t*4)*.55)+reach*2);
  const stride=running?4:0;
  for(const far of [true,false]) {
    for(const hind of [true,false]) {
      const phase=(far!==hind?1:-1)*gait;
      houndLeg(c,v,(hind?-8:5)+(far?2:0),-12-bob,phase*stride+(hind?-4:6)*reach,
        Math.max(0,phase*3)+reach*(hind?2:4),hind,far);
    }
    if(!far) break;
    c.save();c.translate(0,-bob);
    houndTail(c,v,white,t,reach);
    poly(c,[[-14,-10],[-12,-16],[-4,-18],[3,-18],[9,-22],[12,-13],[8,-5],[-3,-5],[-11,-4]],ink);
    poly(c,[[-13,-10],[-11,-15],[-3,-17],[6,-17],[10,-12],[7,-7],[-3,-7],[-10,-6]],v.fur);
    poly(c,[[-12,-12],[-9,-16],[1,-16],[-2,-13],[-7,-14]],v.tuft);
    line(c,-10,-16,-2,-17,v.rim);
    poly(c,[[-10,-9],[0,-10],[6,-14],[8,-7],[-4,-7]],v.shade);
    c.restore();
  }
  c.save();c.translate(0,-bob);
  poly(c,[[0,-19],[11,-20],[14,-10],[10,-11],[8,-5],[4,-9],[-1,-10],[2,-13],[-4,-13]],ink);
  poly(c,[[1,-18],[10,-18],[12,-12],[9,-13],[8,-7],[5,-11],[1,-11],[3,-15],[-1,-14]],v.tuft);
  poly(c,[[4,-16],[10,-16],[8,-10],[6,-13]],v.rim);
  c.save();c.translate(9+Math.round(reach*3),-20+Math.round(2*reach));c.rotate(reach*.13);
  houndHead(c,v,white,bite,t);c.restore();
  line(c,0,-17,8,-14,ink,4);line(c,1,-16,8,-13,v.trim,2);
  rect(c,6,-13,5,5,ink);rect(c,7,-12,3,3,'#ffbd51');rect(c,8,-12,2,2,'#fff5ac');
  c.restore();
}

function fangEffect(c,white,phase,special) {
  const v=white?frostCoat:nightCoat;
  const open=Math.abs(phase-.32),r=special?25:12;
  c.globalAlpha*=Math.min(1,(1-phase)*1.7);
  glow(c,0,0,r*1.45,v.aura+'bc');
  const rendered=spiritImpact(c,special?(white?'frost':'night'):'spark',phase);
  if(!special) {
    for(const sign of [-1,1]) {
      const y=sign*(3+open*15);
      poly(c,[[-11,y],[4,0],[10,y*.7],[3,sign*4]],v.aura);
      line(c,-6,y,4,0,v.light,2);
    }
  } else if(!rendered && !white) {
    // 夜襲的三道月牙自左下向右上掃過，爪尖先亮，尾端逐漸收細。
    for(let i=-1;i<=1;i++) {
      c.save();c.translate(i*6-4+phase*9,i*4-7);c.rotate(phase*.52);
      poly(c,[[-22,14],[-5,1],[9,-14],[16,-24],[12,-8],[2,3]],'#5327a8');
      poly(c,[[-22,14],[-4,2],[10,-13],[16,-24],[9,-5],[0,3]],v.aura);
      poly(c,[[-20,13],[-1,1],[12,-14],[3,0]],v.light);
      c.restore();
    }
  } else if(!rendered) {
    // 霜牙上下咬合後碎成冰屑。
    for(const sign of [-1,1]) for(let i=-1;i<=1;i++) {
      const x=i*11,y=sign*(14+open*18-Math.abs(i)*3),tip=sign*(open*22-3+Math.abs(i)*4);
      poly(c,[[x-6,y],[x-2,y+sign*4],[x+6,y],[x+2,tip]],'#2696e4');
      poly(c,[[x-5,y],[x+1,y+sign*3],[x+2,tip]],v.aura);
      poly(c,[[x-4,y],[x-1,y],[x+2,tip]],v.light);
    }
  }
  for(let i=0;i<(special?10:5);i++) {
    const a=i*2.4,d=(.35+phase)*(r+i%4*3),x=d*Math.cos(a),y=d*Math.sin(a)*.8;
    poly(c,[[x-2,y],[x,y-4],[x+2,y],[x,y+3]],i%2?v.light:v.aura);
  }
}

export function drawHound(c,p,u,i,s,t,hit,demo,crowded,track,alpha=1) {
  const white=i===1,v=white?frostCoat:nightCoat;
  // 同階舊檔沒有瞬時事件時，由既有計時還原剩餘動作。
  const attacking=u.flash>0,special=attacking && (hit?.special??(u.cast!==undefined?!!u.cast:u.skill>=spiritTiming.cooldown-spiritTiming.skill));
  const phase=attacking?Math.max(0,1-u.flash/(special?spiritTiming.skill:spiritTiming.basic)):1;
  const reach=attacking?Math.sin(phase*Math.PI)**.65:0;
  const direction=demo?(white?-1:1):attacking?(hit?.dir??(Math.sign(u.aim-u.dx)||p.dir)):track?.dir||p.dir;
  const running=!!track?.dir;
  // 近身集火時讓黑犬躍過白犬，兩招各占命中點的一側。
  const other=p.pack.units[1-i];
  const close=other.hp>0&&(demo||other.out)?Math.max(0,1-Math.max(0,Math.abs(other.dx-u.dx)-16)/26):0;
  const paired=attacking && other.hp>0 && other.flash>0 && Math.abs(other.aim-u.aim)<23;
  const targetX=hit?.x??p.x+u.aim,targetY=hit?.y??p.y-19;
  // 目標與主人貼身時從兩側包夾，僅調整畫面站位，不移動碰撞或命中點。
  const flank=Math.max(0,Math.min(1,u.attack/.16,(61-Math.abs(targetX-p.x))/22));
  const side=Math.sign(targetX-p.x)||direction;
  const offset=u.dx-(white?4:15)*close*direction;
  const flankX=side*(white?Math.max(43,Math.abs(targetX-p.x)+25):-46);
  const spread=demo?0:Math.max(0,1-Math.abs(Math.abs(u.dx)-32)/20)*13;
  let x=p.x+(demo?u.dx:offset*(1-flank)+flankX*flank+Math.sign(u.dx)*spread*(1-flank));
  // 白犬繞到敵人背面。門牆後沒有空間時，退回同側上下交錯撲擊。
  const flankTarget=targetX+side*46;
  const surround=white && hit && (u.flash || u.aim) && u.attack && other.hp && Math.abs(u.aim-other.aim)<26 &&
    flankTarget>=hit.left && flankTarget<=hit.right;
  if(surround) x+=Math.min(1,u.attack/.2,(spiritTiming.interval-u.attack)/.1)*(flankTarget-x);
  x=Math.round(x);
  const y=Math.round(p.y)-(white||demo?0:Math.round(8*close));
  const facing=surround || flank>0?Math.sign(targetX-x)||direction:direction;
  const leap=reach*((special?(white?3:9):3)+(white?0:close*10));
  const lunge=!demo && attacking?Math.max(2,Math.min(10,(targetX-x)*facing-22))*reach:0;
  const rise=attacking?Math.round((targetY-y+18)*reach-leap):0;
  c.save();c.translate(x,y);
  glow(c,0,-2,20,'#070e2fb0',.24);
  c.scale(facing,1);
  if(special && !demo && !spiritTexture(white?'frost':'night')?.naturalWidth) {
    for(let j=1;j<=3;j++) {
      const high=rise-7-j*5;
      poly(c,[[-9,high-3],[-24-reach*12,high-1],[-33-reach*12-j*3,high+3],[-10,high]],v.aura+'aa');
    }
  }
  c.translate(Math.round(lunge),rise);
  if(crowded) c.scale(.78,.78);
  glow(c,0,-13,28,p.pack.rally?'#ff84d5b0':v.aura+'4d');
  if(!drawSpiritFrame(c,white?'frost':'night',t+i,phase,running?track.cycle:null,v.aura)) {
    houndBody(c,white,t+i,reach,attacking?Math.max(0,1-phase*1.8):0,running);
  }
  c.restore();
  if(attacking && alpha) {
    c.save();c.globalAlpha*=alpha;c.translate(targetX,targetY);c.scale(facing,1);
    if(paired) {
      c.translate((white?10:-8)*facing*side,white?4:-9);
      c.scale(.8,.8);
    }
    fangEffect(c,white,phase,special);c.restore();
  }
  if(demo||crowded) return;
  const barX=x+(surround?0:white?9+close*8:-6)*direction;
  const barY=Math.min(y-(white?57:58+Math.round(close*15)),Math.round(y+rise-57));
  rect(c,barX-13,barY,26,4,houndInk);
  rect(c,barX-12,barY+1,24*u.hp/maxSpirit(p,u),2,p.pack.focus?'#ffc277':v.aura);
  if(special) {
    rect(c,barX-13,barY-15,26,14,'#0d1129d9');
    textAt(c,s.skill,barX,barY-8,10,v.light);
  }
}
