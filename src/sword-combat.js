import { martialMana } from './combat-attributes.js';
import { swordStats, swordArts, swordKit } from './sword-data.js';
import { swordEvolution } from './sword-tree.js';
import { bladeCost, gainFocus, readMotion } from './sword-focus.js';

export const bladeAnswer=a=>3+.5*(a.sp?.quickAnswer||0);
export const lotusTime=a=>1.2+.1*(a.sp?.lotusGuard||0);
export function bladeBasic(p) {
  const a=p.swordplay,s=a.sp??{},base=swordKit.basic,d=swordEvolution(p,'basic');
  const radial=!!s.tripleStar && a.chain===2;
  const extra=a.stance==='flyingForm'?24*s.flyingForm:0;
  const range=extra+(radial?108+(s.heavenStar?48:0):base.range+(s.twinStar?12:0));
  return {...base,range,radial,name:d?.name??base.name,desc:base.desc+(d?' '+d.desc:'')};
}
// 同一份距離資料供命中、劍招演出及公會預告使用，不改動原始招式表。
export function bladeShape(a,key) {
  const spec={...swordArts[key]},s=a.sp??{};
  if(key==='drawCut') spec.range=swordStats(a.tree,s).range;
  if(key==='thousandCuts' && s.manyCuts) spec.range+=38;
  if(key==='moonCut' && s.roundMoon) Object.assign(spec,{radial:true,range:116});
  if(key==='cragCut' && s.rockWave) Object.assign(spec,{radial:true,freeze:.6});
  if(key==='flyingBlade' && s.skyBlade) delete spec.limit;
  if(key==='rainBlades' && s.jadeRain) spec.freeze+=1;
  if(key==='windCut' && s.typhoon) spec.range+=44;
  if(spec.hit && key!=='drawCut') spec.range+=spec.radial?6*(s.wideCircle||0):8*(s.farEdge||0);
  return spec;
}
export function swordStrike(p,key,base,focus=p.swordplay.focus) {
  const a=p.swordplay,s=a.sp??{},stats=swordStats(a.tree,s);
  const spec=key?bladeShape(a,key):{...base};
  let scale=spec.scale??1,bonus=p.hp<p.max/2?.1*(s.unbroken||0):0;
  if(!key) {
    if(a.chain===2) scale=stats.third;
    else if(a.chain!==1) scale+=.2*(s.openEdge||0);
    bonus+=.06*(s.keenEdge||0)+(a.buff?.starArray?.35:0);
    if(focus===100) bonus+=.1*(s.fullEdge||0);
  } else {
    if(key==='drawCut' && s.longDraw) scale++;
    if(key==='drawCut'||key==='sunPierce') scale+=.4*(s.skyHeart||0);
    if(key==='thousandCuts') scale=stats.finish;
    if(key==='flyingBlade' && s.skyBlade) scale+=.8;
    if(key==='rainBlades' && s.jadeRain) scale++;
    scale+=.3*(s.masterBlade||0);
    bonus+=bladeCost(a,key)>=10?.05*(s.bladeHeart||0):.08*(s.steadyHand||0);
    if(spec.limit===1) bonus+=.09*(s.piercingLight||0);
    if(p.career.sprint) bonus+=.06*(s.shadowStep||0);
    if(p.grounded && Math.abs(p.vx)<1) bonus+=.07*(s.stillEdge||0);
    if(a.buff?.edgeDomain && key!=='edgeDomain') bonus+=.25;
  }
  const motion=readMotion(a);
  if(key && motion?.perfect) scale*=1.5;
  else if(spec.charge && motion?.charge>.65) scale*=1.25;
  if(focus>=75 && !spec.finish) spec.afterimage=true;
  if(focus===100 && ['moonCut','drawCut','thousandCuts'].includes(key)) spec.doubleEdge=true;
  spec.scale=scale*(1+bonus)*(a.riposte?1+stats.counter/100:1);
  return spec;
}
// 每段沿用原招式的回復量。普攻在推進連段前取值，延遲斬不受下一招影響。
export function bladeGain(a,key) {
  const s=a.sp??{};
  if(!key) return a.chain===2?10+6*(s.starFall||0):6;
  if(key==='moonCut') return 16+4*(s.moonSpirit||0);
  if(key==='windCut' && s.typhoon) return 12;
  const gain=swordArts[key]?.gain||10;
  return key==='swiftPierce' && s.swordPursuit?gain+6:gain;
}
// 普攻連段、完美拔刀獎勵、治療與加速每次出手只結算一次。
export function swordContact(p,key,gain) {
  const a=p.swordplay,s=a.sp??{};
  let speed=swordArts[key]?.haste||0;
  a.riposte=0;
  if(!key) {
    a.chain=a.chain%3+1;
    a.window=swordStats(a.tree,s).window;
    a.mp=Math.min(martialMana(p),a.mp+4);
    if(a.chain===3 && s.heavenStar) speed=2;
  } else if(key==='swiftPierce' && s.swordPursuit) speed=1;
  else if(key==='thousandCuts' && s.boundless) p.hp=Math.min(p.max,p.hp+10);
  gainFocus(a,gain+(key && readMotion(a)?.perfect?20:0));
  if(speed) p.career.sprint=Math.max(p.career.sprint,speed);
}
