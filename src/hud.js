import { stayReady, stayLabel } from './elevator.js';
import { collapseRemaining, collapsing } from './world.js';
import { artKeys, artInputs, firstTalentArt } from './skill-bar.js';
import { firstTrip, inProfession } from './progression.js';
import { JOBS, BRANCHES, ART, equippedArt, remaining, missionReady } from './careers.js';
import { area, section } from './regions.js';
import { portal, siteName, frontier } from './expedition.js';
import { capacity, stored, RESOURCES } from './workshop.js';
import { GENES, heldLabel } from './talent-data.js';
import { hazardPlan } from './talent-events.js';
import { BASE, GOODS, level, GATE } from './data.js';
import { inside, near } from './physics.js';
import { canDoor, nearestItem } from './game.js';
import { avatar } from '../assets/actors.js';

export const el=id=>document.getElementById(id);
function put(id,value) {
  const node=el(id);
  if(node.textContent!==String(value)) node.textContent=value;
}
function promptFor(s) {
  const p=s.hero,f=s.floor;
  if(s.dead || s.travel || !p.grounded) return null;
  const site=portal(s);
  if(site?.type==='cache' && !p.carry) {
    const risk=hazardPlan(s);
    if(risk) return ['E','door','污染箱 · 強制變異 '+GENES[risk.id].name+' → '+GENES[risk.out].name];
  }
  if(site && (!p.carry || site.type==='exit' || site.type==='enter')) return ['E','door',siteName(f,site)];
  if(p.carry) return ['F','moveItem','放下'+GOODS[p.carry.type].name];
  if(canDoor(s) && !s.elevator.door && !f.repair) return ['E','door','修復電梯門'];
  if(area(f).enemies.some(m=>near(p,m,75) && (f.open || inside(p)===inside(m)))) return ['J','attack','攻擊'];
  // 放下第一件家具時人還站在家具上，優先提示關門，避免點提示又搬起來。
  if(p.career.stage==='loaded' && inside(p) && s.elevator.door) {
    if(f.open) return ['E','door','關閉電梯門'];
    if(!f.aperture) return stayReady(f)?['R','next','前往下一層']:['E','door','重新開門'];
    return null;
  }
  const item=nearestItem(s);
  if(item) return ['F','moveItem','搬起'+GOODS[item.type].name];
  if(canDoor(s)) {
    if(!s.elevator.door) return null;
    if(!f.open && stayReady(f) && !f.aperture && inside(p)) return ['R','next','前往下一層'];
    return ['E','door',f.open?'關閉電梯門':'開啟電梯門'];
  }
  if(area(f).blocks.some(b=>b.hp && near(p,b,86))) return ['J','attack','擊破路障'];
  return null;
}
function goal(s) {
  const p=s.hero,f=s.floor;
  if(s.dead) return '';
  if(s.travel) return '電梯運行中…';
  if(!s.elevator.door) return f.repair?'門板損壞  ·  冷卻 '+Math.ceil(f.repair)+' 秒':'回電梯修復門板';
  if(collapsing(f)) {
    if(inside(p)) return '樓層崩塌中，準備撤離';
    if(f.gifts.trial==='active' && f.room===0) return '進化試煉 · 剩餘 '+area(f).enemies.filter(o=>o.trial).length+' 名守衛';
  if(f.room>=0) return (p.x>area(f).center?'← ':'→ ')+'回到中央出口！';
    return '← 立即撤離　崩塌距離 '+Math.max(0,Math.ceil((frontier(f)-p.x)/10))+' m';
  }
  const boss=f.enemies.find(m=>m.kind==='king');
  if(f.room<0 && boss && near(p,boss,320)) return boss.target==='shock' && boss.wind?'地面衝擊！跳起閃避':'晶冠守衛　'+boss.hp+' / '+boss.max+'　·　擊倒後可開啟寶庫';
  if(f.room<0 && f.zones.length && !boss && !f.sites.at(-1).done && p.x>f.end-650) return '守衛已倒下　·　往右開啟寶庫';
  if(f.gifts.trial==='active' && f.room===0) return '進化試煉 · 剩餘 '+area(f).enemies.filter(o=>o.trial).length+' 名守衛';
  if(f.room>=0) return (p.x>area(f).center?'← ':'→ ')+'中央出口　·　左右探索支線';
  if(firstTrip(p)) {
    if(f.enemies.some(inside)) return '有怪物闖入電梯！';
    if(p.carry) return inside(p)?'放下或收納'+GOODS[p.carry.type].name+'　·　沒空位可在背包收納':'← 搬回電梯　·　'+GOODS[p.carry.type].name;
    if(p.career.stage==='loaded') return !inside(p)?'← 搬運完成，回電梯換樓':f.open?'搬運完成　·　關閉電梯門':(stayReady(f)?'換樓後可抽職業':'搬運完成 · '+stayLabel(f));
    if(!f.open && inside(p)) return '開門找家具　·　搬一件回電梯';
    return '首趟搬運　·　靠近門外的家具，點提示搬起';
  }
  if(f.gifts.trial==='active') return (p.x>900?'←':'→')+' 地下診所 · 約 69 m 進入試煉';
  if(missionReady(s)) return inside(p)?'分支達成 · 點頭像進入分支領獎':'目標已達成 · 回電梯領取分支獎勵';
  if(inside(p) && stored(s.home)>=capacity(s.home)) return '材料倉已滿，可在電梯頁擴建';
  if(p.carry) return inside(p)?'點「電梯 → 自由建造」調整位置':'帶著'+GOODS[p.carry.type].name+'往左回電梯';
  if(f.enemies.some(inside)) return '有怪物闖入電梯！';
  if(inside(p) && !s.elevator.tier && s.home.gear>=2 && s.home.wood>=2) return '材料已足夠，點右上「電梯」擴建';
  if(inside(p) && s.elevator.decks.length && p.y<BASE-125) return '向下穿過樓板，回底層出門';
  if(inside(p) && f.started && !f.open) return stayReady(f)?'可重新開門，或換樓離開':stayLabel(f)+' · 可重新開門';
  if(inside(p) && f.banked) return '物資已入庫 · '+stayLabel(f);
  if(f.seen>GATE && RESOURCES.some(k=>p[k]>0) && !inside(p)) return '帶回電梯自動入庫  ·  ← '+Math.max(1,Math.ceil((p.x-GATE)/10))+' m';
  const k=p.career.branch;
  if(k!==null && !f.mission.claimed) return BRANCHES[k].name+' · '+BRANCHES[k].goal+'　'+f.mission.counts[k]+' / '+BRANCHES[k].quota;
  return f.theme===1?'警戒  ·  巨獸能撞開電梯門':f.theme===2?'低重力  ·  探索高處的貨架':'收集木材與零件，擴建電梯';
}
export function hud() {
  let color=-1,hat='',hair='',face='';
  const skillKeys=[...document.querySelectorAll('[data-key]')].filter(b=>artInputs.includes(b.dataset.key));
  let last='', until=0;
  function note(text) {
    if(!text) return;
    put('notice',text);until=performance.now()+1450;
  }
  function update(s,point) {
    const p=s.hero,f=s.floor;
    if(color!==p.color || hat!==p.look.hat || hair!==p.look.hair || face!==p.look.face) {
      color=p.color;hat=p.look.hat;hair=p.look.hair;face=p.look.face;
      avatar(el('face').getContext('2d'),color,hat,hair,face);
    }
    const job=JOBS[p.career.job];
    const skilled=inProfession(p);
    const starter=firstTrip(p) && firstTalentArt(p);
    for(const key of skillKeys) {
      const visible=skilled || !!starter && key.dataset.key==='skill';
      if(key.hidden===visible) key.hidden=!visible;
      const empty=visible && !equippedArt(p,artInputs.indexOf(key.dataset.key));
      if(key.dataset.empty!==String(empty)) key.dataset.empty=String(empty);
    }
    put('player',skilled?'Lv.'+p.rank+' · '+job.name:'倖存者 '+p.id);
    put('tier','Lv.'+(s.elevator.tier+1));
    el('track').style.left=Math.max(0,100*(p.x-GATE)/(f.end-GATE))+'%';
    el('limit').style.width=Math.max(0,100*(frontier(f)-GATE)/(f.end-GATE))+'%';
    put('trait',p.traits.length?heldLabel(p,p.traits[0]):'待抽取');
    const unread=p.talent.seq>p.talent.read;
    put('giftButton',unread?'天賦 •':'天賦');
    el('giftButton').classList.toggle('unread',unread);
    put('life',p.hp+' / '+p.max);
    el('health').style.width=100*p.hp/p.max+'%';
    put('food',p.food);put('gear',p.gear);
    put('number',String(f.n).padStart(2,'0')+'F');put('place',section(f,p.x)?.name||(f.rich?'晶礦層':level(f.n).name));
    const left=Math.ceil(collapseRemaining(f));
    const world=f.limit===null?'永不崩塌':!f.started?'崩塌未起算':'崩塌 '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    put('stayClock',s.travel?'電梯運行中':stayLabel(f));
    put('worldClock',world+' · '+(f.float?'靈潮':level(f.n).rule));
    el('clock').classList.toggle('danger',collapsing(f));
    if(performance.now()>until) put('notice','');
    put('objective',goal(s));
    const hint=el('hint'), action=promptFor(s);
    if(action?.[2]!==last) {
      last=action?.[2];
      hint.hidden=!action;
      if(action) {
        hint.innerHTML='<kbd>'+action[0]+'</kbd>';
        hint.append(action[2]);
        hint.dataset.action=action[1];
      }
    }
    if(action) {
      const half=hint.offsetWidth/2+6;
      hint.style.left='clamp('+half+'px,'+point.x+'%,100% - '+half+'px)';
      hint.style.top=point.y+'%';
    }
    const label=(key,str)=>{
      const item=document.querySelector('#pad [data-key="'+key+'"]');
      if(item.textContent!==str) item.textContent=str;
    };
    const door=portal(s)?'互動':!canDoor(s)?'互動':!s.elevator.door?'修門':f.open?'關門':'開門';
    label('door',door);put('doorLabel',door);
    if(skilled || starter) {
      for(const [i,id] of artInputs.entries()) {
        const k=equippedArt(p,i),cd=k && remaining(p,k);
        const name=cd?Math.ceil(cd)+'秒':ART[k]?.name;
        put(id,name || '空');label(id,name || artKeys[i]+'＋');
      }
    }
    label('moveItem',p.carry?'放下':'搬起');
  }
  return {note,update};
}
