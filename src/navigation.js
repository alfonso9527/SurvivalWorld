import { inWorldRoom } from './world-rooms.js';
import { roomObjective } from './world-actions.js';
import { portGate, portRight, portGates, portPeople, portPads, portPosition } from './plaza-data.js';
import { guildHall, guildDesk, guildLanding } from './guild-data.js';
import { atHaven, havenShops } from './haven-data.js';
import { BASE, GATE } from './data.js';
import { edges, bound } from './physics.js';
import { fieldSites } from './disaster.js';
import { area } from './regions.js';
import { inProfession } from './progression.js';
import { journeyPlan, journeyPaths } from './journey.js';
import { passageClosed, hiddenEntrance, frontier } from './expedition.js';
import { practiceTarget } from './practice.js';
import { lessonFor, lessonAvailable } from './field-guide.js';
import { fieldUrgent } from './field-coach.js';
import { missionGuide } from './mission-guide.js';
import { BRANCHES } from './careers.js';
import { needed } from './workshop.js';

// 個人追蹤偏好只跟隨這次遊玩的角色，讀檔不修改任務和教學進度。
const preferences=new WeakMap();
export function tracking(p) {
  if(!preferences.has(p)) preferences.set(p,{branch:true,pin:null,path:'auto'});
  return preferences.get(p);
}
export function toggleTrack(s,id) {
  const prefs=tracking(s.hero);
  if(id.startsWith('path-') && Object.hasOwn(journeyPaths,id.slice(5))) {
    prefs.path=id.slice(5);
    if(prefs.path==='mission') prefs.branch=true;
  } else if(id==='branch') {
    prefs.branch=!prefs.branch;
    if(!prefs.branch && prefs.path==='mission') prefs.path='auto';
  } else if(lessonFor(id)) prefs.pin=prefs.pin===id?null:id;
}
export function experienceMeter(p) {
  const max=needed(p),value=bound(p.xp,0,max);
  return {value,max,percent:Math.floor(value*1000/max)/10};
}
export function nextAction(s,touch=false) {
  return journeyPlan(s,tracking(s.hero),touch);
}
export function journeyAdvice(s,touch=false) {
  const p=s.hero,f=s.floor;
  if(!inProfession(p) || p.fieldTraining?.muted || s.dead || s.travel || f.tutorial || f.arena ||
    f.gifts.trial==='active' || fieldUrgent(s) || missionGuide(s)?.phase==='claim') return null;
  if(inWorldRoom(f)) return null;
  return nextAction(s,touch);
}
export function trackedLesson(s) {
  const id=tracking(s.hero).pin;
  return id && lessonAvailable(s,id)?lessonFor(id):null;
}
export function guidePoint(s,g) {
  if(inWorldRoom(s.floor)) return roomObjective(s.floor)?.x??area(s.floor).center;
  if(g?.phase) return g.x;
  if(g && s.floor.room>=0) return nextAction(s).x;
  if(g?.target) return g.target.x;
  if(g?.step===4) return practiceTarget(s.floor)?.x;
  if(g) return GATE;
  return nextAction(s).x;
}
// 以插值後的角色位置跟飛，箭頭才朝目標。靠近視窗邊緣時換側避開頭頂互動鍵。
export function companionPose(s,x,y,cam,w,lift) {
  const p=s.hero;
  if(!inProfession(p) || p.fieldTraining?.muted || s.dead || s.travel || s.floor.tutorial) return null;
  const tx=s.floor.arena || s.floor.gifts.trial==='active'?undefined:guidePoint(s);
  // 化神與成神時法相站在背後，讓引導機避開面具和肩甲。
  const side=p.divine?.form>=2?p.dir:x-cam>84?-1:1;
  return {x:bound(x+side*54,cam+20,cam+w-20),y:Math.max(64-lift,y-68),
    heading:tx==null?null:Math.abs(tx-x)<26?0:Math.sign(x-tx)};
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
  if(p.guild) {
    const g=p.guild,level=g.to??g.level;
    if(level===4) {
      const scale=228/(portRight-portGate+74);
      const pin=x=>6+Math.round(Math.max(0,x-portGate+74)*scale);
      for(const o of portGates) marks.push({type:'gate',x:pin(o.x),y:45});
      for(const o of portPeople) marks.push({type:o.ai?'event':'gate',x:pin(portPosition(o,f.elapsed).x),y:altitude(BASE-o.h)});
      marks.push({type:'player',x:pin(p.x),y:altitude(p.y)});
      return {marks,position:pin(p.x),limit:234,from:6,to:234,target:null,
        ledges:portPads.map(o=>({x:pin(o.x-o.w/2),y:altitude(BASE-o.h),w:Math.round(o.w*scale)}))};
    }
    const mapX=x=>6+Math.round((x-250)*228/920);
    for(const o of guildLanding(level)) marks.push({type:'gate',x:mapX(o.x),y:45});
    marks.push({type:'event',x:mapX(guildDesk),y:45},{type:'player',x:mapX(p.x),y:altitude(p.y)});
    return {marks,position:mapX(p.x),limit:234,from:mapX(guildHall(level).left),to:mapX(guildHall(level).right),ledges:[],target:null};
  }
  if(atHaven(f)) for(const shop of havenShops) mark('event',shop.x);
  if(a===f) mark('lift',GATE-60);
  for(const o of a.sites) {
    if(o.done || passageClosed(f,o) || hiddenEntrance(f,o)) continue;
    if(o.type==='exit' || o.type==='enter') mark('gate',o.x);
    if(o.type==='vault') mark('event',o.x);
  }
  const objective=roomObjective(f);
  if(objective) mark('event',objective.x);
  for(const o of fieldSites(f)) mark('event',o.x);
  for(const m of a.enemies) if(m.hp>0) mark(m.kind==='king'||m.duel?'boss':'enemy',m.x,m.y);
  mark('player',p.x,p.y);
  return {marks,position:global(p.x),limit:a===f?global(frontier(f)):234,
    target:focus==null?null:local(focus),from:global(start),to:global(start+range),
    ledges:a.ledges.filter(o=>o.x+o.w/2>=start && o.x-o.w/2<=start+range)
      .map(o=>({x:local(o.x-o.w/2),y:altitude(BASE-o.h),w:Math.round(o.w*228/range)}))};
}
