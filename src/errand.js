import { combatLesson } from './lesson-combat.js';
import { deliverClinicKit } from './clinic-kit.js';
import { nearbyGear } from './ground-gear.js';
import { pathWall } from './quest-route.js';
import { relayX } from './quest-puzzles.js';
import { BASE, GATE } from './data.js';
import { courseFor, pendingLesson, canStudy } from './course-progress.js';
import { fieldUrgent } from './field-coach.js';
import { openingGuide } from './guide.js';
import { immobile, groundedByIllness, lethalCondition } from './health.js';
import { inCabin } from './survival.js';
import { guildDesk, guildEntrance } from './guild-data.js';
import { walkDistance } from './street-distance.js';
import { atHaven } from './haven-data.js';
import { coinBalance } from './coins.js';
import { errandStories, errandSites, errandOrder, errandPay } from './errand-data.js';
import { activeQuest, questHas, questMark } from './quest-record.js';
import { prepareQuestFloor } from './quest-field.js';
import { questWork, applyQuestWork } from './quest-work.js';

// 舊存檔只記得已接取的章節。完成整章的舊委託可直接交回，其餘保留閱讀及練習紀錄。
export function restoreErrand(s) {
  const p=s.hero,n=p.commission;
  if(p.commission && !activeQuest(p)) {
    const marks=n>1 && !pendingLesson(p,courseFor(n))?['legacy']:[];
    (p.quests??={})[n]={marks,done:false};
  }
  prepareQuestFloor(s);
}
// 可從日誌指定以前漏掉的委託。只改變本次要找的人，仍須走到街上交談。
export function canTrackChapter(s,n) {
  return canStudy(s) && !s.hero.commission && !atHaven(s.floor) && !s.floor.tutorial &&
    n>=2 && n<=s.floor.n && !!courseFor(n) && !s.hero.quests?.[n] && !!pendingLesson(s.hero,courseFor(n));
}
export function trackChapter(s,n,write) {
  if(!canTrackChapter(s,n)) return false;
  const hero={...s.hero,seekChapter:n};
  if(!write({...s,hero})) return false;
  s.hero.seekChapter=n;
  return true;
}
export function offeredChapter(s) {
  const p=s.hero,n=p.seekChapter??s.floor.n;
  return p.commission??(canTrackChapter(s,n)?n:0);
}
function objective(s,n,phase,x,destination,label,opts={}) {
  const p=s.hero,story=errandStories[n];
  const low=p.y<BASE-12,near=Math.abs(p.x-x)<=27,stand=!low && p.grounded;
  const close=!!opts.interactive && near && stand && !p.carry;
  const control=near && low?'down':close?'door':x>p.x?'right':'left';
  const steps=story.flags,i=steps.indexOf(opts.id);
  const done=Math.max(i,steps.filter(k=>questHas(p,k)).length,
    phase==='take' && opts.id==='found'?1:0,phase==='loot'?1:0);
  const text=near && low?'按住 S 或 ▼ 回到底層':near && p.carry && opts.interactive?'先按 F 放下家具':
    close?'按 E 或點標記 · '+label:opts.hint??((near?'':x>p.x?'往右 → ':'← 往左 ')+destination+(near?'':' '+walkDistance(p.x,x))+' · '+label);
  return {n,unit:courseFor(n),phase,x,destination,close,control,text,label,...opts,
    count:phase==='finish'?'可交付':phase==='offer'?'可接取':(done+' / '+steps.length),
    action:close?['E','door',label]:null};
}
export function fieldErrand(s,opening=openingGuide(s)) {
  const {hero:p,floor:f}=s;
  if(s.dead || s.travel || s.duel || p.duel || f.arena || fieldUrgent(s) ||
     immobile(p) || lethalCondition(p) || groundedByIllness(p)) return null;
  const pass=p.quests?.[10];
  if(atHaven(f) && canStudy(s) && pass?.done && !pass.marks.includes('registered') &&
     !p.commission && !p.guild?.to && (!p.guild || p.guild.level===1)) {
    const x=p.guild?guildDesk:f.open?guildEntrance.x:GATE;
    const message=p.guild?'向星野登記到站':f.open?'進入公會塔一樓':'開門前往公會塔';
    return objective(s,10,'letter',x,p.guild?'星野':'公會介紹信',message,{count:'送信',title:'星野在等你'});
  }
  if(p.guild) return null;
  const talk=(n,phase)=>objective(s,n,phase,errandStories[n].x,errandStories[n].name,
    phase==='offer'?'接任務':'交任務',{interactive:true});
  if(opening) {
    if((f.n!==1 && p.commission!==1) || !inCabin(s) || p.carry || p.quests?.[1]?.done) return null;
    if(opening.step===1 && !f.started && !f.open && !p.commission) return talk(1,'offer');
    if(opening.step===6 && p.career.stage==='loaded' && p.commission===1) return talk(1,'finish');
    return null;
  }
  if(!canStudy(s) || f.tutorial || f.gifts.trial==='active') return null;
  if(p.commission===1) return inCabin(s) && !p.carry?talk(1,'finish'):null;
  if(atHaven(f)) return null;
  const n=offeredChapter(s);
  if(!n) return null;
  const r=activeQuest(p),has=id=>questHas(p,id),home=inCabin(s);
  const goal=(...args)=>objective(s,n,...args);
  const gate=()=>goal('gate',GATE,'電梯門','按 E 開門，出門找'+errandStories[n].name);
  const back=label=>!f.open && !home?goal('gate',GATE,'電梯門','按 E 開門回艙'):
    goal('back',145,'回到電梯',label);
  const get=id=>{
    const [x,name,label]=errandSites[id];
    return goal('take',f.room<0?x:x+f.rooms[f.room].center,name,label,{id,interactive:true});
  };
  // 只有人在診所內，才可發現左側的合照與右側的接收器。
  if(f.room>=0) {
    const center=f.rooms[f.room].center;
    if(n===8 && r && f.room===0 && !has('legacy')) {
      if(!has('photo') && Math.abs(p.x-center-errandSites.photo[0])<51) return get('photo');
      if(!has('signal')) return get('signal');
    }
    return goal('exit',center,'支線出口','按 E 回主街');
  }
  if(!f.started) return gate();
  if(!home) {
    const obstruction=pathWall(s,errandStories[n].x);
    if(obstruction && !(n===8 && r && !has('legacy') && !has('signal') && p.x<=f.rooms[0].center+42))
      return goal('wall',obstruction.x,'回程路障','靠近按住 J 拆除，再回到街口');
  }
  if(!r || p.commission!==n) return home && !f.open?gate():talk(n,'offer');
  if(!has('legacy')) {
    if([2,9,10].includes(n) && !has('kill')) {
      if(home && !f.open) return gate();
      const target=f.enemies.find(m=>m.trail===n);
      const tip=n===2?combatLesson(p,true):{text:'用 J 或技能擊倒牠',focus:'attack'};
      return goal('hunt',target?.x??493,'紅記獵物',tip.text,{focus:home?null:tip.focus});
    }
    if(n===2 && !has('skill')) {
      if(home && !f.open) return gate();
      const tip=combatLesson(p,true);
      return goal('skill',360,'主街',tip.text,{focus:home?null:tip.focus});
    }
    if(n===9 && !p.owned.blade) {
      if(home && !f.open) return gate();
      const x=f.loot.find(o=>o.type==='blade')?.x??490;
      if(nearbyGear(s)?.type==='blade') return goal('loot',x,'鋼鋒短劍','撿取鋼鋒短劍',
        {control:'pickup',hint:'按 Z 或點「撿取」拿起短劍'});
      const wall=pathWall(s,x);
      return wall?goal('wall',wall.x,'前方路障','按住 J 拆除，再去撿劍'):goal('loot',x,'鋼鋒短劍','走近按 Z 或點「撿取」');
    }
    const item=errandOrder[n]?.find(k=>!has(k));
    if(item) {
      if(home && !f.open) return gate();
      if(item==='signal') {
        const x=f.sites.find(o=>o.type==='enter' && o.to===0)?.x??900;
        const wall=pathWall(s,x);
        return wall?goal('wall',wall.x,'診所前的路障','靠近按住 J 拆除'):goal('enter',x,'地下診所','站在入口按 E 下樓');
      }
      return get(item);
    }
    if(n===3 && has('letter') && !has('note') && !home && p.x>330) {
      const note=get('note');
      note.text='支線 · '+note.text+'（可直接回頭）';
      if(!has('parcel')) note.parallel=questWork(s);
      return note;
    }
    if(n===10 && !has('safe')) return back(home?'留門等隊員走進電梯':'保持開門，帶隊員回艙');
    if(n===8 && has('pin') && !has('map')) {
      if(home && !f.open) return gate();
      return goal('take',relayX(f),'街角天線','校準接收器',{id:'map',interactive:true});
    }
    const work=questWork(s);
    if(work) {
      if(work.cabin && !home) return back(work.label);
      return goal('work',p.x,'任務行動',work.label,{...work,hint:work.label});
    }
  }
  return home && !f.open?gate():talk(n,'finish');
}

// 支線標記不應擋住背包的主線打包。
export const workTarget=q=>q?.parallel?{...q.parallel,n:q.n,phase:'work'}:q;
// 在確認時重算座標、危險、房間及配方。不保存 UI 快照或可重播的獎勵。
export function commitErrand(s,n,phase,write,id='',page='',value='') {
  const current=fieldErrand(s);
  const q=phase==='work'?workTarget(current):current;
  if(!q || q.n!==n || phase!==q.phase || (phase!=='work' && !q.close)) return false;
  const next=structuredClone(s),p=next.hero;
  if(phase==='offer') {
    if(p.commission || p.quests?.[n] || id && !(n===3 && id==='letter')) return false;
    delete p.seekChapter;
    p.commission=n;
    (p.quests??={})[n]={marks:id?[id]:[],done:false};
    prepareQuestFloor(next);
  } else {
    const r=activeQuest(p);
    if(!r || r.done) return false;
    if(phase==='take') {
      if(q.id!==id || !questMark(p,id)) return false;
      if(id==='amber' && p.talent.crystals<Number.MAX_SAFE_INTEGER) p.talent.crystals++;
      if(id==='found') r.escort=q.x;
    } else if(phase==='work') {
      if(!page || page!==q.page || id!==q.id || !applyQuestWork(next,id,value)) return false;
    } else if(phase==='finish') {
      // 舊課程的逐項紀錄留在原處。完成委託不等同做完所有舊練習。
      next.home.elevatorCoins=Math.min(Number.MAX_SAFE_INTEGER,coinBalance(next.home)+errandPay(n,r));
      r.done=true;
      if(n!==s.floor.n) r.returnedAt=s.floor.n;
      delete p.commission;
    } else return false;
  }
  if(n===5) deliverClinicKit(next);
  if(!write(next)) return false;
  Object.assign(s.hero,p);
  if(!p.commission) delete s.hero.commission;
  if(!p.seekChapter) delete s.hero.seekChapter;
  Object.assign(s.floor,next.floor);Object.assign(s.elevator,next.elevator);s.home=next.home;
  return true;
}
