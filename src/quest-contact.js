import { clinicLocation } from './clinic-kit.js';
import { BASE } from './data.js';
import { courseFor, canStudy } from './course-progress.js';
import { errandStories, errandPay } from './errand-data.js';
import { atHaven } from './haven-data.js';
import { inCabin } from './survival.js';
import { fieldUrgent } from './field-coach.js';
import { immobile, groundedByIllness, lethalCondition } from './health.js';
import { questHas, activeQuest } from './quest-record.js';
import { fieldErrand, commitErrand } from './errand.js';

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

// 接取、交件以當前主線標記為準。只有閒談和追問需要額外的對話氣泡。
export function questReply(s,plan,cmd,write) {
  const m=/^quest-(offer|letter|finish|join|leave|book|clue|help)-(\d+)$/.exec(cmd);
  if(!m) return null;
  const op=m[1],n=Number(m[2]),phase=plan.phase;
  if(!plan.unit || plan.unit.n!==n) return null;
  const failure={error:'未能儲存，請確認位置與儲存狀態後重試。'};
  if(op==='offer' || op==='letter' || op==='finish') {
    if(phase!==(op==='letter'?'offer':op)) return null;
    const gift=n===5 && !s.home.clinicKit;
    if(!commitErrand(s,n,phase,write,op==='letter'?'letter':'')) return failure;
    if(gift && phase==='offer') return {bank:true,note:'白露贈禮 · '+clinicLocation(s)};
    return {bank:true,note:phase==='offer'?'已接取 · '+errandStories[n].title:'任務完成 · 電梯幣 +'+errandPay(n,s.hero.quests[n])};
  }
  if((op==='join' || op==='leave') && n===3 && ['chat','clue','finish'].includes(phase)) {
    if(!chooseLetter(s,op==='join',write)) return failure;
    return {note:op==='join'?'沿街往右，找舊信箱取回家書':'已取消尋信，主線進度保留'};
  }
  if(!['chat','clue','after'].includes(phase)) return null;
  const q=fieldErrand(s),host=contactFor(s,q);
  if(!host?.close || host.n!==n || host.phase!==(phase==='clue'?'chat':phase)) return null;
  if(op==='clue' && phase==='chat') return {clue:true};
  if(op==='help' && phase==='clue' && q?.page) return {page:q.page};
  if(op==='book' && n!==1) return {book:n};
  return null;
}
