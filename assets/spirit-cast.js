import { rect, line, poly, glow } from './paint.js';
import { summonKit } from '../src/summon-data.js';

const jade=summonKit.basic.color, ivory='#f4fff3', brass='#ffcf75';
function spark(c,x,y,r,col) {
  poly(c,[[x,y-r],[x+1,y-1],[x+r*.7,y],[x+1,y+1],[x,y+r],[x-1,y+1],[x-r*.7,y],[x-1,y-1]],col);
}

// 施法從掌心推出，手腕先送出再回彈，雙腳沿用原本的落地點。
export function castPose(phase) {
  const reach=Math.sin(Math.PI*Math.min(1,phase*1.2))**.7;
  const thrust=Math.exp(-((phase-.26)**2)/.022);
  return {hand:Math.round(8+reach*8+thrust*10),lift:Math.round(6*reach+4*thrust),
    lean:Math.round(3*thrust-2*Math.sin(phase*Math.PI*2-1.6)*reach),reach};
}

// 浮空契書。書脊固定，書頁從右至左翻過金色裝訂線。
export function grimoire(c,t,phase,reach) {
  const ink='#111326';
  c.save();c.translate(-17,Math.round(-12-5*reach+Math.sin(t*4)));
  c.rotate(-.14-.13*reach);
  glow(c,0,-3,16,'#50fcdc6b');
  for(const side of [-1,1]) {
    c.save();c.scale(side,1);
    poly(c,[[0,-4],[9,-7],[13,-6],[11,5],[2,8],[-1,7]],ink);
    poly(c,[[0,-3],[11,-5],[10,4],[1,6]],'#633886');
    line(c,1,5,9,3,brass);
    poly(c,[[0,-3],[5,-6],[11,-5],[9,0],[5,0],[0,3]],'#ffe2a0');
    line(c,0,-3,5,-6,ivory);line(c,5,-6,10,-5,ivory);
    line(c,3,-2,7,-3,'#aa6743');rect(c,4,-1,2,1,'#ae724d');
    c.restore();
  }
  if(phase>0 && phase<.8) {
    const a=phase*Math.PI/.8,x=10*Math.cos(a),y=-5-8*Math.sin(a);
    poly(c,[[0,-3],[x,y],[x*.86,y+5],[0,3]],ivory);
    line(c,0,-3,x,y,jade);
  }
  // 封扣呼應夥伴胸甲，翻頁時兩枚浮晶向書脊聚合。
  poly(c,[[-5,3],[0,-2],[5,3],[0,9]],ink);
  poly(c,[[-4,3],[0,-1],[4,3],[0,8]],brass);
  poly(c,[[-2,3],[0,1],[2,3],[0,6]],'#008baa');
  rect(c,-1,2,2,2,ivory);
  for(const sign of [-1,1]) {
    const x=sign*Math.round((1-reach)*8+3);
    const y=Math.round(-9-reach*5+sign*2*Math.sin(t*3));
    const col=sign<0?'#c47aff':'#46eaff';
    glow(c,x,y,7,col+'7a');
    poly(c,[[x-3,y],[x,y-4],[x+3,y],[x,y+4]],ink);
    poly(c,[[x-2,y],[x,y-3],[x+2,y],[x,y+3]],col);
    rect(c,x-1,y-1,1,2,ivory);
  }
  if(reach>.25) spark(c,0,-10-6*reach,5*reach,ivory);
  c.restore();
}

// 環形法印以手掌為錨，內外兩圈反向轉動。
export function palmSeal(c,x,y,phase) {
  if(phase>=.87) return;
  const pulse=Math.sin(Math.PI*phase/.87);
  c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,(.87-phase)*3);
  const r=7+12*pulse;
  glow(c,0,0,r*1.65,'#42ffdad0');
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    for(let i=0;i<3;i++){
      const k=(phase*1.7+i/3)%1,dx=10+k*24,dy=Math.sin(k*Math.PI)*12;
      c.save();c.globalAlpha*=pulse;
      poly(c,[[dx-9,dy+2],[dx-4,dy-2],[dx+4,dy-3],[dx,dy+1]],side<0?'#bfa0ff':jade);
      spark(c,dx,dy,3,ivory);c.restore();
    }
    c.restore();
  }
  c.scale(.58,1);c.rotate(phase*4);
  for(const [radius,col] of [[r,jade],[r*.74,ivory]]) {
    c.strokeStyle=col;c.lineWidth=1.5;
    c.beginPath();c.arc(0,0,radius,0,2*Math.PI);c.stroke();
  }
  for(let i=0;i<8;i++) {
    c.rotate(Math.PI/4);
    poly(c,[[0,-r-4],[2,-r],[0,-r+3],[-2,-r]],i%2?brass:ivory);
  }
  c.rotate(-phase*9);
  const d=r*.61;
  for(let i=0;i<4;i++) {
    line(c,0,-d,d,0,jade,1.5);c.rotate(Math.PI/2);
  }
  spark(c,0,0,6,ivory);
  c.restore();
}

// 傷害在按下普攻時結算。先亮起命中點，再以短促的雙色尾跡補出移動方向。
export function spiritBolt(c,shot,phase) {
  if(!shot || phase>=.93) return;
  const {x,y,startX,startY,dir,impact}=shot;
  const distance=(x-startX)*dir;
  const fromX=startX+dir*Math.min(27,Math.max(0,distance*.55));
  const fromY=startY-22,dx=x-fromX,dy=y-fromY;
  const span=Math.hypot(dx,dy),fly=1-(1-Math.min(1,phase/.4))**2;
  c.save();c.translate(fromX,fromY);c.rotate(Math.atan2(dy,dx));
  if(span>5 && phase<.67) {
    const tip=span*fly,tail=Math.max(0,tip-48+Math.max(0,phase-.4)*180);
    c.save();c.globalAlpha*=Math.min(1,(.67-phase)*4);
    const width=Math.min(1,span/40);
    for(const side of [-1,1]) {
      const col=side===1?'#ad91ff':jade;
      for(let j=0;j<12;j++) {
        const q=j/12,v=(j+1)/12;
        const arc=k=>side*width*Math.sin(k*Math.PI)*(6+Math.cos(k*6+phase*19)*3);
        line(c,tail+(tip-tail)*q,arc(q),tail+(tip-tail)*v,arc(v),col,2);
      }
    }
    poly(c,[[tail,0],[tip-5,-4],[tip+4,0],[tip-5,4]],'#33dfc9');
    line(c,tail,0,tip,0,ivory,2);
    glow(c,tip,0,18,'#54ffecdf');
    poly(c,[[tip-8,0],[tip,-6],[tip+7,0],[tip,6]],jade);
    spark(c,tip,0,7,ivory);
    c.restore();
  }
  c.restore();
  if(!impact) return;
  c.save();c.translate(x,y);
  c.globalAlpha*=Math.min(1,(.93-phase)*2);
  glow(c,0,0,24,'#3bfdd6c0');
  spark(c,0,0,14*(1-phase),ivory);
  for(let j=0;j<9;j++) {
    const a=j*2.4+phase*.4,d=(6+(j%3)*4)+phase*16;
    const px=Math.cos(a)*d,py=Math.sin(a)*d;
    if(j%3===0) spark(c,px,py,4,brass);
    else line(c,px*.68,py*.68,px,py,j%2?jade:ivory,2);
  }
  c.restore();
}
