import { metroGate } from './metro.js';
import { atPort, portTarget, portStart, portDistricts } from './plaza-data.js';
import { roomForHero } from './raid-rooms.js';
import { SUMMONER } from './summon-data.js';
import { guildDesk, guildEntrance, guildExit, guildHall, guildLanding, guildStairs, guildTitle } from './guild-data.js';
import { atHaven } from './haven-data.js';
import { inProfession } from './progression.js';
import { regroupPack } from './contract.js';
import { BASE } from './data.js';

export function guildTarget(s) {
  const {hero:p,floor:f}=s,g=p.guild;
  if(!atHaven(f) || !f.started || f.tutorial || f.room!==-1 || s.dead || s.travel ||
     !inProfession(p) || p.carry || !p.grounded || g?.to) return null;
  if(atPort(p)) {
    if(p.y===BASE && Math.abs(p.x-metroGate)<37) return {x:metroGate,metro:true,label:'外界之門 · 末日都市',button:'外界'};
    const local=portTarget(p,f.elapsed,BASE);
    if(local) return local;
  }
  if(p.y!==BASE) return null;
  if(!g) return Math.abs(p.x-guildEntrance.x)<=80?
    {x:guildEntrance.x,label:'進入電梯公會',button:'進塔',enter:true}:null;
  if(g.level===2 && (p.career.job===SUMMONER || p.legion || p.blood || p.assassin || p.swordplay || p.bow) && Math.abs(p.x-guildDesk)<=68)
    return {x:guildDesk,label:p.legion?'死靈君王轉階試煉':p.blood?'噬血者轉階試煉':p.assassin?'刺客轉階試煉':p.bow?'弓箭手轉階試煉':p.swordplay?'刀客轉階試煉':'召喚師轉階試煉',button:'試煉',promotion:true};
  if(g.level===3 && Math.abs(p.x-guildDesk)<=68)
    return {x:guildDesk,label:p.raidDrop?'返回'+roomForHero(p).place+'撿取裝備':'副本選關 · '+roomForHero(p).name,button:p.raidDrop?'拾回':'副本',raid:true};
  if(g.level===2 && Math.abs(p.x-guildDesk)<=68)
    return {x:guildDesk,label:'查看'+guildHall(g.level).name+'公告',button:'查看',notice:guildHall(g.level).notice};
  return guildLanding(g.level).find(o=>Math.abs(p.x-o.x)<=76)??null;
}
export function useGuild(s,emit) {
  const o=guildTarget(s);
  if(!o) return false;
  if(o.metro) {emit('metroGate');return true;}
  if(o.person) {emit('portTrade',o.person);return true;}
  if(o.ride!==undefined) {
    const p=s.hero;
    p.x=portStart(o.ride)+110;p.dir=1;p.vx=p.vy=p.swing=p.jumpBuffer=0;
    regroupPack(p);
    emit('gate','星軌抵達 · '+portDistricts[o.ride].name);
    return true;
  }
  if(o.raid) {emit('raid');return true;}
  if(o.promotion) {emit('promotion');return true;}
  if(o.notice) {emit('note',o.notice);return true;}
  const p=s.hero;
  p.vx=p.vy=p.swing=p.jumpBuffer=0;
  regroupPack(p);
  if(o.enter) {
    p.guild={level:1};p.x=guildExit+90;p.dir=1;
    emit('gate',guildTitle(1)+'　向右找星野或走樓梯');
  } else if(o.exit) {
    delete p.guild;p.x=guildEntrance.x;p.dir=-1;
    emit('gate','星燈商街　← 返回電梯');
  } else {
    const g=p.guild;
    g.to=o.to;
    const r=guildStairs[Math.min(g.level,g.to)-1];
    if(g.to<g.level && (p.x-r.top)*(r.foot-r.top)>0) g.approach=true;
    emit('gate','前往 '+guildTitle(o.to));
  }
  return true;
}
export function climbGuild(p,dt,emit) {
  const g=p.guild,r=guildStairs[Math.min(g.level,g.to)-1];
  // 下樓前先走到樓梯頂端，避免從平台另一側跳到階梯上。
  const target=g.to>g.level || g.approach?r.top:r.foot;
  const delta=target-p.x;
  p.dir=Math.sign(delta)||p.dir;
  p.vx=p.dir*164;
  if(Math.abs(delta)>164*dt) {p.x+=p.vx*dt;return;}
  p.x=target;p.vx=0;
  if(g.approach) {delete g.approach;return;}
  g.level=g.to;delete g.to;
  p.dir=g.level===4 || target<=guildDesk?1:-1;
  emit('gate',guildTitle(g.level)+(p.dir===1?'　大廳 →':'　← 大廳'));
}
export function validGuild(s) {
  const {hero:p,floor:f}=s,g=p.guild;
  if(g===undefined) return true;
  if(!g || !Number.isInteger(g.level) || !guildHall(g.level) || !atHaven(f) ||
    !f.started || f.tutorial || f.room!==-1 || s.dead || s.travel || p.carry || !p.career || !inProfession(p)) return false;
  const {left,right}=guildHall(g.level);
  if(g.to===undefined) return g.approach===undefined && p.x>=left && p.x<=right && p.y<=BASE && p.y>=60;
  if(!Number.isInteger(g.to) || !guildHall(g.to) || Math.abs(g.level-g.to)!==1 ||
    !p.grounded || p.y!==BASE) return false;
  const r=guildStairs[Math.min(g.level,g.to)-1];
  if(g.approach!==undefined) return g.approach===true && g.to<g.level && Math.abs(p.x-r.top)<=76 &&
    (p.x-r.top)*(r.foot-r.top)>=0;
  const progress=(p.x-r.foot)*Math.sign(r.top-r.foot);
  const length=Math.abs(r.top-r.foot);
  return g.to>g.level?progress>=-76 && progress<=length:progress>=0 && progress<=length+76;
}
