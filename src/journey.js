import { riftHere, riftGoal, riftTarget } from './rift.js';
import { needRules, provisions } from './provision-data.js';
import { needsActive, needSeconds } from './survival.js';
import { suggestedMeal, localSupply } from './survival-plan.js';
import { expansionGoal } from './happiness.js';
import { isSupplyCase } from './supplies.js';
import { metroZone, metroNames } from './metro.js';
import { atPort, portDistricts, portIndex } from './plaza-data.js';
import { guildTarget } from './guild.js';
import { guildTitle, guildDesk, guildStairs } from './guild-data.js';
import { havenShops, nearbyShop, atHaven } from './haven-data.js';
import { BASE, GATE } from './data.js';
import { CABIN_RIGHT, inside } from './physics.js';
import { area } from './regions.js';
import { fieldSites } from './disaster.js';
import { passageClosed, hiddenEntrance, portal } from './expedition.js';
import { fieldCoach, fieldUrgent } from './field-coach.js';
import { missionGuide } from './mission-guide.js';
import { BRANCHES } from './careers.js';
import { quote } from './workshop.js';
import { walkDistance } from './street-distance.js';
import { manualDepartureTip } from './guide.js';
import { canDoor } from './game.js';

export const journeyPaths={auto:'推薦',mission:'本層委託',world:'世界調查',home:'電梯家園'};

function closestVisible(p,list,accept) {
  let best;
  for(const o of list) if(accept(o) && (!best || Math.abs(o.x-p.x)<Math.abs(best.x-p.x))) best=o;
  return best;
}
function openRoom(f,o) {
  return o.type==='enter' && !hiddenEntrance(f,o) && !passageClosed(f,o) && !f.rooms[o.to]?.visited;
}
function farmStatus(h) {
  const batches=Object.values(h.farm??{});
  return {built:Object.keys(h.farmSites??{}).length>0,active:batches.some(b=>b.some(Boolean)),ripe:batches.some(b=>b[0])};
}
// 勾選反映當前狀態。換樓、改分支及收成後都重新推算，不寫入另一份進度。
export function journeyChecklist(s,path) {
  const {floor:f,hero:p,home:h}=s,d=f.disaster,b=BRANCHES[p.career.branch];
  if(path==='home') {
    const farm=farmStatus(h);
    return [['擴建一間電梯',s.elevator.tier>0],['在新艙建土地或養殖場',farm.built],
      ['播種或投餵',farm.active],['主動換樓，成熟後回艙收成',farm.ripe]];
  }
  if(path==='world') {
    if(d) return [['啟動補給站',d.linked],['接觸下一個訊號',d.met],['選修 · 擊倒晶冠王',d.boss==='won']];
    const vault=f.sites.find(o=>o.type==='vault');
    return [['進入支線',f.rooms.some(r=>r.visited)],['搜索室內補給箱',f.rooms.some(r=>r.sites.some(o=>o.type==='cache' && o.done))],...(vault?[
      ['擊倒守衛',!f.enemies.some(m=>m.kind==='king' && !m.duel)],['開啟寶庫',vault.done]]:[])];
  }
  return [['打開電梯門',f.started],[b?.goal??'選擇玩法分支',f.mission.claimed || !!b && f.mission.counts[p.career.branch]>=b.quota],
    ['回電梯領取本層獎勵',f.mission.claimed]];
}

function branchTarget(f,p) {
  const b=p.career.branch;
  return closestVisible(p,[f.enemies,f.sites,f.blocks][b]??[],
    v=>b===1?openRoom(f,v):v.hp>0 && !v.secret && !v.duel);
}

// 地圖、機器人、畫面短提示與嚮導共用同一個目的地。只有玩家親自操作才能完成目標。
export function journeyPlan(s,prefs,touch=false) {
  const {floor:f,hero:p,home:h}=s,task=missionGuide(s),path=prefs.path;
  const cabin=f.room<0 && inside(p),auto=path==='auto',signal=fieldSites(f)[0];
  const tip=(title,text,page='map',x,control)=>({title,text,page,x,control});
  const walk=(title,name,x)=>{
    if(f.room<0 && x>p.x) {
      const wall=closestVisible(p,f.blocks,v=>v.hp>0 && !v.secret && v.x>p.x && v.x<x);
      if(wall && wall.x-p.x<=80) return tip('前方有路障','面向右側攻擊，打通後繼續前進','arts',wall.x);
    }
    return tip(title,(x<p.x?'← ':'→ ')+name+' '+walkDistance(p.x,x),'map',x,x<p.x?'left':'right');
  };
  const interact=(title,verb,x)=>tip(title,(touch?'點頭頂提示':'按 E ')+verb,'map',x,'door');
  const roomExit=f.room<0?null:area(f).sites.find(o=>o.type==='exit' && !passageClosed(f,o));
  const city=metroZone(f);
  if(city) return tip(city.name,city.sector===10?'躲避紅區 · R 回電梯':('右端 E 前往'+metroNames[city.sector+1]+' · R 回程'),'map');
  if(fieldUrgent(s)) return tip('先確保安全',f.room>=0?(roomExit?'往中央出口撤離':'出口封閉，查看回程信標'):'確認電梯位置和危害，優先撤回艙內','map',f.room>=0?roomExit?.x:GATE);
  if(atHaven(f)) {
    if(cabin && !f.open) return f.started?tip('準備出發',manualDepartureTip(s,touch),'map',GATE):interact('抵達安全層','開門逛商街',GATE);
    if(p.carry) return tip('先放下家具','空手才能與店員交談','inventory',GATE);
    const o=guildTarget(s);
    // 送信後就地導覽，不代替玩家報名試煉、進入副本或送出聊天。
    const level=p.guild?.level;
    if(level && !p.guild.to && f.n===11 && p.quests?.[10]?.marks.includes('registered')) {
      const name=guildTitle(level);
      if(level===4 && (!o || o.to===3)) return tip(name,'內測開啟聊天可和玩家交談，人機頻道可詢價。回程走左側樓梯。','map');
      if(level<4 && (!o || o.to)) {
        const clue=['星野已收信 · 右邊上二樓',p.divine?'你不需轉階 · 左邊上三樓':'滿級找中央水晶轉階 · 左邊上三樓','中央星門選副本 · 右邊上四樓聊天'];
        const stair=guildStairs[level-1];
        if(o?.to>level) return interact(name+' · '+o.label,'上樓',stair.foot);
        return tip(name,clue[level-1],'map',stair.foot,p.x<stair.foot?'right':'left');
      }
    }
    if(o) return interact(o.label,o.button,o.x);
    if(p.guild) {
      const g=p.guild;
      if(g.to) return tip('樓梯','前往 '+guildTitle(g.to));
      if(g.level===1 && Math.abs(p.x-guildDesk)<=72) return interact('電梯公會 · 星野','交談',guildDesk);
      if(atPort(p)) return tip(portDistricts[portIndex(p.x)].name,'E 交易或搭星軌 · 上天橋找旅人','map');
      const hint=['← 出口　星野 · 登記　樓梯 →','← 上三樓　轉階水晶　下樓 →','← 下樓　星門　上四樓 →'];
      return tip(guildTitle(g.level),hint[g.level-1],'map',guildDesk);
    }
    const shop=nearbyShop(p.x);
    if(shop) return tip(shop.name+' · '+shop.host,(touch?'點「交談」':'按 X 交談')+'　← 回艙','map',shop.x);
    const next=havenShops.find(o=>o.x>p.x);
    return next?walk('星燈商街',next.name,next.x):walk('回程','電梯',GATE);
  }
  // 只有推薦路線會暫時引導補給。撤離、房間出口及玩家手選路線優先。
  if(auto && needsActive(s) && (f.room<0 || roomExit) && !p.carry && !p.salvage && task?.phase!=='return') {
    const t=needSeconds(p.needs,s);
    if(Math.min(t.full,t.drink)<=needRules.guideSeconds) {
      const meal=suggestedMeal(s);
      if(meal) return tip('緊急補給','點此查看'+provisions[meal.id].name,'provisions');
      const next=localSupply(s);
      if(next) return walk('尋找補給',provisions[next.id].name,p.x+next.dx);
      if(f.room<0) return !f.open && canDoor(s)?interact('回艙補給','開門進艙',GATE):walk('回艙補給','電梯',CABIN_RIGHT);
    }
  }
  if(f.room>=0) {
    if(riftHere(f) && roomExit && !f.tutorial) {
      const target=riftTarget(s);
      if(target && target.key!==8) return interact(area(f).name,target.action,target.x);
      return tip(area(f).name,riftGoal(f,p).replace('按 E',touch?'點提示':'按 E'));
    }
    if(!roomExit) return tip('出口已封閉','查看回程信標','inventory');
    if((path==='world' || auto && f.mission.claimed) && !p.carry && !p.salvage && task?.phase!=='return') {
      const box=closestVisible(p,area(f).sites,o=>o.type==='cache' && !o.done);
      if(box) {
        // 污染箱可能引發變異。只標出位置，保留現場警告及玩家的互動選擇。
        if(portal(s)===box) return tip('支線補給','先看頭頂風險，再決定是否開箱','map',box.x);
        return walk('支線補給','補給箱',box.x);
      }
    }
    if(portal(s)===roomExit) return interact('探索支線','返回主街',roomExit.x);
    return walk('探索支線','中央出口',roomExit.x);
  }
  if(f.rift && auto && !f.tutorial && f.started && !p.carry && !f.rift.claimed && p.x>231 && p.x<535) {
    const room=f.rooms[f.rift.room];
    return portal(s)?.to===f.rift.room?interact('雙塔裂隙','進入'+room.name,room.center):walk('雙塔裂隙',room.name,room.center);
  }
  if(task?.phase==='claim') return tip('本層任務完成',task.hint,'routes');
  const back=title=>!f.open && canDoor(s)?interact(title,'開門進艙',GATE):walk(title,'回電梯',CABIN_RIGHT);
  const coach=auto && task?.phase!=='return' && !p.carry?fieldCoach(s,touch):null;
  if(p.salvage && cabin) return tip('樣本入庫','在電梯內自動交付樣本','shelter',GATE);
  if(coach) {
    const title={scan:'偵測世界',research:'升級偵測器',bank:'帶回樣本',sample:'前往補給站'}[coach.id];
    return {...coach,title,page:coach.id==='research'?'home':'map',x:coach.id==='bank'?GATE:signal?.x??(prefs.branch && task?.phase==='active'?branchTarget(f,p)?.x:undefined)};
  }
  if(!cabin && (p.salvage || p.carry || task?.phase==='return')) return {...back(p.salvage?'帶回樣本':isSupplyCase(p.carry)?'整箱帶回電梯入庫':p.carry?'搬回家具':'返艙領獎'),x:GATE};
  if(cabin && p.carry) return tip('安置家具','找空位放下，或開背包收納','inventory');
  const farm=(path==='home' || auto && !f.started)?farmStatus(h):null;
  if(farm?.ripe) return cabin?tip('農牧場可收成','點此收成，再播種或投餵','farm'):back('農牧場可收成');
  const depart=()=>tip('自由探索',manualDepartureTip(s,touch),'help');
  const locked=cabin && !f.open;
  if(locked && f.started && path!=='home') return depart();
  const open=(title,x)=>interact(title,'開門探索',x);
  const useSite=(title,name,o)=>locked?open(title,o.x):portal(s)?.x===o.x?interact(title,o.action??(o.type==='enter'?'進入'+name:name),o.x):
    Math.abs(p.x-o.x)<=42 && (!p.grounded || p.y!==BASE)?tip(title,'落到地面再互動','map',o.x):walk(title,name,o.x);
  if(path==='home') {
    if(!s.elevator.tier) {
      const {cost}=quote(s,'tier'),missing=Object.keys(cost).filter(k=>h[k]<cost[k]);
      if(!missing.length && expansionGoal(s.elevator).missing) {
        if((p.carry && !isSupplyCase(p.carry)) || h.packed.length)
          return cabin?tip('提高幸福度','用自由建造安置一件家具','home',undefined,'home'):back('回艙安置家具');
        return locked?open('尋找家具'):tip('提高幸福度','搬一件家具回電梯安置');
      }
      if(!missing.length) return cabin?tip('擴建電梯','點電梯，向左或向上擴建','home',undefined,'home'):back('回艙擴建');
      if(cabin && missing.some(k=>p[k]>0)) return tip('存入擴建材料','打開背包，把材料存入電梯箱','inventory');
      if(missing.some(k=>p[k]>0 && !p.keep[k]) && !cabin) return back('材料入庫');
      const o=closestVisible(p,f.loot,item=>missing.includes(item.type));
      if(locked) return f.started?depart():open('收集擴建材料',o?.x);
      if(!o) return tip('收集擴建材料','探索支線補給箱，或換樓繼續蒐集');
      const name=o.type==='gear'?'零件':'木材';
      if(Math.abs(o.x-p.x)<24 && o.y<p.y-24) return tip('收集'+name,'跳上平台拾取'+name,'map',o.x);
      return walk('收集擴建材料',name,o.x);
    }
    if(!cabin) return back('回艙經營');
    if(!farm.built) return tip('開闢農牧場','選擴建艙，建土地或養殖場','farm');
    if(!farm.active) return tip('開始生產','在土地播種，或到養殖場投餵','farm');
    return locked && f.started?depart():tip('等待成熟','主動換樓抵達後成長，點此看進度','farm');
  }
  const b=p.career.branch;
  if((path==='mission' || auto && prefs.branch) && task?.phase==='active') {
    const o=branchTarget(f,p);
    const title=BRANCHES[b].name+'委託';
    if(b===1 && o) return useSite(title,f.rooms[o.to].name,o);
    if(locked) return open(title,o?.x);
    if(!o) return tip(title,'查看地圖或回艙切換分支','routes');
    if(Math.abs(o.x-p.x)>60) return walk(title,b===0?'怪物':'路障',o.x);
    return tip(title,b===0?'面向怪物，使用攻擊或傷害技能':'面向路障，使用攻擊或傷害技能','arts',o.x);
  }
  if(path==='mission' && f.mission.claimed) return tip('委託已完成','點此選調查或家園，換樓後有新委託','help');
  if(signal) {
    if(signal.index===2) return tip('選修 · 晶冠王',(p.x>signal.x?'← ':'→ ')+walkDistance(p.x,signal.x)+'　挑戰可能縮短時限，可返艙','map',signal.x);
    if(signal.index===1 && f.disaster.visitor===1 && p.food && portal(s)?.x===signal.x)
      return tip('流浪商人','用 1 份罐頭換 2 份樣本，點頭頂交易','map',signal.x);
    if(signal.index===1 && f.disaster.visitor===1 && !p.food) {
      const food=closestVisible(p,f.loot,o=>o.type==='food');
      return food?walk('交易需隨身罐頭','罐頭',food.x):tip('交易需隨身罐頭','回艙按 B 從電梯箱取出 1 份','inventory',GATE);
    }
    return useSite(signal.index?'接觸訊號':'前往補給站',signal.name,signal);
  }
  if(f.disaster?.boss==='awake') return tip('晶冠王已甦醒','觀察地面預警，可退回電梯','map',f.enemies.find(m=>m.duel)?.x);
  if(path==='world' || auto && f.mission.claimed) {
    const room=closestVisible(p,f.sites,o=>openRoom(f,o));
    if(room && !f.disaster && !f.rooms.some(r=>r.sites.some(o=>o.type==='cache' && o.done))) return useSite('調查支線',f.rooms[room.to].name,room);
    const vault=f.sites.find(o=>o.type==='vault' && !o.done);
    if(vault && !f.disaster) {
      const king=f.enemies.find(m=>m.kind==='king' && !m.duel);
      return king?walk('守衛寶庫','晶冠守衛',king.x):useSite('守衛寶庫','開啟寶庫',vault);
    }
    if(!cabin) return back('調查告一段落');
    return tip('自由探索','點此改選目標，或關門準備換樓','help');
  }
  return tip('繼續探索','查看本層路線與撤離條件');
}