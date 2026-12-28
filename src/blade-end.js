import { scarBoost, dimensionOf, etchBlade } from './blade-dimension.js';
import { bladeBooks, finalBlade, endMultipliers, echoCount } from './blade-routes.js';
import { bladeMotion, readMotion, gainFocus } from './sword-focus.js';
import { swordStrike, bladeGain } from './sword-combat.js';
import { swordArts } from './sword-data.js';
import { inside, sealed } from './physics.js';
import { area } from './regions.js';
import { luckyRoll, criticalFactor } from './luck.js';
import { activeSuit } from './fashion-power.js';
import { raidPower } from './raid-gear.js';
import { attackPower } from './workshop.js';

// 時間皆為戰鬥秒。每卷依原招式分配時點，最後一卷後才有亂斬與入鞘。
export const endTiming={start:.24,book:.72,storm:3.84,sheathe:5,impact:5.6,done:5.94};
const beats=bladeBooks.flatMap(({steps},book)=>steps.map((key,i)=>({
  at:endTiming.start+(book+i/steps.length)*endTiming.book,book,key,
  perfect:key==='sunPierce' && steps[i-1]===key
})));
for(let n=0;n<24;n++) beats.push({at:endTiming.storm+n*.046,book:5,key:''});
export const timeStop=p=>readMotion(p?.swordplay)?.stop;
export function endTargets(s) {
  if(s.hero.guild || s.duel?.room?.mirrors || s.duel?.result || s.travel) return [];
  return area(s.floor).enemies.filter(m=>m.hp>0 && (s.duel || s.floor.room>=0 || !sealed(s) || inside(m)===inside(s.hero)));
}
export function startEnd(s,targets,focus) {
  const p=s.hero,m=bladeMotion(p.swordplay);
  m.hold=m.link=m.draw=m.refund=null;
  m.trace=m.finale=m.dodge=0;
  // 取扣款前的劍心。七影只重現刀擊，不複製最後的百分比或觸發下一層分身。
  const d=dimensionOf(p);
  m.stop={field:area(s.floor),focus,echoes:echoCount,age:0,index:0,book:-1,label:'時停',total:0,
    targets:targets.map(target=>({target,x:target.x,y:target.y,loss:0,boost:scarBoost(d,target),fixed:target.max*(focus/100)})).sort((a,b)=>a.x-b.x),paid:false};
  p.swing=0;
}
// 時停中先記錄傷害再一次扣血。使用副本同一條減傷曲線，收刀不再次遞減。
// 角色的戰鬥位置由當段鎖定目標決定，身體落腳點保留在原地，不把瞬移寫入存檔。
function stopStrike(p,q,beat,random,mitigate) {
  const a=p.swordplay,m=bladeMotion(a);
  m.perfect=!!beat.perfect;
  // 時停中的傷害仍採起手耗盡後的劍心，避免回復的劍心改變後半段倍率。
  const spec=beat.key?swordStrike(p,beat.key,undefined,0):{scale:.65};
  const before=q.total;
  m.perfect=false;
  const scale=spec.scale*(1+(spec.echo?.35:0)+(spec.afterimage?.25:0)+(spec.doubleEdge?.5:0));
  const extra=(activeSuit(p)?.elite||0)+(p.career.branch===0?2:0);
  const base=attackPower(p)*scale,power=raidPower(p);
  // 機關判定後放大五套合招，後續亂斬仍採原倍率。
  const multiplier=beat.key?endMultipliers.book:1;
  for(const mark of q.targets) {
    const target=mark.target;
    if(target.hp<=0 || !q.field.enemies.includes(target)) continue;
    const execute=spec.execute && target.hp-mark.loss<target.max*.4?2:1;
    const amount=(base*execute+(target.big?extra:0))*power*(luckyRoll(p,'critical',random)?criticalFactor:1);
    const regular=amount*mark.boost;
    const loss=(mitigate?mitigate(target,regular):regular)*multiplier*(1+q.echoes);
    mark.loss+=loss;q.total+=loss;
  }
  if(q.total>before) gainFocus(a,bladeGain(a,beat.key||'storm'));
  q.book=beat.book;
  q.label=beat.key?swordArts[bladeBooks[beat.book].key].name:'亂斬';
  q.key=beat.key;
}
export function advanceEnd(s,dt,emit,random,defeat,mitigate) {
  const p=s.hero,m=readMotion(p.swordplay),q=m?.stop;
  if(!q) return false;
  if(q.field!==area(s.floor) || s.dead || s.travel || p.hp<=0 || s.duel?.result) {m.stop=null;return false;}
  q.age+=dt;
  // 冷卻從按鍵那一刻起算。時停只推進終焉本身，技能套裝和劍心都不能縮短它。
  p.career.timers[finalBlade]=Math.max(0,swordArts[finalBlade].seconds-q.age);
  while(q.index<beats.length && beats[q.index].at<=q.age+1e-8) {
    const beat=beats[q.index++];
    if(beat.book!==q.book || beat.book===5 && q.index%6===0) emit('swing');
    stopStrike(p,q,beat,random,mitigate);
  }
  if(q.age>=endTiming.sheathe) q.label='收刀';
  if(q.age+1e-8>=endTiming.impact && !q.paid) {
    q.paid=true;
    q.burst=q.total*endMultipliers.finish;
    let landed=false;
    for(const {target,loss,x,y,fixed} of q.targets) {
      if(!q.field.enemies.includes(target) || target.hp<=0 || !loss || s.duel?.room?.mirrors) continue;
      landed=true;
      const paid=mitigate?.final?mitigate.final(target,loss+q.burst,fixed):loss+q.burst+fixed;
      target.hp=Math.max(0,target.hp-paid);
      target.alert=true;target.hurt=.16;
      etchBlade(dimensionOf(p),target,q.index*(1+q.echoes));
      emit('critical','',x,y-(target.big?48:20),null,{amount:s.duel?paid:q.burst+fixed,source:'hero',critical:true,target,big:target.big,kind:target.kind});
      if(!target.hp && !s.duel) defeat(target);
    }
    if(landed) gainFocus(p.swordplay,bladeGain(p.swordplay,finalBlade));
    if(!s.duel) q.field.enemies=q.field.enemies.filter(o=>o.hp>0);
    emit('bank','終焉 · 時停合計 '+Math.round(q.total)+'　收刀 '+Math.round(q.burst)+' ＋ 各敵 '+q.focus+'%');
  }
  if(q.paid) q.label='終焉';
  if(q.age+1e-8>=endTiming.done) {
    m.stop=null;
    p.career.flash=0;
  }
  return true;
}
