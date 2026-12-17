import { drawBirth, drawTalents } from './talents.js';
import { heldLabel } from './talent-data.js';
import { BRANCHES, drawJob, equipArt, missionReady, follow, ART } from './careers.js';
import { inside } from './physics.js';
import { craft } from './workshop.js';
import { buildAllowed } from './building.js';

export function newArrival(s,command,random=Math.random) {
  const p=s.hero,a=p.career;
  if(s.dead || s.travel) return false;
  if(command==='birth') return drawBirth(p,random);
  if(command==='job') return drawJob(p,random);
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
  if(task==='equip' && equipArt(p,Number(id),key)) return '已裝備 '+ART[key].name+'，替換不重置冷卻';
  if(!inside(p)) return '';
  if(task==='route' && follow(p,Number(id))) return '目前路線為'+BRANCHES[a.branch].name;
  if(cmd==='reward' && missionReady(s)) {
    m.claimed=true;
    p.points++;
    if(!a.earned.includes(a.branch)) {
      a.earned.push(a.branch);
      const ids=drawTalents(p,1,'分支首獎',random);
      return '進化點 +1　'+(ids.length?'抽中 '+ids.map(i=>heldLabel(p,i)).join('、'):'已集齊可抽天賦');
    }
    return '獲得 1 點進化點';
  }
  if(cmd==='upper' && buildAllowed(s) && craft(s,'tier')) {
    s.home.decks.push(1);
    return '已向上加蓋，在門旁跳上新樓層';
  }
  return '';
}
