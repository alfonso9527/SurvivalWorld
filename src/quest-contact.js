import { BASE } from './data.js';
import { courseFor, canStudy } from './course-progress.js';
import { errandStories } from './errand-data.js';
import { atHaven } from './haven-data.js';
import { inCabin } from './survival.js';
import { fieldUrgent } from './field-coach.js';
import { immobile, groundedByIllness, lethalCondition } from './health.js';
import { questHas, activeQuest } from './quest-record.js';
import { fieldErrand } from './errand.js';

// 委託人留在交件樓層。首趟小叮用對講機回覆，不接管開門、攻擊和出發。
export function contactFor(s,q) {
  const {hero:p,floor:f}=s;
  if(s.travel || s.dead || s.duel || p.duel || p.guild || f.room!==-1 || f.arena || atHaven(f) ||
     f.gifts.trial==='active' || fieldUrgent(s) || immobile(p) || groundedByIllness(p) || lethalCondition(p)) return null;
  const n=p.commission??(p.quests?.[f.n]?.done?f.n:
    Number(Object.keys(p.quests??{}).find(k=>p.quests[k].done && p.quests[k].returnedAt===f.n)));
  const r=p.quests?.[n],story=errandStories[n];
  if(!r || !story || q?.n===n && ['offer','finish'].includes(q.phase)) return null;
  const radio=n===1;
  if(!radio && (!canStudy(s) || !f.started || f.tutorial || !r.done && q?.n!==n)) return null;
  if(radio && (f.n!==1 || !inCabin(s))) return null;
  const close=radio || (p.grounded && p.y===BASE && !p.carry && Math.abs(p.x-story.x)<=27);
  return {n,unit:courseFor(n),phase:r.done?'after':'chat',destination:story.name,x:story.x,
    interactive:true,radio,close,action:close?['E','door','與'+story.name+'交談']:null};
}

// 家書在拾取前可面對面改變決定。委託本身、已封裝的物資和其他進度都保留。
export function chooseLetter(s,accept,write) {
  const q=fieldErrand(s),contact=contactFor(s,q);
  if(s.hero.commission!==3 || q?.n!==3 || !(contact?.close || q.phase==='finish' && q.close) ||
     typeof accept!=='boolean' || questHas(s.hero,'legacy') || questHas(s.hero,'note') || questHas(s.hero,'letter')===accept) return false;
  const hero=structuredClone(s.hero),r=activeQuest(hero);
  if(accept) r.marks.push('letter');
  else r.marks=r.marks.filter(k=>k!=='letter');
  if(!write({...s,hero})) return false;
  s.hero.quests=hero.quests;
  return true;
}
