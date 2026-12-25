import { errandExtra, errandStories } from './errand-data.js';

// 角色只保存接單及已驗證的事件，位置、需求及報酬都由任務資料推算。
const requiredMarks=[null,[],['skill','kill'],['food','water','parcel'],['parts'],['herbs','mix'],
  ['crop','soup'],['violet','amber','read'],['signal','map'],['kill','wear'],['kill','found','safe']];
export function validQuestRecord(p) {
  const book=p.quests;
  if(p.seekChapter!==undefined && (!Number.isInteger(p.seekChapter) || p.seekChapter<2 ||
      p.seekChapter>10 || p.commission!==undefined || book?.[p.seekChapter])) return false;
  if(book===undefined) return true;
  if(!book || typeof book!=='object' || Array.isArray(book)) return false;
  if(p.commission!==undefined && !book[p.commission]) return false;
  return Object.entries(book).every(([key,r])=>{
    const n=Number(key),story=errandStories[n];
    if(!story || String(n)!==key || typeof r?.done!=='boolean' || !Array.isArray(r.marks) ||
        new Set(r.marks).size!==r.marks.length || r.done===(p.commission===n)) return false;
    if(r.returnedAt!==undefined && (!r.done || !Number.isSafeInteger(r.returnedAt) || r.returnedAt<1)) return false;
    if(r.done && !r.marks.includes('legacy') && !requiredMarks[n].every(k=>r.marks.includes(k))) return false;
    const allowed=[...story.flags,...errandExtra(n),'legacy'];
    const escort=n===10 && r.marks.includes('found') && !r.marks.includes('safe');
    if(escort?(!Number.isFinite(r.escort) || r.escort<0 || r.escort>660):r.escort!==undefined) return false;
    if(n===7 && (r.marks.includes('violetFirst') || r.marks.includes('amberFirst')) &&
       (!r.marks.includes('violet') || !r.marks.includes('amber') ||
        r.marks.includes('violetFirst') && r.marks.includes('amberFirst'))) return false;
    if(n===8 && r.marks.includes('pin') && !r.marks.includes('signal')) return false;
    if(r.marks.includes('safe') && !r.marks.includes('found')) return false;
    if(r.marks.includes('found') && !r.marks.includes('kill')) return false;
    if(r.marks.includes('legacy') && (n===1 || r.marks.some(k=>k!=='legacy' && k!=='registered'))) return false;
    return r.marks.every(id=>allowed.includes(id)) &&
      (!r.marks.includes('note') || r.marks.includes('letter')) &&
      (!r.marks.includes('registered') || r.done);
  });
}
export const activeQuest=p=>p.quests?.[p.commission];
export const questHas=(p,mark)=>!!activeQuest(p)?.marks.includes(mark);
export function questMark(p,mark) {
  const r=activeQuest(p);
  if(!r || r.done || r.marks.includes(mark)) return false;
  r.marks.push(mark);
  return true;
}
export function questSkill(p) {
  if(p.commission===2) questMark(p,'skill');
}
export function questDefeat(s,m) {
  const p=s.hero;
  if(!s.duel && !s.floor.arena && !s.floor.tutorial && s.floor.room===-1 &&
     m.trail===p.commission && [2,9,10].includes(p.commission)) return questMark(p,'kill');
  return false;
}

// 委託包不進入可交易庫存。配方、功能頁和任務捷徑共用同一份領用條件。
export function commissionPack(s,id) {
  const {hero:p,home:h,elevator:c}=s,n=p.commission;
  if(!n || !activeQuest(p) || activeQuest(p).done || questHas(p,id) || questHas(p,'legacy') ||
     s.dead || s.travel || s.duel || p.duel || s.floor.arena) return false;
  if(n===5) return id==='mix' && questHas(p,'herbs');
  if(n===8) return id==='radar' && questHas(p,'signal') && !c.radar && !questHas(p,'map');
  if(n===4 && !questHas(p,'parts') || n===6 && !questHas(p,'crop')) return false;
  if(n!==4 && n!==6) return false;
  if(id==='bench') return (n===4 || !c.tier) && !h.packed.some(o=>o.type==='bench');
  if(id==='expand') return !c.tier;
  return n===6 && !questHas(p,'soup') && ['stove','fire','soup'].includes(id);
}
