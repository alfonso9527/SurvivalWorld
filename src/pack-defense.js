import { legionDefense } from './legion-battle.js';
import { bloodDefense } from './blood-state.js';
import { shadowDefense } from './assassin-state.js';
import { bowDefense } from './bow-state.js';
import { activeUnits, hasUnit, fallSpirits, refreshPack, maxSpirit, spiritStats, bonusOf } from './contract.js';
import { spiritList, learned } from './contract-data.js';
import { contractHeal } from './contract-cast.js';

function downSpirit(p,u,emit) {
  const a=p.pack;
  if(a.buff.immortal) {u.hp=1;return;}
  fallSpirits(p,[u]);
  emit('note',spiritList[u.id].name+(u.egg?' 化為鳳凰蛋':' 陣亡，可在契約頁復甦'));
}
export function shareDamage(p,damage,emit,enemy=null,wave=false,fixed=false) {
  if(p.legion) return legionDefense(p,damage,emit,enemy,wave);
  if(p.blood) return bloodDefense(p,damage,emit);
  if(p.assassin) return shadowDefense(p,damage,emit);
  if(p.bow) return bowDefense(p,damage,emit);
  const a=p.pack;
  if(!a || !damage) return damage;
  const b=a.buff;
  if(wave && hasUnit(p,8) && !a.units[8].passive) {
    a.units[8].passive=10;a.devour++;b.absorb=5;
    emit('note','萬物歸腹 · 吸收衝擊波');return 0;
  }
  // 異常抗性只套用在契約上，不改其他職業或怪物的基礎傷害。
  if(!b.purify && !(a.rally && learned(p,'rally1'))) {
    const resist=1-.16*learned(p,'control');
    if(wave) for(const v of activeUnits(p)) v.slow=3*resist;
    if(enemy?.kind==='runner') b.poison=4*resist*(1-.3*bonusOf(p,3));
  }
  if(enemy && hasUnit(p,7)) enemy.retaliate=true;
  if(!fixed) {
    if(enemy?.weakness>0) damage*=.7;
    if(wave) damage*=1-.1*learned(p,'affinity');
    if(b.defense || hasUnit(p,10)) damage*=.8;
    if(a.barrier) damage*=1-.1*learned(p,'barrier');
    damage=Math.max(0,damage-bonusOf(p,7));
  }
  if(learned(p,'refuge') && !b.refuge && p.hp-damage<p.max*.35) {
    a.shield+=10*learned(p,'refuge');b.refuge=24;
  }
  const block=Math.min(a.shield,damage);
  a.shield-=block;damage-=block;
  let list=activeUnits(p);
  if(learned(p,'bond2')) {
    const healthy=list.filter(u=>u.hp>maxSpirit(p,u)*.35);
    if(healthy.length) list=healthy;
  }
  const share=list.length?Math.floor(damage*(learned(p,'bond1')?.45:1/3)):0;
  let pool=share;
  if(learned(p,'bond3')) {
    const cost=Math.min(Math.floor(a.mp),Math.floor(share/2));
    a.mp-=cost;pool-=cost;
  }
  let unpaid=0;
  for(const u of list) {
    const stats=spiritStats(p,u);
    const reduction=fixed?1:(learned(p,'bond1')?.8:1)*(u.revived?.6:1)/(1+(wave?stats.resist:stats.armor));
    const portion=pool/list.length;
    const hit=portion*reduction;
    const absorbed=Math.min(hit,u.shield);
    u.shield-=absorbed;
    const loss=hit-absorbed;
    if(loss>u.hp && !b.immortal) unpaid+=(loss-u.hp)/reduction;
    u.hp=Math.max(0,u.hp-loss);
    if(!u.hp) downSpirit(p,u,emit);
    else if(u.id===3 && !u.passive && u.hp<stats.max*.35) {
      u.passive=20;contractHeal(p,u,stats.max*.4);u.slow=0;emit('note','蟒 · 蛻皮');
    }
  }
  const net=fixed?damage-share+unpaid:Math.max(0,Math.round(damage-share+unpaid));
  if(net>=p.hp && hasUnit(p,6) && !b.rabbit) {
    const rabbit=a.units[6];
    rabbit.hp=0;rabbit.out=false;rabbit.flash=0;
    refreshPack(p);b.rabbit=60;
    p.hp=Math.max(1,Math.ceil(p.max*.4));
    emit('note','以命換命 · 玉兔替你擋下致命一擊');
    return 0;
  }
  return net;
}
