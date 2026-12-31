import { takeMountHit } from './mount-battle.js';
import { petOf, lockedItem } from './partner-data.js';
import { petGearMode, collectEquipment } from './recycling.js';
import { roomFor } from './warehouse.js';
import { divineGuard } from './divine-combat.js';
import { divineWin, lotusSave } from './divine-state.js';
import { wearingGod } from './divine-data.js';
import { ensurePost, sighting } from './outpost.js';
import { starDamage, starOpening } from './star-armor.js';
import { readReaper, linkCourt } from './legion-battle.js';
import { leaveSoul, graveVictory } from './legion.js';
import { readBlood } from './blood-state.js';
import { shadowEvade, readShadows } from './assassin-state.js';
import { bowEvade } from './bow-state.js';
import { dimensionSlow, dimensionHidden } from './blade-dimension.js';
import { timeStop } from './blade-end.js';
import { breakFocus } from './sword-focus.js';
import { parrySword } from './sword.js';
import { borrowRaidSkills } from './raid-card.js';
import { raidRooms } from './raid-rooms.js';
import { roomState, roomInput, inspectMask, stepRoom, roomPower } from './raid-rules.js';
import { tossGear, advanceDrops, nearbyGear } from './ground-gear.js';
import { BASE, STEP, monster } from './data.js';
import { summonLevel } from './summon-data.js';
import { guildTarget } from './guild.js';
import { readyFighter } from './promotion.js';
import { fighterStep, eat, monsterGuard } from './game.js';
import { shareDamage } from './pack-defense.js';
import { ordinaryBossXP, xpGain, applyExperience } from './workshop.js';
import { receiveRaidItem } from './equipment.js';
import { rollRaidItem, raidItems } from './raid-gear.js';
import { raidCardCount, clockBounds, clockCenter, raidLife, raidMoves, raidPatterns, clockPhase, raidExperienceFactor } from './raid-data.js';

export const raidTier=p=>summonLevel(p.rank).tier;
export const raidXP=(p,tier)=>xpGain(p,ordinaryBossXP)*raidExperienceFactor(tier);
export function beginRaid(s,{tier=raidTier(s.hero),useCard=false,keys,deep=false}={},write) {
  if(!guildTarget(s)?.raid || s.duel || typeof useCard!=='boolean' || !Number.isInteger(tier) || !raidRooms[tier]) return null;
  const waiting=s.hero.raidDrop,cards=raidCardCount(s.hero);
  if(useCard && (waiting || !Number.isSafeInteger(cards) || cards<1 || typeof write!=='function')) return null;
  if(waiting) tier=raidItems[waiting.id].tier;
  const battle=structuredClone(s),p=battle.hero,max=raidLife(tier);
  // 正式星門沿用本人的香火、境界時間和共用冷卻。試打只操作分身。
  if(p.legion?.court && write && !useCard)linkCourt(p,s.hero);
  if(p.partners && write)p.partners=s.hero.partners;
  if(p.divine && write) p.divine=s.hero.divine;
  // 避開兩側機關，讀取待撿物與原鐘塔沿用舊起點。
  readyFighter(p,clockCenter-(tier && !waiting?62:105),1);
  if(useCard && !borrowRaidSkills(p,keys)) return null;
  const boss={...monster(clockCenter,true),kind:raidRooms[tier].id,hp:max,max,clockCore:100*(tier+1),ice:0};
  Object.assign(battle.floor,{enemies:[boss],blocks:[],ledges:[],sites:[],zones:[],loot:[]});
  battle.duel={raid:true,tier,useCard,bounds:clockBounds,ticks:0,result:'',phase:1,pattern:0,rest:2,
    wind:0,flash:0,charge:0,open:0,dodges:0,hits:0};
  Object.assign(battle.duel,{deep:deep===true && !waiting,breach:0,
    sources:{hero:0,spirit:0,status:0,finish:0}});
  if(tier) battle.duel.room=roomState(tier);
  if(waiting) {
    const {ticks,dodges,hits,id,x}=waiting;
    boss.hp=0;boss.x=x;
    Object.assign(battle.duel,{ticks,dodges,hits,result:'loot'});
    battle.floor.loot.push({x,y:boss.y,type:id});
  }
  if(useCard) {
    // 分身準備妥當後才扣卡。寫檔衝突不入場，任何時候都不把分身存回公會。
    const hero={...s.hero,raidCards:cards-1};
    if(!write({...s,hero})) return null;
    s.hero.raidCards=p.raidCards=hero.raidCards;
  }
  return {battle,origin:s.hero,tier};
}
// 紅框和安全帶只在起手時取座標。繪圖和命中讀同一份範圍，不在落招時追蹤玩家。
export function raidTarget(key,x) {
  const [lo,hi]=clockBounds;
  if(key==='wave') return {key,left:lo,right:hi};
  if(key==='sweep') return {key,left:x<clockCenter?lo:clockCenter-8,right:x<clockCenter?clockCenter+8:hi};
  if(key==='refuge') {
    const to=x<clockCenter?clockCenter+60:clockCenter-60;
    return {key,left:to-44,right:to+44};
  }
  const width=key==='echo'?54:72;
  return {key,left:Math.max(lo,x-width),right:Math.min(hi,x+width)};
}
export function raidContact(p,mark) {
  const inZone=p.x>=mark.left && p.x<=mark.right;
  if(mark.key==='wave') return p.y>BASE-32;
  return mark.key==='refuge'?!inZone:inZone;
}
export function clockHit(p,m,key,emit) {
  return raidHit(p,m,raidMoves[key].hit,key==='wave',emit,key==='sweep');
}
export function raidHit(p,m,amount,wave,emit,push=false) {
  if(dimensionHidden(p)) return;
  if(wearingGod(p)) {divineGuard(p,m);return;}
  if(shadowEvade(p) || bowEvade(p) || p.hurt || p.career.ward || parrySword(p,emit)) return;
  // 滿血且無減傷也能承受十擊。增加生命上限不會提高首領傷害。
  const raw=Math.min(amount,Math.floor((p.max-1)/10));
  const net=takeMountHit(p,shareDamage(p,Math.max(0,raw-monsterGuard(p)),emit,m,wave),m,wave,emit);
  p.hp=Math.max(0,p.hp-net);breakFocus(p,net);
  if(push) {
    // 擺刃把站在刃側的挑戰者推離射程。沿用移動阻力和場地邊界，不直接改座標。
    p.vx=m.dir*1100;
    emit('note','被擺刃推開！往鐘塔中央靠近');
  }
  p.hurt=.65;
  emit('hurt','',p.x,p.y-26,null,{amount:net,source:'hurt'});
}
function windClock(d,m,p,emit) {
  const phase=clockPhase(m);
  if(d.phase!==phase) {
    d.phase=phase;d.pattern=0;
    emit('note',phase===2?'逆擺 · 找綠色光柱！':'午夜 · 墜錘後還有回音！');
  }
  const pattern=raidPatterns[phase-1],key=pattern[d.pattern];
  d.pattern=(d.pattern+1)%pattern.length;
  d.mark=raidTarget(key,p.x);
  d.wind=d.duration=raidMoves[key].wind;
  m.dir=p.x<m.x?-1:1;
}
function clockStep(d,m,p,emit) {
  d.flash=Math.max(0,d.flash-STEP);
  d.open=Math.max(0,d.open-STEP);
  m.hurt=Math.max(0,m.hurt-STEP);
  m.ice=Math.max(0,m.ice-STEP);
  if(!d.wind) {
    d.rest-=STEP;
    if(d.rest<=0) windClock(d,m,p,emit);
    return;
  }
  d.wind=Math.max(0,d.wind-STEP);
  if(d.wind) return;
  const key=d.mark.key;
  d.flash=.32;
  d.rest=d.phase===3 && key==='hammer' ? .35 : [3.8,3.1,2.4][d.phase-1];
  if(raidContact(p,d.mark)) {
    d.hits++;
    clockHit(p,m,key,emit);
  } else {
    d.dodges++;
    if(++d.charge===3) {
      d.charge=0;d.open=7;
      emit('note','鐘甲破裂！7 秒內傷害提高 50%');
    }
  }
}
// 每一段直接使用職業交付的傷害。共用機關與反擊時機，終焉在收刀時才結算扣血。
export function raidDamage(d,emit) {
  const mitigate=(m,amount,authority='',shred=0,sage=false)=>{
    if(m.hp<=0 || amount<=0) return 0;
    // 鏡像遮住本體時仍無法命中。其餘開窗、護甲與冰凍倍率不影響比例段。
    if(authority==='percent') return roomPower(d)===0?0:amount;
    if(authority==='execute' || authority==='pierce') return amount;
    const defense=roomPower(d);
    const rate=!defense?(sage?1:0):defense+(1-defense)*shred;
    const value=amount*rate*(d.open?1.5:1)*(m.ice && authority!=='god'?1.06:1);
    // 絕對暗殺只穿透被護盾擋下的部分，鏡像期間仍須先找到本體。
    return authority==='shadow' && value>0 && value<amount?value+(amount-value)*.25:value;
  };
  const hit=(m,amount,cue,source='hero',critical=false,authority='',minimum=0,shred=0,sage=false)=>{
    const loss=starDamage(d,m,mitigate(m,amount,authority,shred,sage),source,authority,minimum);
    if(!loss) return;
    if(loss<=minimum) critical=false;
    m.hp-=loss;
    m.hurt=.12;
    emit(critical?'critical':'hit','',m.x,m.y-48,cue,{amount:loss,source,critical,target:m,big:true});
  };
  mitigate.final=(target,total,fixed=0)=>starDamage(d,target,total,'finish','',0,fixed);
  hit.mitigate=mitigate;
  return hit;
}
function raidPetPickup(s){
  const p=s.hero,o=s.floor.loot[0],pet=petOf(p,1);
  if(!o || !pet || o.toss || Math.abs(p.x-o.x)>([110,350][pet.i]??Infinity))return null;
  const mode=petGearMode(p,o.type);
  return mode<0 || mode===2 && !roomFor(s.home,o.type)?null:o;
}
export function advanceRaid(match,input,emit=()=>{},random=Math.random) {
  const {battle:s}=match,d=s.duel,p=s.hero,m=s.floor.enemies[0];
  if(d.result==='loot') {
    fighterStep(s,{axis:input.axis,jump:input.jump,down:input.down},STEP,emit,random);
    advanceDrops(s.floor.loot,STEP);
    if(raidPetPickup(s)){d.autoLoot=true;return d.result='picked';}
    if(input.pickup && nearbyGear(s)) return d.result='picked';
    return '';
  }
  if(d.result) return d.result;
  const finishing=()=>readReaper(p)?.end || readBlood(p.blood)?.moon || readShadows(p.assassin)?.list;
  // 已經擊倒首領時播完名單或血月收招，停止首領計時與攻擊。
  if(m.hp<=0 && finishing()) {
    fighterStep(s,{},STEP,emit,random,raidDamage(d,emit));
    if(!finishing()) d.result='won';
    return d.result;
  }
  if(timeStop(p)) {
    fighterStep(s,{},STEP,emit,random,raidDamage(d,emit));
    if(!timeStop(p) && m.hp<=0) d.result='won';
    return d.result;
  }
  d.ticks++;
  if(input.eat) eat(s,emit);
  const roomKeys=roomInput(d,p,input),keys=wearingGod(p)?input:roomKeys;
  if(d.tier===3) inspectMask(d,m,p,keys,emit);
  fighterStep(s,keys,STEP,emit,random,raidDamage(d,emit));
  if(timeStop(p)) return '';
  if(m.hp>0 && (!dimensionSlow(p) || d.ticks%4===0)) {
    const dodges=d.dodges;
    if(p.divine && m.ice>0) {m.ice=Math.max(0,m.ice-STEP);m.hurt=Math.max(0,m.hurt-STEP);}
    else if(d.room) stepRoom(d,m,p,emit,(amount,wave)=>raidHit(p,m,amount,wave,emit));
    else clockStep(d,m,p,emit);
    starOpening(d,dodges,emit);
  }
  if(!p.hp) lotusSave(p,s.floor.n,emit);
  d.result=p.hp<=0?'lost':m.hp<=0 && !finishing()?'won':'';
  return d.result;
}

// 體驗分身只能結算勝利。正式挑戰才有待撿物件和拾取階段。
function clearedTower(s,match,result) {
  const b=match?.battle;
  return b?.duel?.raid && b.duel.useCard===!!b.hero.raidForm && (!b.duel.useCard || result==='won') &&
    match.tier===b.duel.tier &&
    b.floor.enemies[0]?.kind===raidRooms[match.tier]?.id && b.duel.result===result && b.floor.enemies[0]?.hp===0 &&
    b.hero.hp>0 && match.origin===s.hero && guildTarget(s)?.raid;
}
export function recordRaidVictory(s,match,write,random=Math.random) {
  if(!clearedTower(s,match,'won') || s.hero.raidDrop) return false;
  const b=match.battle,d=b.duel;
  const p=structuredClone(s.hero),xp=raidXP(p,d.tier);
  // 兩種模式按關卡給相同經驗，只用公會本人的等級、天賦與轉階上限。
  p.xp+=xp;
  applyExperience(p);
  if(d.useCard) {
    if(!write({...s,hero:p})) return false;
    s.hero=p;
    d.xp=xp;
    d.result='settled';
    return true;
  }
  const item=match.item??=rollRaidItem(p,d.tier,random);
  if(p.divine) divineWin(p,{boss:true},()=>{});
  if(p.legion) leaveSoul(p,b.floor.enemies[0],s.floor,d.tier);
  else graveVictory(p,{boss:true},()=>match.sealRoll??=random(),()=>{});
  const o=tossGear(b,b.floor.enemies[0].x,item.id);
  p.raidDrop={id:item.id,x:o.x,ticks:d.ticks,hits:d.hits,dodges:d.dodges,xp};
  const rate=petOf(p,1)?.rate;
  if(rate && (match.petRoll??=random())<rate)p.raidDrop.extra=(match.petExtra??=rollRaidItem(p,d.tier,random)).id;
  p.kills++;
  const home=structuredClone(s.home),post=ensurePost(home);
  sighting(home,{},d.tier,true);
  const first=d.deep && !post.stars.includes(d.tier);
  if(first) post.stars.push(d.tier);
  if(!write({...s,hero:p,home})) return false;
  s.home=home;d.star=first;
  match.origin=s.hero=p;
  b.floor.loot.push(o);
  b.floor.enemies[0].x=o.x;
  Object.assign(d,{result:'loot',wind:0,flash:0,open:0,mark:null});
  return true;
}
// 只在場內撿到同一件裝備時提交。移除待撿紀錄與發裝必須同一筆成功。
export function settleRaid(s,match,write) {
  if(!clearedTower(s,match,'picked')) return null;
  const b=match.battle,r=s.hero.raidDrop,o=b.duel.autoLoot?raidPetPickup(b):nearbyGear(b);
  if(!r || !o || r.id!==o.type || r.x!==o.x || raidItems[r.id].tier!==b.duel.tier) return null;
  const p=structuredClone(s.hero),item=raidItems[r.id];
  const home=structuredClone(s.home);
  let message='',waiting=false;
  for(const id of [r.id,r.extra].filter(Boolean)){
    const mode=petGearMode(p,id);
    if(message && mode<0){
      p.raidDrop={...r,id};delete p.raidDrop.extra;
      waiting=true;break;
    }
    let earned=mode>=0?collectEquipment(p,home,id,mode):'';
    if(!earned && p.raidGear?.owned.includes(id) && (lockedItem(p,id) || id===r.extra || b.duel.autoLoot)){
      earned=collectEquipment(p,home,id,2);
      if(!earned){
        if(id!==r.extra || id===r.id && !message)return null;
        p.raidDrop={...r,id};delete p.raidDrop.extra;
        waiting=true;break;
      }
    }
    message+=(message?' · 追加 '+raidItems[id].name+' ':'')+(earned||receiveRaidItem(p,raidItems[id]));
  }
  if(waiting)message+=' · 追加裝備留在星門，重新進場可撿取';
  else delete p.raidDrop;
  if(!write({...s,hero:p,home})) return null;
  s.hero=p;s.home=home;
  b.floor.loot.length=0;
  b.duel.result='settled';
  return {xp:r.xp,item,message};
}
