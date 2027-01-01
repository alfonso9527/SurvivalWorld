import { frozenHours } from './legend-arts.js';
import { timeEchoes } from './blade-dimension.js';
import { endMultipliers } from '../src/blade-routes.js';
import { rect, poly, glow, line, textAt } from './paint.js';
import { endTiming } from '../src/blade-end.js';
import { swordArts } from '../src/sword-data.js';

const tint=['#60eeff','#dd94ff','#ffc467','#83aaff','#a4fff0','#d4ecff'];
const clamp=n=>Math.max(0,Math.min(1,n));
// 刀光兩端逐漸收細。殘留的暗線在收刀一刻才崩解。
function scar(c,x,y,angle,len,u,color) {
  if(u<0 || u>=1) return;
  const h=1+3*(1-u)**2,r=len*.5,end=r*(2*clamp(u*6)-1);
  c.save();c.translate(x,y);c.rotate(angle);
  c.globalAlpha*=Math.min(1,(1-u)*3);
  poly(c,[[-r,1],[0,-h-1],[end,0],[0,h*1.4]],'#030c28');
  poly(c,[[-r,0],[0,-h],[end,0],[0,h]],color);
  poly(c,[[-r*.9,0],[0,-.78],[end,0],[0,.78]],'#ffffff');
  for(let i=0;i<6;i++) rect(c,(i*.27-.7)*r,(i%2?1:-1)*(3+(1+i%3)*u*6),i%3+1,1,color);
  c.restore();
}
export function endCamera(q,cam,w,solo=false) {
  if(solo && q.targets.length===1) {
    const shift=q.targets[0].x-cam-w/2;
    return cam+shift*clamp(q.age/endTiming.start)*clamp((endTiming.sheathe-q.age)*3);
  }
  if(q.book<0 || q.age>=endTiming.sheathe) return cam;
  // 每一卷取一處遠近不同的落點，亂斬階段回到出招位置。
  const mark=q.targets[Math.floor(Math.min(4,q.book)*q.targets.length/5)];
  const dx=mark.x-cam-w/2;
  const shift=Math.abs(dx)>w*.34?dx:0;
  return cam+shift*clamp((endTiming.sheathe-q.age)*2.6);
}
export function endScene(c,p,q,cam,w,t,hero,alpha=1) {
  const age=q.age,storm=age-endTiming.storm,returning=age-endTiming.sheathe,impact=age-endTiming.impact;
  const color=tint[q.book]??'#c3f7ff';
  c.save();
  c.globalAlpha=alpha*.58*clamp(age*6)*clamp((endTiming.done-age)*3);
  rect(c,cam-w,-550,w*3,1500,'#030926');
  c.globalAlpha=alpha;
  frozenHours(c,p,q,cam,w,color);
  timeEchoes(c,p,q,cam,w,t,hero);
  if(q.book<0 || returning>=0) {
    // 原創收刀動作沿用玩家的紙娃娃，先壓低重心再合鞘。
    const settle=clamp(returning/.6);
    glow(c,p.x,p.y-17,44+settle*16,'#55dfff65');
    c.globalAlpha=1;
    hero(c,{...p,sheatheEnd:clamp(1-settle**3),hurt:0,swing:0},t+age,false,0,0);
    c.globalAlpha=alpha;
    if(impact>=0) {
      const f=clamp(impact/.34);
      glow(c,p.x+7*p.dir,p.y-13,62*(1-f),'#ffdc87df');
      scar(c,p.x,p.y-13,-.05,w*1.9,Math.max(.14,f),'#fff3bb');
      for(let i=0;i<32;i++) {
        const x=p.x+Math.cos(i*2.4)*(18+f*152),y=p.y-18+Math.sin(i*2.4)*(8+f*87);
        line(c,x,y,x+Math.cos(i*2.4)*8,y+Math.sin(i*2.4)*6,i%2?color:'#ffe1a5',2);
      }
    }
  }
  if(q.book>=0 && impact<0) {
    const beat=storm<0?(age-endTiming.start)/.18:storm/.085,step=Math.floor(beat),u=beat-step;
    const visible=q.targets.filter(m=>m.x>=cam-w*.3 && m.x<=cam+w*1.3);
    for(const [index,m] of visible.entries()) {
      const y=m.y-(m.target.big?42:22),x=m.x;
      if(returning<0) {
        const dir=(step+index)%2?1:-1,dy=storm>=0?Math.sin(step*2.4)*35:0;
        const span=storm>=0?139:90;
        const draw=(v,opacity)=>{
          c.save();c.globalAlpha=opacity*(index===step%visible.length && v===u?1:alpha);
          hero(c,{...p,x:x+dir*(v-.5)*span,y:y+19+dy-Math.sin(v*Math.PI)*10,dir,hurt:0,
            swing:.32*(1-v),attackPhase:v,combo:step%2},t+age,false,1,.8);c.restore();
        };
        draw(clamp(u-.33),.16);draw(clamp(u-.16),.34);draw(u,index===step%visible.length?.98:.47);
        const angle=[-.24,.48,-.04,1.03,-.69,step*1.73][q.book];
        scar(c,x,y+dy,dir*angle,span*1.56,.06+u*.7,color);
        if(q.key && swordArts[q.key].radial) scar(c,x,y,angle+.78,span*1.3,.1+u*.7,'#d4fbff');
      }
      if(storm<0) for(let j=0;j<4;j++) {
        scar(c,x+12*Math.sin(j*12),y+8*Math.cos(12*j),step*1.06+j*1.9,87,(u+j)/4,color);
      }
    }
    if(storm>=0) {
      // 收刀前讓人物周圍的刀痕先散去，露出手腕與入鞘的金光。
      c.globalAlpha=alpha*(1-.98*clamp(returning*5));
      const count=Math.min(46,Math.floor(storm*74));
      for(let i=0;i<count;i++) {
        const v=storm-i/74;
        scar(c,cam+w*((i*.618)%1),113+180*((i*.38271+i*i*.021)%1),i*2.41+.13,
          Math.min(325,w*(.47+.35*(i%4)/3)),Math.min(.94,v*.94),i%5?'#84d6ff':'#ffcf96');
      }
    }
  }
  c.restore();
}
export function endCaption(c,q,w) {
  const x=w/2,y=w<440?132:122,width=Math.min(w-12,200),tone=tint[q.book]||'#ddfbff';
  c.save();
  rect(c,x-width/2,y-16,width,34,'#050e24e0');
  const title=q.paid?'終焉　× '+endMultipliers.finish:q.book<0?'終 焉　·　時 停':q.age>=endTiming.sheathe?'合 鞘':q.book===5?'萬 刃':('壹貳參肆伍'[q.book]+'　'+q.label+' × '+endMultipliers.book);
  textAt(c,title,x,y-6,12,tone);
  textAt(c,q.paid?'收刀 '+Math.round(q.burst)+' ＋ 各敵 '+q.focus+'%':'七影 · 劍心 '+q.focus+'　累計 '+Math.round(q.total),x,y+7,9,'#fff3cc');
  for(let i=0;i<5;i++) rect(c,x-width/2+i*width/5,y+18,width/5-2,2,i<=q.book?tint[i]:'#43607a');
  c.restore();
}
