import { shadowMark } from './assassin-state.js';
import { shadowPower, shadowStrike, shadowDamage, breakVeil } from './assassin-hits.js';

// 每波十影各四刀，二十五波正好千刀。只將同一落點的數字合併，避免建立上千個特效物件。
export const listTiming={reveal:.55,assault:2.55,impact:5.55,end:6,shades:10,waves:25,perShade:4};
export function openDeathList(ctx,targets) {
  const {p,m}=ctx;
  m.queue=[];
  for(const o of targets) shadowMark(m,o);
  m.list={age:0,wave:0,targets,intent:p.assassin.intent,power:shadowPower(p,m),paid:false,open:breakVeil(m)};
  p.assassin.intent=0;p.vx=0;p.swing=0;
}
export function advanceDeathList(ctx,dt) {
  const {m,p,emit}=ctx,q=m.list,t=listTiming;
  if(!q) return;
  if(p.hp<=0 || p.guild || ctx.s.travel || ctx.s.dead) {m.list=null;return;}
  q.age+=dt;
  q.targets=q.targets.filter(o=>o.hp>0 && m.field.enemies.includes(o) && ctx.allowed(o));
  while(q.wave<t.waves && q.age>=t.reveal+(t.assault-t.reveal)*q.wave/t.waves) {
    for(const o of q.targets) shadowStrike(ctx,o,t.shades*t.perShade,.12,{list:true,back:true,open:q.open && !q.wave});
    q.wave++;
  }
  if(q.age>=t.impact && !q.paid) {
    q.paid=true;
    let total=0;
    for(const o of q.targets) {
      if(o.hp<=0) continue;
      const tag=shadowMark(m,o),amount=q.power*tag.count*q.intent;
      tag.count=0;
      total+=shadowDamage(ctx,o,amount,true);
    }
    emit('bank','死亡名單 · '+q.intent+' 殺意 · 終結 '+Math.round(total).toLocaleString('zh-TW'));
  }
  if(q.age>=t.end) m.list=null;
}
