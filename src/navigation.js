import { BASE, GATE } from './data.js';
import { edges, inside, bound } from './physics.js';
import { area } from './regions.js';
import { practiceTarget } from './practice.js';
import { fieldSites } from './disaster.js';
import { passageClosed, hiddenEntrance, frontier } from './expedition.js';
import { collapsing } from './world.js';
import { lessonFor, lessonAvailable } from './field-guide.js';
import { fieldCoach, fieldUrgent } from './field-coach.js';
import { missionGuide } from './mission-guide.js';
import { BRANCHES } from './careers.js';
import { needed } from './workshop.js';

// 個人追蹤偏好只跟隨這次遊玩的角色，讀檔不修改任務和教學進度。
const preferences=new WeakMap();
export function tracking(p) {
  if(!preferences.has(p)) preferences.set(p,{branch:true,pin:null});
  return preferences.get(p);
}
export function toggleTrack(s,id) {
  const prefs=tracking(s.hero);
  if(id==='branch') prefs.branch=!prefs.branch;
  else if(lessonFor(id)) prefs.pin=prefs.pin===id?null:id;
}
export function experienceMeter(p) {
  const max=needed(p),value=bound(p.xp,0,max);
  return {value,max,percent:Math.floor(value*1000/max)/10};
}
export function nextAction(s) {
  const {hero:p,floor:f}=s,task=missionGuide(s),coach=fieldCoach(s);
  const link=(title,text,page)=>({title,text,page});
  if(fieldUrgent(s)) return link('先確保安全',f.room>=0?'先確認出口是否開放':'確認電梯位置和危害，優先撤回艙內','map');
  if(task?.phase==='claim') return link('本層任務完成',task.hint,'routes');
  if(coach?.id==='scan') return link('偵測世界','開門前先看樓層路線、危害和撤離時間。','map');
  if(coach?.id==='research') return link('升級偵測器','研究資料已入庫，前往家園與導航查看研發條件。','shelter');
  if(coach) return link(coach.id==='bank'?'帶回樣本':'前往補給站',coach.text,'map');
  if(f.room>=0) return link('探索支線','回到中央出口，可返回主街','map');
  if(!f.started && inside(p) && Object.values(s.home.farm??{}).some(batch=>batch[0])) return link('農牧場可收成','收成後可重新播種或投餵','farm');
  if(task && tracking(p).branch) return link(task.label,task.hint,'routes');
  return link('繼續探索','查看本層路線與撤離條件','map');
}
export function trackedLesson(s) {
  const id=tracking(s.hero).pin;
  return id && lessonAvailable(s,id)?lessonFor(id):null;
}
export function guidePoint(s,g) {
  const f=s.floor,p=s.hero;
  if(f.room>=0) return area(f).sites.find(o=>o.type==='exit' && !passageClosed(f,o))?.x;
  if(g?.target) return g.target.x;
  if(g?.step===4) return practiceTarget(f)?.x;
  if(g || collapsing(f) || p.salvage || p.carry || f.disaster?.dose>=65) return GATE;
  const task=missionGuide(s);
  if(task?.phase==='return') return GATE;
  const signal=fieldSites(f)[0];
  if(signal) return signal.x;
  if(!tracking(p).branch || task?.phase!=='active') return;
  let nearest;
  const branch=p.career.branch;
  for(const o of [f.enemies,f.sites,f.blocks][branch]??[]) {
    if(branch===1 && (o.type!=='enter'||hiddenEntrance(f,o)||passageClosed(f,o)||f.rooms[o.to]?.visited)) continue;
    if(branch!==1 && (!o.hp || o.secret)) continue;
    if(nearest==null || Math.abs(o.x-p.x)<Math.abs(nearest-p.x)) nearest=o.x;
  }
  return nearest;
}
export const openingTitles=['緊急撤回','開啟電梯','尋找家具','搬回電梯','練習攻擊','關閉電梯','出發換樓'];
export function branchProgress(s) {
  const i=s.hero.career.branch,b=BRANCHES[i];
  return b?b.goal+'　'+Math.min(b.quota,s.floor.mission.counts[i])+'/'+b.quota:'';
}

// 上半部僅投影目前區域的可見地形，底線另行表示全區位置與崩塌邊界。
export function radarModel(s,guide,wide=false) {
  const {hero:p,floor:f}=s,a=area(f),[left,right]=edges(s),span=right-left;
  const range=Math.min(span,wide?3600:1900),start=bound(p.x-range*.42,left,right-range);
  const local=x=>6+Math.round((x-start)*228/range);
  const global=x=>6+Math.round(bound((x-left)/span,0,1)*228);
  const altitude=y=>bound(45-Math.round((BASE-y)*.17),10,45);
  const focus=guidePoint(s,guide);
  const marks=[];
  function mark(type,x,y=BASE) {
    if(x>=start && x<=start+range) marks.push({type,x:local(x),y:altitude(y)});
  }
  if(a===f) mark('lift',GATE-60);
  for(const o of a.sites) {
    if(o.done || passageClosed(f,o) || hiddenEntrance(f,o)) continue;
    if(o.type==='exit' || o.type==='enter') mark('gate',o.x);
    if(o.type==='vault') mark('event',o.x);
  }
  for(const o of fieldSites(f)) mark('event',o.x);
  for(const m of a.enemies) if(m.hp>0) mark(m.kind==='king'||m.duel?'boss':'enemy',m.x,m.y);
  mark('player',p.x,p.y);
  return {marks,position:global(p.x),limit:a===f?global(frontier(f)):234,
    target:focus==null?null:local(focus),from:global(start),to:global(start+range),
    ledges:a.ledges.filter(o=>o.x+o.w/2>=start && o.x-o.w/2<=start+range)
      .map(o=>({x:local(o.x-o.w/2),y:altitude(BASE-o.h),w:Math.round(o.w*228/range)}))};
}
