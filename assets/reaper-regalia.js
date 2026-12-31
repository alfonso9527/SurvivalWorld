import { seatSprite } from './court-sheet.js';
import { rect, line, poly, glow, surface } from './paint.js';
import { dollHeight } from './doll.js';
import { reaperTier } from '../src/reaper-data.js';

// 九階的冥冠和虛影共用金屬色階。整張面具與單側肩甲各烘製一次，呼吸、轉向和火光分開繪製。
export const wearsDeathCrown=p=>!!p.legion && !p.carry && reaperTier(p)===9;
const regaliaColors=['#04081b','#0c143a','#192969','#3059ae','#7089df','#a6e3ff','#41eeff','#ebffff','#764ae2','#d4ad65'];
function carveRegalia(c,parts) {
  for(const [n,...points] of parts) {
    const corners=[];
    for(let j=0;j<points.length;j+=2) corners.push([points[j],points[j+1]]);
    poly(c,corners,regaliaColors[n]);
  }
}
function cutJewel(c,x,y,w,h) {
  c.save();c.translate(x,y);
  carveRegalia(c,[
    [0,0,-h-2,w+2,0,0,h+2,-w-2,0],[4,0,-h,w,0,0,h,-w,0],
    [3,0,-h,w,0,0,h],[6,0,-h+1,w-1,0,0,h-2,-w+1,0],[7,0,-h+1,1,0,0,2,-w+1,0]
  ]);
  c.restore();
}
export function deathDiadem(c,p,t) {
  c.save();c.translate(2,Math.round(-dollHeight(p.look?.hat)+4+1.3*Math.sin(3*t)));
  glow(c,0,-4,26,'#2993ffde',.62);
  for(const side of [-1,1]) {
    c.save();c.scale(side,1);
    carveRegalia(c,[
      [0,0,4,12,2,19,-10,11,-5,9,-14,4,-5,0,-18],
      [9,0,2,12,0,18,-9,10,-4,9,-13,4,-4,0,-16],
      [1,0,0,10,-1,14,-6,9,-3,8,-9,3,-2,0,-12],
      [5,0,-15,3,-4,0,-7],[6,9,-11,7,-6,9,-5],[6,18,-9,12,-6,11,-3]
    ]);
    line(c,4,2,12,0,'#fff3ba');rect(c,9,-2,2,2,'#78fcff');
    c.restore();
  }
  cutJewel(c,0,-2,3,6);
  c.restore();
}
export function deathMantle(c,t,stride) {
  const sway=Math.round(3*Math.sin(4*t)),bias=Math.round(stride*11);
  for(const side of [-1,1]) {
    c.save();c.scale(side,1);
    const tail=24+sway*side-bias*side;
    carveRegalia(c,[
      [0,1,-22,14,-26,12,-19,tail,-4,tail-9,-7,tail-5,-2,2,-6],
      [2,4,-20,13,-23,11,-18,tail-3,-6,11,-10,17,-5,4,-8],
      [3,11,-15,tail-3,-6,14,-9],[4,8,-20,13,-24,12,-18],
      [8,8,-9,tail-8,-4,7,-6],[6,11,-13,tail,-4,tail-4,-5]
    ]);
    c.restore();
  }
}
function forgeMask() {
  const c=surface(100,88);c.translate(50,54);
  for(const side of [-1,1]) {
    c.save();c.scale(side,1);
    carveRegalia(c,[
      // 後掠的雙角、盔頂冠葉和內側稜面。
      [0,0,28,20,15,26,-8,23,-17,38,-30,45,-50,29,-35,18,-30,14,-47,7,-29,0,-54],
      [3,15,-19,31,-28,44,-48,38,-31,23,-15,21,-3],
      [5,18,-28,31,-35,44,-49,35,-35,23,-25],[1,15,-21,31,-32,42,-44,34,-30,20,-14],
      [6,29,-25,38,-37,35,-30],[8,22,-10,29,-17,33,-18,24,-5],
      [1,0,-51,6,-28,14,-43,19,-23,16,-13,26,-17,21,3,0,18],
      [4,0,-51,6,-27,3,-23],[6,0,-49,3,-31,0,-21],
      [4,7,-26,14,-43,13,-27,19,-18,15,-13],[2,13,-36,13,-26,17,-17,7,-12],
      [5,12,-33,11,-24,8,-20],[8,11,-19,15,-24,14,-18,5,-12],
      [3,0,-33,9,-17,0,-3],[0,0,-29,6,-17,0,-7],
      // 眼窩以暗面包住，讓藍焰在明亮的商街也能辨認。
      [0,0,-7,20,-16,22,-1,15,17,0,29],
      [2,0,-5,13,-13,27,-19,21,-9,10,-5,3,1],
      [5,2,-4,15,-12,26,-18,20,-12,10,-8,4,-3],
      [3,18,-2,26,-10,22,8,15,19,14,8,7,8],
      [5,18,0,25,-8,20,3,12,6],[2,13,8,22,2,18,10,15,16],
      [1,0,7,6,11,14,8,12,19,4,27,0,30],
      [4,0,4,3,10,2,21,0,28],[3,5,12,8,10,6,22,4,26],
      [5,9,11,14,9,10,19],[0,0,-4,4,7,1,12],
      [6,3,1,16,-4,12,2,6,3],[7,4,1,14,-2,10,1,6,2]
    ]);
    line(c,6,7,14,4,'#446cbb');line(c,21,-9,16,-5,'#a1fbff');
    c.restore();
  }
  cutJewel(c,0,-15,4,9);
  return c.canvas;
}
function forgePauldron() {
  const c=surface(86,98);c.translate(0,39);
  carveRegalia(c,[
    [0,0,19,10,-4,32,-16,45,-30,41,-14,64,-20,75,-36,69,-13,57,-4,81,-8,62,12,72,15,52,25,59,38,43,35,30,48,0,45],
    [2,15,-2,32,-14,44,-28,37,-7,25,4],[5,16,-4,32,-16,44,-29,33,-12],
    [3,32,-5,56,-12,75,-35,65,-13,48,2],[5,41,-10,63,-20,75,-35,64,-17],
    [1,41,-4,61,-13,70,-24,58,-3,44,10],[8,58,-9,72,-27,64,-9],
    [1,8,10,31,-10,50,-3,78,-7,57,14,47,19,58,34,39,29,16,49,2,43],
    [3,5,21,35,-6,54,0,79,-8,61,7,44,10,24,31],
    [5,19,5,34,-8,52,-2,80,-9,56,1,35,-3],
    [0,34,-3,52,2,66,0,51,12,42,12,38,22,21,35,29,16,21,7],
    [4,20,6,32,-3,45,2,40,5,33,4,26,10],
    [2,33,4,43,4,42,12,34,21,31,16],
    [5,36,12,43,8,37,18],[6,34,9,46,5,42,9,36,11],
    [3,49,15,69,15,53,22,56,32,48,26,38,26],[6,49,15,69,15,49,17],
    [2,37,28,52,26,56,35,44,32,31,45],[8,37,29,47,28,30,41],
    [3,2,25,12,14,19,21,36,18,20,32],[5,2,25,10,15,18,21,11,19],
    [1,0,30,13,25,18,34,30,28,19,48,0,50]
  ]);
  for(let i=0;i<3;i++) line(c,23+3*i,14+i,20+3*i,21+i*2,'#91c0ec',2);
  cutJewel(c,19,11,4,7);
  return c.canvas;
}
let kingMask,kingShoulder;
export function maskedSovereign(c,t,power) {
  kingMask??=forgeMask();kingShoulder??=forgePauldron();
  const breath=Math.sin(t*2.6),rise=2*breath-4*power;
  c.save();
  c.translate(0,rise);
  for(const side of [-1,1]) {
    c.save();c.scale(side,1);
    c.translate(0,Math.round(9+2*breath-power*5));
    c.rotate(-.055*breath-.16*power);
    c.drawImage(kingShoulder,0,-39);
    glow(c,40,8,11,'#27ecffae',.54);
    for(let j=0;j<3;j++) {
      const x=46+j*4,y=27+5*j+Math.sin(t*3+j)*2;
      line(c,x-4,y-3,x,y,'#335fb2',2);line(c,x,y,x-2,y+4,'#91e4ff');
    }
    c.restore();
  }
  c.drawImage(kingMask,-50,-54);
  for(const side of [-1,1]) {
    c.save();c.scale(side,1);
    glow(c,10,0,14+power*9,'#00dfffdf',.52);
    poly(c,[[5,1],[16,-3],[30+power*16,-6],[14,0]],'#7afdffbf');
    line(c,6,1,13,-1,'#edffff');c.restore();
  }
  c.restore();
}

// 真身、步行虛影和降臨共用同一個冠頂與胸甲。原畫筆只在圖集尚未載入時接手。
export function regentPortrait(c,t,power){
  if(!seatSprite(c,2,0,-53,160,170)){
    maskedSovereign(c,t,power);
    return;
  }
  glow(c,0,35,14+7*power+3*Math.sin(4*t),'#54eeffac');
  for(const s of [-1,1])glow(c,6*s,-6,6+3*power,'#54ffffd6');
}
