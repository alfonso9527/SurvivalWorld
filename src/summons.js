import { SUMMONER, summonRoster, summonLevel } from './summon-data.js';

// 每隻召喚物各自保存生命、休養、普攻及技能計時。位置以主人為基準，換區時重整隊形。
export const spiritHealth=tier=>tier===0?16:32+4*tier;
// 攻擊與試演共用試玩數值。特效持續時間不影響實際傷害結算。
export const spiritTiming={interval:.9,cooldown:5,basic:.15,skill:.3};
export const spiritDamage=(tier,special,rally=false)=>(tier===0?1:2+tier)*(special?2:1)*(rally?2:1);
function makePack(tier) {
  return {tier,active:false,focus:0,rally:0,units:summonRoster[tier].members.map(()=>({
    hp:spiritHealth(tier),rest:0,attack:0,skill:0,flash:0,dx:0,aim:0
  }))};
}
export function syncPack(p) {
  if(p.career.job!==SUMMONER) return;
  const {tier}=summonLevel(p.rank);
  if(p.pack?.tier===tier) return;
  const active=p.pack?.active??false;
  p.pack=makePack(tier);
  p.pack.active=active;
}
export function validPack(p) {
  const pack=p.pack;
  if(p.career.job!==SUMMONER) return pack===undefined;
  if(!pack || pack.tier!==summonLevel(p.rank).tier || typeof pack.active!=='boolean' ||
    !Array.isArray(pack.units) || pack.units.length!==summonRoster[pack.tier].members.length) return false;
  const within=(n,max)=>Number.isFinite(n) && n>=0 && n<=max;
  return within(pack.focus,5) && within(pack.rally,6) && (!pack.active || pack.units.some(u=>u?.hp>0)) &&
    pack.units.every(u=>u && within(u.hp,spiritHealth(pack.tier)) && within(u.rest,12) && (u.hp===0)===(u.rest>0) &&
      within(u.attack,1) && within(u.skill,spiritTiming.cooldown) && within(u.flash,spiritTiming.skill) && within(Math.abs(u.dx),240) && within(Math.abs(u.aim),240)
      && Number.isFinite(u.dx) && Number.isFinite(u.aim));
}
export function regroupPack(p) {
  for(const u of p.pack?.units??[]) u.dx=u.aim=u.flash=0;
}
export function withdrawPack(p) {
  if(!p.pack) return;
  p.pack.active=false;
  p.pack.focus=p.pack.rally=0;
  regroupPack(p);
}
// 指令先檢查條件，失敗不扣冷卻。
export function commandPack(p,key) {
  const a=p.pack;
  if(!a || p.career.job!==SUMMONER || p.career.stage!=='play') return '尚未就職召喚師';
  if(key==='summon') {
    if(a.active) return '夥伴已在場上';
    if(!a.units.some(u=>u.hp>0)) return '夥伴休養中';
    a.active=true;
    regroupPack(p);
    return '';
  }
  if(!a.active) return '請先召喚夥伴';
  if(key==='recallPack') withdrawPack(p);
  if(key==='focusPack') a.focus=5;
  if(key==='rallyPack') a.rally=6;
  if(key==='mendPack') {
    const max=spiritHealth(a.tier);
    if(!a.units.some(u=>u.hp>0 && u.hp<max)) return '出戰夥伴的生命已滿';
    for(const u of a.units) if(u.hp>0) u.hp=Math.min(max,u.hp+10);
  }
  return '';
}
// 只分擔已扣除防禦後的怪物傷害，不干涉崩塌或永久死亡。
export function shareDamage(p,damage,emit) {
  const a=p.pack;
  if(!a?.active) return damage;
  const guardian=a.units.reduce((best,u)=>u.hp>best.hp?u:best);
  const amount=Math.min(guardian.hp,Math.floor(damage/3));
  guardian.hp-=amount;
  if(!guardian.hp) {
    guardian.rest=12;
    const member=summonRoster[a.tier].members[a.units.indexOf(guardian)];
    if(!a.units.some(u=>u.hp>0)) withdrawPack(p);
    emit('note',member.name+' 回到召喚空間休養');
  }
  return damage-amount;
}
// 夥伴只在主人同側的可達範圍內作戰。每次選敵前重查生命，雙犬不會重複結算同一目標。
export function updatePack(p,dt,enemies,walls,limits,hit,emit) {
  const a=p.pack;
  if(!a) return;
  const tick=n=>Math.max(0,n-dt);
  a.focus=tick(a.focus);a.rally=tick(a.rally);
  let left=Math.max(-240,limits[0]+10-p.x),right=Math.min(240,limits[1]-10-p.x);
  for(const w of walls) {
    const dx=w.x-p.x;
    if(dx>0) right=Math.min(right,dx-w.w/2-7);
    else left=Math.max(left,dx+w.w/2+7);
  }
  const clamp=n=>Math.max(Math.min(0,left),Math.min(Math.max(0,right),n));
  const members=summonRoster[a.tier].members;
  for(const [i,u] of a.units.entries()) {
    u.attack=tick(u.attack);u.skill=tick(u.skill);u.flash=tick(u.flash);
    if(u.rest>0) {
      u.rest=tick(u.rest);
      if(!u.rest) {
        u.hp=spiritHealth(a.tier);
        emit('note',members[i].name+(a.active?' 已歸隊':' 已可召喚'));
      }
    }
    if(!a.active || !u.hp) continue;
    const spec=members[i];
    u.dx=clamp(u.dx);
    let target=null,score=Infinity;
    for(const m of enemies) {
      const dx=m.x-p.x;
      if(m.hp<=0 || m.practice || dx<left || dx>right || Math.abs(m.y-p.y)>56) continue;
      const value=a.focus?-m.hp:Math.abs(dx-u.dx);
      if(value<score) {score=value;target=m;}
    }
    const side=i===0?1:-1;
    const delta=target?target.x-p.x:0;
    const direction=Math.sign(delta)||p.dir;
    const goal=clamp(target?delta-direction*(spec.reach*.6+side*8):side*32*p.dir);
    u.dx+=Math.max(-230*dt,Math.min(230*dt,goal-u.dx));
    if(!target || u.attack>0 || Math.abs(delta-u.dx)>spec.reach) continue;
    const special=u.skill===0;
    u.attack=spiritTiming.interval;
    if(special) u.skill=spiritTiming.cooldown;
    u.flash=special?spiritTiming.skill:spiritTiming.basic;u.aim=delta;
    const damage=spiritDamage(a.tier,special,a.rally);
    if(special && spec.freeze) target.ice=Math.max(target.ice||0,spec.freeze);
    // 保留本次出手的種類與朝向，避免由下一幀的冷卻或移動反推。
    hit(target,damage,{unit:u,special,dir:Math.sign(delta-u.dx)||direction,
      left:p.x+left,right:p.x+right});
    if(p.pack!==a) break;
  }
}
