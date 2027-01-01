// 原創斜體點陣數字。每列以七個位元表示，填色、內光和描邊只在首次繪製時計算。
import { surface, rect, textAt } from './paint.js';

const hitDigits=[
  [62,127,115,99,99,99,99,103,127,62],
  [12,28,60,60,28,28,28,28,62,62],
  [62,127,99,7,14,28,56,112,127,127],
  [126,127,3,7,30,31,3,99,127,62],
  [6,14,30,54,102,102,127,127,6,6],
  [127,127,96,126,127,3,3,99,127,62],
  [30,62,112,96,126,127,99,99,127,62],
  [127,127,99,7,14,14,28,28,56,56],
  [62,127,99,99,62,127,99,99,127,62],
  [62,127,99,99,127,63,3,7,62,60]
];
const hitColors={
  hero:['#fffbcc','#ffdc6a','#ff942e','#762638'],
  spirit:['#e7ffff','#72fff4','#36c5ff','#234194'],
  status:['#fff1ff','#edaaff','#ba75ff','#5c267a'],
  finish:['#ffffdf','#88ffdc','#28dfad','#0f4262'],
  hurt:['#fff0dc','#ff9a91','#ff3959','#7b1435'],
  critical:['#ffffd6','#fff15a','#ff7728','#ad1c35']
};
const hitTiles=new Map();
function hitTile(key,digit) {
  const id=key+digit;
  if(hitTiles.has(id)) return hitTiles.get(id);
  const c=surface(14,16),rows=hitDigits[digit],colors=hitColors[key];
  for(const pass of [0,1,2]) for(let y=0;y<10;y++) for(let x=0;x<7;x++) {
    if(!(rows[y]&(64>>x))) continue;
    const u=2+x+Math.floor((10-y)/4),v=2+y;
    if(!pass) rect(c,u-2,v-2,5,6,'#15132b');
    else if(pass===1) rect(c,u-1,v-1,3,4,colors[3]);
    else rect(c,u,v,1,1,colors[y===0||y===4?0:y<5||y===9?1:2]);
  }
  hitTiles.set(id,c.canvas);
  return c.canvas;
}
function hitIcon(c,source,x) {
  const mark=source==='finish'?[1,3,7,14,92,56,28,32]:source==='spirit'?[0,20,20,65,73,28,62,54]:source==='status'?[4,4,14,14,31,31,31,14]:[0,0,0,127,127];
  const col=hitColors[Object.hasOwn(hitColors,source)?source:'hero'][1];
  for(const edge of [1,0]) mark.forEach((bits,y)=>{
    for(let i=0;i<7;i++) if(bits&(64>>i)) rect(c,x+i-edge,y-4-edge,1+2*edge,1+2*edge,edge?'#15132b':col);
  });
}
export function hitLabel(amount) {
  return amount<.05?'<0.1':String(Math.round(amount*10)/10);
}
// 同一批飄字先找空行，再往左右分流。只對畫面座標做避讓，不改任何命中點。
export function numberLayout(numbers,cam,width,lift,stage=null) {
  const placed=[],visible=[];
  // 密集混戰時把同一目標、同一次連擊的同類數字合併。暴擊和不同來源仍分開。
  const crowded=numbers.length>=12;
  for(const n of numbers) {
    if(n.age<0 || n.x<cam-8 || n.x>cam+width+8) continue;
    const group=crowded && n.id && visible.find(v=>v.id===n.id && v.source===n.source &&
      v.critical===n.critical && Math.abs(v.age-n.age)<.21);
    if(group) {group.amount+=n.amount;group.count+=n.count;}
    else visible.push(crowded?{...n}:n);
  }
  // 密集時先為玩家和暴擊安排位置，同級仍優先顯示新命中。
  if(crowded){
    const priority=n=>Number(n.critical)*2+Number(n.source==='hero');
    visible.sort((a,b)=>priority(a)-priority(b));
  }
  for(let i=visible.length-1;i>=0;i--) {
    const n=visible[i];
    const moon=stage?.pose?.moon;
    const size=stage?.compact ? .64 : moon ? .82 : 1;
    const label=hitLabel(n.amount),scale=(n.critical?1.5:1.12)*size;
    const span=label.length*9+(n.source==='hero'?0:10)+(n.count>1?23:0);
    const half=Math.ceil(Math.max(13,span*.5*scale)+5);
    const top=91-lift,base=Math.max(top,n.y-31*Math.sqrt(n.age/n.life));
    // 血月期間保留月心、角色和響指的空間。窄畫面將飄字放低到目標附近。
    const edge=moon && stage.compact?stage.my+59/stage.zoom:top;
    const height=n.critical?33:19;
    let box;
    for(const side of [0,1,-1,2,-2]) {
      const x=Math.round(Math.max(cam+half,Math.min(cam+width-half,n.x+side*(half*2+3))));
      let y=Math.round(stage?.compact?Math.max(edge+39,base):base);
      for(const prev of placed) {
        if(Math.abs(x-prev.x)<half+prev.half && y+10>prev.y+10-prev.height && y+10-height<prev.y+10)
          y=prev.y-prev.height;
      }
      if(y<edge) continue;
      if(stage && Math.abs(x-stage.heroX)<half+34 && y>stage.heroTop-9) continue;
      if(moon && !stage.compact && Math.abs(x-stage.mx)<half+55/stage.zoom &&
        Math.abs(y-stage.my)<59/stage.zoom) continue;
      if(stage?.avoid?.some(r=>x+half>r.left && x-half<r.right && y+10>r.top && y+10-height<r.bottom))continue;
      box={x,y,half,height,n,label,span,scale};
      break;
    }
    if(box) {
      placed.push(box);
      placed.sort((a,b)=>b.y-a.y);
    }
  }
  return placed;
}
export function drawDamage(c,numbers,cam,width,lift,stage=null) {
  for(const {n,x,y,label,span,scale} of numberLayout(numbers,cam,width,lift,stage)) {
    const key=n.critical?'critical':Object.hasOwn(hitColors,n.source)?n.source:'hero';
    c.save();c.translate(x,y);
    c.globalAlpha=Math.min(1,(n.life-n.age)/.22);
    const pop=scale*(1+.18*Math.max(0,1-n.age/.115));
    c.scale(pop,pop);
    const pad=Math.ceil(span/2)+2;
    rect(c,-pad,-6,2*pad,13,n.critical?'#411426b8':'#080f2366');
    if(n.critical)rect(c,-pad+1,6,2*pad-2,1,'#ffad52bf');
    if(n.critical) {
      rect(c,-10,-16,20,10,'#4f1627e6');
      textAt(c,'暴擊',0,-11,8,'#ffdd62');
      for(const dir of [-1,1]) {
        const dx=dir*11;
        rect(c,dx-2,-11,5,1,'#ff943a');rect(c,dx,-14,1,7,'#fff49d');
      }
    }
    let u=-Math.floor(span/2);
    if(n.source!=='hero') {hitIcon(c,n.source,u);u+=10;}
    for(const digit of label) {
      if(digit==='.') {rect(c,u+2,2,5,5,'#15132b');rect(c,u+3,3,3,3,'white');}
      else if(digit==='<') textAt(c,'<',u+4,0,10,'white');
      else c.drawImage(hitTile(key,digit),u-2,-7);
      u+=9;
    }
    if(n.count>1) {
      rect(c,u+1,-4,22,11,'#121433db');
      textAt(c,n.count+'段',u+12,1,9,'#fffbea');
    }
    c.restore();
  }
}
