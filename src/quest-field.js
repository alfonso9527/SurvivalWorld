import { monster } from './data.js';
import { tossGear } from './ground-gear.js';
import { atHaven } from './haven-data.js';
import { CABIN_RIGHT } from './physics.js';
import { activeQuest, questHas, questMark, questSkill } from './quest-record.js';

// 優先標記當地獵物。先清場、讀檔或緊急撤離都不會讓任務失去目標。
export function prepareQuestFloor(s,x=490) {
  const {hero:p,floor:f}=s,n=p.commission;
  if(!activeQuest(p) || questHas(p,'legacy') || s.dead || s.duel || f.tutorial || f.arena || atHaven(f) || ![2,9,10].includes(n)) return;
  if(n===10 && questHas(p,'found') && !questHas(p,'safe') && !f.started) {
    const r=activeQuest(p);
    r.marks=r.marks.filter(k=>k!=='found');
    delete r.escort;
  }
  if(!questHas(p,'kill')) {
    if(f.enemies.some(m=>m.trail===n && m.hp>0)) return;
    let target=f.enemies.find(m=>m.hp>0 && !m.practice && !m.trial && !m.duel && m.x>=330 && m.x<660);
    if(!target) {target=monster(493);f.enemies.push(target);}
    target.trail=n;
  } else if(n===9 && !p.owned.blade && !f.loot.some(o=>o.type==='blade')) {
    f.loot.push(tossGear(s,Math.max(345,Math.min(655,x)),'blade'));
  }
}
// 隊員只在街面跟進。玩家先抵達、在支線內、或門已關閉都不能隔空交人。
export function escortTick(s,dt) {
  const p=s.hero,f=s.floor,r=activeQuest(p);
  if(p.commission!==10 || !r || !questHas(p,'found') || questHas(p,'safe') ||
     !f.started || f.room!==-1 || atHaven(f) || s.dead || s.travel) return;
  const stop=p.x<=CABIN_RIGHT?Math.max(40,Math.min(160,p.x+28)):Math.max(245,Math.min(650,p.x+35));
  const dest=f.open?stop:Math.max(245,stop);
  r.escort+=Math.max(-155*dt,Math.min(155*dt,dest-r.escort));
  if(p.x<=CABIN_RIGHT && r.escort<=CABIN_RIGHT) {
    questMark(p,'safe');delete r.escort;
  }
}

// 契約選單只在成功施法或確實多出場上夥伴後才登記，單純打開、調序或收回不算。
export function questContract(s,p,success) {
  if(s.floor.room===-1 && !s.duel && p.x>CABIN_RIGHT &&
     (success || p.pack.units.some(u=>u.out && !s.hero.pack.units[u.id].out))) questSkill(p);
}
