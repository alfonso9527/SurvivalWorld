import { collapseRemaining } from './world.js';
import { inProfession } from './progression.js';
import { BASE, monster } from './data.js';
import { inside } from './physics.js';
import { talentNotice, changePlan, changeGene } from './talents.js';
import { heldLabel, geneLabel } from './talent-data.js';

// 本次試玩活動使用既有的地下診所。只有選擇參加後才會增加敵人。
export function trialOpen(f) {
  return f.n%2===1 && !!f.rooms[0];
}
export function canJoin(s) {
  const f=s.floor;
  return inProfession(s.hero) && !s.dead && !s.travel && trialOpen(f) && f.gifts.trial==='idle' && inside(s.hero) &&
    f.room===-1 && collapseRemaining(f)>45;
}
export function joinTrial(s) {
  if(!canJoin(s)) return '';
  const f=s.floor,r=f.rooms[0];
  for(const dx of [-125,125]) {
    r.enemies.push({...monster(r.center+dx,dx>0),trial:true,kind:dx>0?'brute':'runner'});
  }
  f.gifts.trial='active';
  return talentNotice(s.hero,'進化試煉開始 · 前往約 69 m 的地下診所，擊倒兩名試煉守衛');
}
export function trialKill(s,m,emit) {
  const f=s.floor;
  if(!m.trial || f.room!==0 || f.gifts.trial!=='active') return;
  if(f.rooms[0].enemies.some(o=>o.trial && o.hp>0)) return;
  f.gifts.trial='done';
  s.hero.talent.passes++;
  emit('bank',talentNotice(s.hero,'試煉通關 · 可在天賦頁免費進化一次'));
}
export function hazardPlan(s) {
  const room=s.floor.rooms[s.floor.room];
  if(!room?.secret) return null;
  return changePlan(s.hero,s.hero.traits.at(-1),true);
}
export function visitTalentRoom(s,emit) {
  const f=s.floor,p=s.hero,t=p.talent;
  if(f.room===0 && !f.gifts.clinic) {
    f.gifts.clinic=true;
    if(!t.choice && changePlan(p,p.traits[0],false)) {
      t.choice=true;
      emit('bank',talentNotice(p,'診所發現變異機會 · 到天賦頁選擇或拒絕'));
    }
  }
  const risk=hazardPlan(s);
  if(risk && f.rooms[f.room].sites.some(o=>o.type==='cache' && !o.done)) emit('note',talentNotice(p,'污染警告 · 開箱將強制變異 '+heldLabel(p,risk.id)+' → '+geneLabel(risk.out,risk.grade)));
}
export function talentChest(s,vault,emit) {
  const p=s.hero,g=s.floor.gifts;
  if(vault) {
    p.talent.cards++;
    emit('bank',talentNotice(p,'守衛寶庫 · 天賦進化卡 +1'));
    return;
  }
  if(!g.cache) {
    g.cache=true;p.talent.crystals++;
    emit('bank',talentNotice(p,'本層首次開箱 · 天賦結晶 +1'));
  }
  const risk=hazardPlan(s);
  if(risk) emit('bank','污染強制變異 · '+changeGene(p,risk.id,true));
}
