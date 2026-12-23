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
    if(r.done && !r.marks.includes('legacy') && !requiredMarks[n].every(k=>r.marks.includes(k))) return false;
    const allowed=[...story.flags,...errandExtra(n),'legacy'];
    const escort=n===10 && r.marks.includes('found') && !r.marks.includes('safe');
    if(escort?(!Number.isFinite(r.escort) || r.escort<0 || r.escort>660):r.escort!==undefined) return false;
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
