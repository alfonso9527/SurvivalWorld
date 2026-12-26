import { practiceFloor } from './practice.js';
import { levelNotice } from './attributes.js';
import { exploring } from './progression.js';
import { drawBirth, drawTalents } from './talents.js';
import { heldLabel } from './talent-data.js';
import { BRANCHES, chooseJob, defaultJobArts, equipArt, removeArt, mission, missionReady, follow, ART } from './careers.js';
import { newHero } from './data.js';
import { inside } from './physics.js';
import { craft, award, xpGain } from './workshop.js';
import { buildAllowed, carryDestination } from './building.js';

// 分支每層暫以經驗代替已停發的點數，介面和結算共用天賦加成。
const missionXP=1;
export const missionReward=p=>'經驗 +'+xpGain(p,missionXP);

// 僅建立待寫入的狀態，存檔成功前不更動原角色、家具或本層紀錄。
export function prepareRecreation(s,random=Math.random) {
  const {hero:p,home:h,floor:f}=s;
  if(s.dead || s.travel || !exploring(p) || !Number.isSafeInteger(p.id+1)) return null;
  const dest=carryDestination(s.elevator,p.carry);
  const home=dest==='packed'?{...h,packed:[...h.packed,p.carry]}:h;
  const elevator=dest==='items'?{...s.elevator,items:[...s.elevator.items,p.carry]}:s.elevator;
  const floor={...practiceFloor(f),room:-1};
  // 分支進度跟隨角色。已領獎的樓層維持鎖定，寶箱與試煉也不重生。
  if(!f.mission.claimed) {
    floor.mission=mission();
    floor.rooms=floor.rooms.map(r=>r.surveyed?{...r,surveyed:false}:r);
  }
  return {...s,home,elevator,floor,hero:newHero(p.id+1,random,true)};
}

export function newArrival(s,command,random=Math.random) {
  const p=s.hero,a=p.career;
  if(s.dead || s.travel) return false;
  if(command==='birth') {
    const ok=drawBirth(p,random);
    if(ok && random()<.001) p.graveSeal={bosses:0,birth:true};
    return ok;
  }
  if(command==='start' && a.stage==='ready') {
    a.stage='haul';
    return true;
  }
  if(a.stage==='job') {
    if(typeof command!=='string' || !/^job-(0|[1-9]\d*)$/.test(command)) return false;
    return chooseJob(p,Number(command.slice(4)));
  }
  if(command.startsWith('route-') && a.stage==='route') return follow(p,Number(command.slice(6)));
  if(command==='start' && a.stage==='route' && a.branch!==null) {
    a.stage='play';
    return true;
  }
  return false;
}
export function routeAction(s,cmd,random=Math.random) {
  const p=s.hero,a=p.career,m=s.floor.mission;
  if(s.dead || s.travel || a.stage!=='play') return '';
  const [task,id,key]=cmd.split('-');
  if(cmd==='jobDefaults' && defaultJobArts(p)) return '已套用本職預設，原技能與冷卻保留';
  if(task==='clearArt' && removeArt(p,Number(id))) return '已卸下技能，冷卻繼續計時';
  if(task==='equip' && equipArt(p,Number(id),key)) return '已裝備 '+ART[key].name+'，替換不重置冷卻';
  if(!inside(p)) return '';
  if(task==='route' && follow(p,Number(id))) return '目前路線為'+BRANCHES[a.branch].name;
  if(cmd==='reward' && missionReady(s)) {
    m.claimed=true;
    const message=missionReward(p)+(award(p,missionXP)?'　'+levelNotice(p):'');
    if(!a.earned.includes(a.branch)) {
      a.earned.push(a.branch);
      const ids=drawTalents(p,1,'分支首獎',random);
      return message+'　'+(ids.length?'抽中 '+ids.map(i=>heldLabel(p,i)).join('、'):'已集齊可抽天賦');
    }
    return message;
  }
  if(cmd==='upper' && buildAllowed(s) && craft(s,'tier')) {
    s.elevator.decks.push(1);
    return '已向上加蓋，在門旁跳上新樓層';
  }
  return '';
}
