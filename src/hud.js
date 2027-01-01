import { mappedKey } from './action-keys.js';
import { artGlyph } from '../assets/interface-icons.js';
import { riftHere, riftGoal } from './rift.js';
import { readReaper } from './legion-battle.js';
import { bloodCost, readBlood } from './blood-state.js';
import { nextFloorNumber } from './floor-log.js';
import { shadowCost } from './assassin-state.js';
import { readBow, bowCost } from './bow-state.js';
import { bowEnemies } from './bow-shot.js';
import { huntCue } from './bow-resonance.js';
import { finalBlade } from './blade-routes.js';
import { bladeDescription, cooldownLabel } from './sword-tree-ui.js';
import { bladeCost, focusCost, nextDraw, readMotion, bladeCue } from './sword-focus.js';
import { inWorldRoom, diving } from './world-rooms.js';
import { roomObjective } from './world-actions.js';
import { nearbyGear } from './ground-gear.js';
import { gearName } from './equipment.js';
import { lessonFocus, lessonThreat } from './lesson-route.js';
import { questInteraction } from './quest-route.js';
import { calendarLabel } from './calendar.js';
import { survivalAlert } from './survival-ui.js';
import { chanceText } from './luck.js';
import { cabinHappiness, expansionGoal } from './happiness.js';
import { awaitingTrial, summonLevel } from './summon-data.js';
import { metroZone, metroTarget } from './metro.js';
import { guildTarget } from './guild.js';
import { atPort, portIndex, portDistricts } from './plaza-data.js';
import { guildHall } from './guild-data.js';
import { shopAtHero } from './haven.js';
import { atHaven, havenNumber } from './haven-data.js';
import { contextTarget } from './living.js';
import { needRules } from './provision-data.js';
import { journeyAdvice, radarModel, openingTitles, experienceMeter, branchProgress, trackedLesson, tracking } from './navigation.js';
import { drawRadar } from '../assets/navigation.js';
import { coinBalance } from './coins.js';
import { hazardLabel, fieldGuideText } from './disaster-ui.js';
import { crownCue } from './crown.js';
import { updateVitals } from './vitals.js';
import { artTitle, prayerSlot } from './careers.js';
import { prayerName } from './divine-data.js';
import { prayerQuote } from './divine-rest.js';
import { summonRoster } from './summon-data.js';
import { basicAttack } from './job-combat.js';
import { fieldUrgent } from './field-coach.js';
import { fieldSteps } from './field-progress.js';
import { errandStories } from './errand-data.js';
import { nextLesson } from './field-guide.js';
import { missionGuide } from './mission-guide.js';
import { guideMenu, manualDepartureTip } from './guide.js';
import { departureReason, stayLabel, stayReady } from './elevator.js';
import { collapseRemaining, collapsing } from './world.js';
import { bindingKeys, bindingInputs, primarySlot, firstTalentArt } from './skill-bar.js';
import { firstTrip, inProfession } from './progression.js';
import { JOBS, BRANCHES, ART, equippedArt, remaining, missionReady } from './careers.js';
import { area, section } from './regions.js';
import { portal, siteName, frontier, passageClosed, exitWarning, recallReason } from './expedition.js';
import { capacity, stored, RESOURCES } from './workshop.js';
import { GENES } from './talent-data.js';
import { hazardPlan } from './talent-events.js';
import { worldById } from './destinations.js';
import { BASE, GOODS, GATE } from './data.js';
import { inside, near } from './physics.js';
import { canDoor, gateBlocked, nearestItem, interactionEnabled } from './game.js';

export const el=id=>document.getElementById(id);
function put(id,value) {
  const node=el(id);
  if(node.textContent!==String(value)) node.textContent=value;
}
export function promptFor(s,site=portal(s)) {
  const p=s.hero,f=s.floor;
  if(s.duel || s.dead || s.travel || !p.grounded) return null;
  if(metroZone(f)) {
    const door=metroTarget(s);
    return door?['E','door',door.label]:null;
  }
  if(f.room>=0 && area(f).sites.some(o=>o.type==='exit' && passageClosed(f,o))) {
    return recallReason(s)?null:['B','inventory','打開背包用信標'];
  }
  if(site && passageClosed(f,site)) return null;
  if(site?.type==='cache' && !p.carry) {
    const risk=hazardPlan(s);
    if(risk) return ['E','door','污染箱 · 強制變異 '+GENES[risk.id].name+' → '+GENES[risk.out].name];
  }
  if(!p.carry && (site?.type==='cache' || site?.type==='vault'))
    return ['E','door',siteName(f,site)+' · 珍稀 '+chanceText(p,'chest')];
  if(site && (!p.carry || site.type==='exit' || site.type==='enter')) return ['E','door',siteName(f,site)];
  if(p.carry) return ['F','moveItem','放下'+GOODS[p.carry.type].name];
  if(canDoor(s) && !s.elevator.door && !f.repair) return ['E','door','修復電梯門'];
  const passage=guildTarget(s);
  if(passage) return ['E','door',passage.label];
  const shop=shopAtHero(s);
  if(shop) return ['X','inspect',shop.name+' · '+shop.host];
  const context=contextTarget(s);
  if(context) return ['X','inspect',context.label+(!context.fixed && !context.done && !context.cabin && nearestItem(s)===context.o?' · F 搬走':'')];
  if(area(f).enemies.some(m=>near(p,m,Math.max(75,basicAttack(p).range)) && (f.open || inside(p)===inside(m)))) return ['J','attack',artTitle(p,equippedArt(p,primarySlot)) || basicAttack(p).name];
  if(!departureReason(s,f.room===-1 && inside(p))) return ['R','next',nextFloorNumber(s)>f.n+1?'前往 '+nextFloorNumber(s)+'F':'前往下一層'];
  if(collapsing(f) && inside(p)) return f.open && !gateBlocked(s) && s.elevator.door?['E','door','關閉電梯門']:null;
  const item=nearestItem(s);
  if(item) return ['F','moveItem','搬起'+GOODS[item.type].name];
  if(canDoor(s)) {
    if(!s.elevator.door || gateBlocked(s)) return null;
    return ['E','door',f.open?'關閉電梯門':'開啟電梯門'];
  }
  if(area(f).blocks.some(b=>b.hp && near(p,b,86))) return equippedArt(p,primarySlot)?['V','arts','換回普攻破障']:['J','attack','擊破路障'];
  return null;
}
function goal(s,touch) {
  const p=s.hero,f=s.floor;
  if(s.dead) return '';
  if(s.travel) return '電梯運行中…';
  if(f.room>=0 && collapsing(f)) return exitWarning(s);
  if(collapsing(f)) {
    if(inside(p)) return '留在艙內，完全崩塌時自動撤離';
    return '← 立即撤離　崩塌距離 '+Math.max(0,Math.ceil((frontier(f)-p.x)/10))+' m';
  }
  if(!s.elevator.door) return f.repair?'門板損壞  ·  冷卻 '+Math.ceil(f.repair)+' 秒':'回電梯修復門板';
  if(atPort(p)) return '星港市集 · 靠近交易或按 Enter 聊天';
  if(p.guild) return p.guild.to?'正在走樓梯':'靠近樓梯按 E 或點提示　·　從一樓左側回商街';
  if(metroZone(f)) return '街道兩端按 E 通行 · 回程信標受傷中斷';
  if(atHaven(f)) return inside(p)?(f.started && !f.open?manualDepartureTip(s,touch):'向右逛商街 · 地圖可查看服務'):'靠近店員交談 · 左側返回電梯';
  if(f.room<0 && f.disaster?.dose>=65 && !inside(p)) return '← 危害過高，立即回艙';
  if(f.room<0 && f.enemies.some(inside)) return '有怪物闖入電梯！';
  const boss=f.enemies.find(m=>m.duel && (f.arena || near(m,p,350))) || f.enemies.find(m=>m.kind==='king' && !m.duel);
  if(f.arena && !f.started) return '怪物練習場 · 開門迎戰';
  if(f.arena && !f.enemies.length) return '挑戰成功！可重試或換一隻對手';
  if(f.arena && !boss) return '擊倒對手 · 可隨時重試';
  if(boss?.duel && f.room<0) {
    const move=crownCue(boss);
    return '晶冠王 · 第'+boss.phase+'階段　'+Math.ceil(boss.hp)+' / '+boss.max+'　'+
      (boss.wind?move.name+'！'+move.hint:boss.rest?'趁隙反擊':'觀察起手');
  }
  if(f.room<0 && boss && near(p,boss,320)) return boss.target==='shock' && boss.wind?'地面衝擊！跳起閃避':'晶冠守衛　'+Math.ceil(boss.hp)+' / '+Math.ceil(boss.max)+'　·　擊倒後可開啟寶庫';
  if(f.room<0 && f.zones.length && !boss && !f.sites.at(-1).done && p.x>f.end-650) return '守衛已倒下　·　往右開啟寶庫';
  if(f.gifts.trial==='active' && f.room===0) return '進化試煉 · 剩餘 '+area(f).enemies.filter(o=>o.trial).length+' 名守衛';
  if(riftHere(f)) return riftGoal(f,p);
  if(f.rift && f.room===-1 && !f.tutorial && p.x>=232 && p.x<=520 && !f.rift.claimed) return '雙塔裂隙 · 到星門按 E 挑戰';
  if(inWorldRoom(f)) {
    const o=roomObjective(f);
    if(!o) return (p.x>area(f).center?'← ':'→ ')+'支線完成 · 從中央出口回主街';
    const timer=f.exploration.timer;
    const note=diving(f)?'氧氣 '+Math.ceil(100-f.disaster.dose)+'% · 跳躍上浮':
      timer && f.world.id==='relic'?Math.ceil(timer)+' 秒':'站穩按 E 或點提示';
    return (p.x>o.x?'← ':'→ ')+o.action+' · '+note;
  }
  if(f.room>=0) return (p.x>area(f).center?'← ':'→ ')+'中央出口　·　左右探索支線';
  if(f.gifts.trial==='active') return (p.x>900?'←':'→')+' 地下診所 · 約 69 m 進入試煉';
  if(!f.started && inside(p) && p.career.stage==='play' && s.home.farm && Object.values(s.home.farm).some(batch=>batch[0])) return '農牧場可收成 · 電梯 → 種植與養殖';
  const guidance=fieldGuideText(s);
  if(guidance) return guidance;
  if(missionReady(s)) return inside(p)?'點右上「任務可領獎」領取獎勵':'目標已達成 · 回電梯領取分支獎勵';
  if(inside(p) && stored(s.home)>=capacity(s.home)) return '倉庫無空格 · 可補同類或擴倉';
  if(p.carry) return inside(p)?'點「電梯 → 自由建造」調整位置':'帶著'+GOODS[p.carry.type].name+'往左回電梯';
  if(inside(p) && !s.elevator.tier && s.home.gear>=2 && s.home.wood>=2) return expansionGoal(s.elevator).missing?'安置一件家具，提升幸福度後擴建':'材料已足夠，點「電梯」擴建';
  if(inside(p) && s.elevator.decks.length && p.y<BASE-125) return '向下穿過樓板，回底層出門';
  if(inside(p) && f.started && !f.open) return f.aperture>0?'正在關門…':manualDepartureTip(s,touch);
  if(inside(p) && s.home.manualStorage && RESOURCES.some(k=>p[k]>0)) return '物資在背包 · '+(touch?'點背包':'按 B')+' 存入電梯箱';
  if(inside(p) && f.banked) return '物資已入庫 · '+stayLabel(f);
  if(f.seen>GATE && RESOURCES.some(k=>p[k]>0) && !inside(p)) return (s.home.manualStorage?'回艙按 B 存入電梯箱':'回艙自動存入')+'  ·  ← '+Math.max(1,Math.ceil((p.x-GATE)/10))+' m';
  if(p.career.branch!==null && !f.mission.claimed && tracking(p).branch) return BRANCHES[p.career.branch].hint;
  return f.theme===1?'警戒  ·  巨獸能撞開電梯門':f.theme===2?'低重力  ·  探索高處的貨架':'收集木材與零件，擴建電梯';
}
// 只縮寫頭像列。背包、商店與提示保留精確餘額，尾數捨去以免高估可用金額。
export function hudCoinText(balance){
  if(balance<1000000)return String(balance);
  const digits=String(balance);
  const unit=digits.length>12?12:digits.length>8?8:4;
  const whole=digits.slice(0,-unit),tenth=digits.at(-unit);
  return whole+(whole.length<4 && tenth!=='0'?'.'+tenth:'')+({4:'萬',8:'億',12:'兆'})[unit];
}

export function hud(avatar,cloud=null) {
  const radar=el('radar'),tracker=el('tracker'),dock=el('dock'),menu=el('dockToggle');
  const small=window.matchMedia('(max-height:540px),(max-width:600px)');
  let lastJoy=-Infinity,lastBalance=null;
  let fightingUntil=0,keepOpen=false;
  let mapMode=null,folded=null,lastRadar=-Infinity,lastRank=null;
  const map=el('mini').getContext('2d');
  el('mapMode').onclick=()=>{
    const order=['small','large','off'];
    mapMode=order[(order.indexOf(radar.dataset.mode)+1)%order.length];
  };
  el('fold').onclick=()=>{
    if(el('game').classList.contains('fighting')){keepOpen=!keepOpen;return;}
    folded=el('fold').getAttribute('aria-expanded')==='true';};
  function setDock(open) {
    dock.classList.toggle('expanded',open);
    menu.setAttribute('aria-expanded',String(open));
  }
  menu.onclick=()=>setDock(!dock.classList.contains('expanded'));
  document.addEventListener('pointerdown',e=>{
    if(dock.classList.contains('expanded') && !menu.contains(e.target) && !dock.contains(e.target) && !e.target.closest?.("#pocketBar")) setDock(false);
  });
  dock.addEventListener('click',e=>{if(!e.target.closest('#introMore'))setDock(false);});
  let color=-1,hat='',hair='',face='';
  const skillKeys=[...document.querySelectorAll('[data-key]')].filter(b=>bindingInputs.includes(b.dataset.key));
  const controls=[...document.querySelectorAll('[data-key], [data-menu]')];
  const inbox=radar.querySelector('.mailEntry');
  const departures=controls.filter(b=>b.dataset.key==='next');
  const interactions=controls.filter(b=>b.dataset.key==='door');
  const pad=window.matchMedia('(pointer:coarse),(max-width:760px),(max-height:480px)');
  let last='', until=0, highlighted=null, focusControl;
  function note(text) {
    if(!text) return;
    put('notice',text);until=performance.now()+1450;
  }
  function update(s,point,guide,mission=null,host=null,skipIntro=false) {
    const quest=mission??(guide?.phase?guide:null);
    const target=!guide && nearbyGear(s);
    el('pickGear').hidden=!target;
    if(target) put('pickName',gearName(target.type));
    const p=s.hero,f=s.floor;
    if(color!==p.color || hat!==p.look.hat || hair!==p.look.hair || face!==p.look.face) {
      color=p.color;hat=p.look.hat;hair=p.look.hair;face=p.look.face;
      avatar(el('face').getContext('2d'),color,hat,hair,face);
    }
    const job=JOBS[p.career.job];
    const skilled=inProfession(p);
    const survey=el('survey');
    survey.hidden=!skilled || !f.disaster || !!f.started || !!s.dead || !!s.travel;
    if(!survey.hidden) {
      const w=worldById(f.world.id);
      survey.style.setProperty('--signal',w.color);
      put('surveyName',w.rule+' · '+w.regions[f.world.region-1]+'　›');
      put('surveyStatus','崩塌 '+f.limit+' 秒　'+(f.exploration?(s.elevator.radar?'已解析':'點看規則'):s.elevator.radar?'規則 2/2':'隱藏規則 1 項'));
    }
    const starter=firstTrip(p) && firstTalentArt(p);
    for(const key of skillKeys) {
      if(key.dataset.key==='attack') continue;
      const visible=skilled || !!starter && key.dataset.key==='skill';
      if(key.hidden===visible) key.hidden=!visible;
      const slot=bindingInputs.indexOf(key.dataset.key);
      const empty=visible && !equippedArt(p,slot) && !prayerSlot(p,slot);
      if(key.dataset.empty!==String(empty)) key.dataset.empty=String(empty);
    }
    put('player',cloud?.nickname||'倖存者 '+p.id);
    const swordLevel=(p.divine || p.legion || p.blood || p.assassin || p.bow || p.swordplay) && summonLevel(p.rank);
    put('rank',swordLevel?swordLevel.tier+'階 Lv.'+swordLevel.level+' · '+job.name:'Lv.'+p.rank+(job?' · '+job.name:''));
    const xp=experienceMeter(p),strip=el('experience');
    if(lastRank!==p.rank || strip.getAttribute('aria-valuenow')!==String(xp.value)) {
      if(lastRank!=null && p.rank>lastRank && !window.matchMedia('(prefers-reduced-motion:reduce)').matches)
        strip.animate([{boxShadow:'inset 0 0 1.4em #ffdc78'},{boxShadow:'inset 0 0 0 transparent'}],{duration:700});
      lastRank=p.rank;
      strip.setAttribute('aria-valuenow',xp.value);strip.setAttribute('aria-valuemax',xp.max);
      el('xpFill').style.width=xp.percent+'%';
      put('xpLabel','EXP　'+xp.value+' / '+xp.max+'　'+xp.percent+'%');
    }
    if(p.divine) put('xpLabel','萬神錄　'+p.divine.owned.length+' 張面具');
    if(awaitingTrial(p)) put('xpLabel','滿級　·　累積 '+p.xp+' EXP　·　公會二樓轉階');
    el('giftButton').classList.toggle('unread',p.talent.seq>p.talent.read);
    menu.classList.toggle('unread',p.talent.seq>p.talent.read);
    const mode=guide && small.matches?'off':mapMode??(small.matches?'off':'small');
    const mapChanged=radar.dataset.mode!==mode;
    if(mapChanged) {
      radar.dataset.mode=mode;
      const title=({small:'放大小地圖',large:'隱藏小地圖',off:'顯示小地圖'})[mode];
      el('mapMode').setAttribute('aria-label',title);el('mapMode').title=title;
      lastRadar=-Infinity;
    }
    const now=performance.now();
    if(now-lastJoy>=200) {
      put('cabinJoy',cabinHappiness(s.elevator).score);
      lastJoy=now;
    }
    if(mode!=='off' && now-lastRadar>=80) {
      drawRadar(map,radarModel(s,guide??mission,mode==='large'));lastRadar=now;
    }
    updateVitals(p,el,put);
    const needs=el('needs');
    needs.hidden=!skilled || !!s.dead || !!s.travel;
    put('needAlert',needs.hidden?'':survivalAlert(s));
    if(!needs.hidden) {
      put('need-mood',p.needs.mood);
      for(const key of ['full','drink']) {
        put('need-'+key,p.needs[key]);
        el('need-'+key).parentElement.classList.toggle('low',p.needs[key]<=needRules.low);
      }
    }
    put('food',p.food);put('gear',p.gear);
    const balance=coinBalance(s.home);
    if(balance!==lastBalance){
      lastBalance=balance;
      put('elevatorCoins',hudCoinText(balance));
      const coins=el('elevatorCoins');
      coins.parentElement.title='電梯幣 '+balance;
      coins.setAttribute('aria-label',coins.parentElement.title);
    }
    const task=missionGuide(s),button=el('missionButton');
    const showTools=skilled && !guide && !s.dead && !s.travel;
    const urgent=fieldUrgent(s) || !!f.arena || f.gifts.trial==='active' ||
      f.room<0 && f.enemies.some(m=>m.kind==='king' && near(m,p,320));
    const coach=!skipIntro && showTools && !mission && !urgent && task?.phase!=='claim'?journeyAdvice(s,pad.matches):null;
    const lesson=showTools && !mission && !coach && !urgent?nextLesson(s):null,book=el('guideBook');
    if(book.hidden===showTools) book.hidden=!showTools;
    const hideMail=!!(guide || s.dead || s.travel);
    if(inbox && inbox.hidden!==hideMail)inbox.hidden=hideMail;
    book.classList.toggle('learnTarget',!!lesson || !!coach?.id);
    if(el('tools').hidden===showTools) el('tools').hidden=!showTools;
    const prefs=tracking(p),pin=showTools?trackedLesson(s):null;
    const claim=task?.phase==='claim';
    const showBranch=showTools && !atHaven(f) && (prefs.branch || claim) && (!urgent || claim);
    el('branchTrack').hidden=!showBranch;
    el('branchButton').hidden=!!task;
    button.hidden=!task;
    if(task) {
      put('missionLabel',task.phase==='active'?branchProgress(s):task.label);
      if(button.dataset.phase!==task.phase) button.dataset.phase=task.phase;
    }
    el('pinned').hidden=!pin || urgent;
    if(pin) put('pinned','◆　'+pin.title+'　›');
    const profile=worldById(f.world.id);
    const city=metroZone(f);
    put('number',city?'外界':String(f.n).padStart(2,'0')+'F');put('place',atPort(p)?portDistricts[portIndex(p.x)].name:p.guild?'電梯公會':section(f,p.x)?.name||(f.rich?'晶礦層':profile.name));
    put('region',city?(city.sector===10?'核心':city.sector?'第 '+city.sector+' 環':'安全區'):p.guild?p.guild.level+'F':atHaven(f)?'商街':(f.exploration?f.exploration.tier+'階 · ':'')+f.world.region+' 區');
    const left=Math.ceil(collapseRemaining(f));
    const world=f.limit===null?'永不崩塌':!f.started?'開門後起算':'崩塌 '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
    const ready=(!guide || guide.control==='next') && !departureReason(s,f.room===-1 && inside(p));
    const touch=pad.matches;
    const status=stayLabel(f);
    el('stayClock').hidden=!ready && !s.travel && (!f.started || !!guide && !guide.preview || stayReady(f));
    put('stayClock',s.travel?'電梯運行中':ready?(touch?'點此換樓':'按 R 自行換樓'):status);
    const hazard=f.started && hazardLabel(f);
    put('worldClock',city?'末日都市 · 永不崩塌':p.guild?(p.guild.to?'前往 '+guildHall(p.guild.to).name:guildHall(p.guild.level).name):atHaven(f)?'和平區 · 永不崩塌':world+(havenNumber(nextFloorNumber(s))?' · 下站安全層':'')+(hazard?' · '+hazard:f.float?' · 靈潮':''));
    el('clock').classList.toggle('danger',collapsing(f) || f.disaster?.dose>=75);
    if(performance.now()>until) put('notice','');
    const direction=guide?.control==='left'?'A':guide?.control==='right'?'D':'';
    const primary=guide?null:questInteraction(s,mission,host);
    const danger=lessonThreat(s,mission);
    const tip=danger?(touch?'怪物靠近！長按攻擊，再繼續帶路':'怪物靠近！長按 J 反擊，再繼續帶路'):mission?mission.close && !primary?'點圖標 · '+mission.label+'（E 留給附近設施）':mission.text:touch && guide?.step===6?manualDepartureTip(s,true):
      direction && !touch?'按住 '+direction+'　'+guide.text:guide?.text;
    const index=coach?fieldSteps.findIndex(item=>item.id===coach.id):-1;
    const name=quest?quest.title??errandStories[quest.n].title:guide?openingTitles[guide.step]??'返回電梯':urgent?(collapsing(f)?'緊急撤離':'戰況提醒'):
      coach?(coach.title??'實地 · '+fieldSteps[index].name):claim?'完成任務':'探索目標';
    const count=quest?quest.count:guide?.step?guide.step+' / 6':index>=0?(index+1)+' / '+fieldSteps.length:'';
    if((urgent && !tracker.classList.contains('urgent')) || guide && el('taskName').textContent!==name) tracker.scrollTop=0;
    if(p.swing || p.hurt || p.career.flash)fightingUntil=now+1350;
    const fighting=!s.dead && !s.travel && !guide && !urgent && now<fightingUntil;
    const required=!!(guide || urgent || !fighting && (claim || danger || primary));
    if(!fighting)keepOpen=false;
    el('game').classList.toggle('fighting',fighting);
    const compact=(fighting?!keepOpen:folded??(f.n>3 && !coach)) && !required;
    tracker.hidden=s.dead || !!s.travel;
    tracker.classList.toggle('urgent',urgent);
    tracker.classList.toggle('opening',!!guide);
    el('fold').disabled=required;
    if(el('tasks').hidden!==compact) {
      el('tasks').hidden=compact;el('fold').setAttribute('aria-expanded',String(!compact));
    }
    put('taskName',name);put('taskCount',count);
    const text=inWorldRoom(f)?goal(s,touch):tip??(coach?'':goal(s,touch));
    el('cue').hidden=!text;
    put('cue',touch?text:text?.replace(/\b[A-Z]\b/g,k=>mappedKey('Key'+k)));
    el('fieldCoach').hidden=!coach;
    if(coach) {
      put('fieldInstruction',coach.text);
      el('fieldInstruction').title=({home:'開啟電梯管理',door:'執行互動',moveItem:'放下家具'})[coach.control]??(coach.page==='map'?'開啟地圖':'查看相關功能');
    }
    dock.classList.toggle('required',guide?.control==='inventory');
    menu.classList.toggle('fieldFocus',coach?.control==='home');
    menu.hidden=!!guide;
    el('mapMode').hidden=!!guide;
    const cueControl=danger?'attack':lessonFocus(s,mission,primary)??coach?.control;
    if(focusControl!==cueControl || focusControl==='map' && mapChanged) {
      focusControl=cueControl;
      for(const b of controls) b.classList.toggle('fieldFocus',!!focusControl && (focusControl!=='map' || b.id===(mode==='off'?'worldTitle':'route')) &&
        (b.dataset.key || b.dataset.menu)===focusControl);
    }
    if(highlighted!==guide?.control) {
      highlighted=guide?.control;
      for(const button of controls) {
        const {key,menu}=button.dataset;
        if(key==='next') continue;
        const active=!!highlighted && (key || menu)===highlighted;
        button.disabled=key?!!guide && !active:!guideMenu(guide,menu);
        button.classList.toggle('guided',active);
      }
    }
    // 一般樓層沒有教學步驟可供切換，換樓鍵仍須跟著門和計時器更新。
    for(const button of departures) {
      if(button.disabled===ready) button.disabled=!ready;
      button.classList.toggle('guided',ready && (button.id!=='stayClock' || !!guide));
    }
    const site=portal(s);
    const enabled=!!primary || (guide?guide.control==='door':interactionEnabled(s,site));
    for(const button of interactions) if(button.disabled===enabled) button.disabled=!enabled;
    const hint=el('hint'),bloodStage=readBlood(p.blood);
    const prompt=primary?.action??(guide?(guide.action??guide.preview):promptFor(s,site));
    const action=s.home?.lodging?.uprising || readReaper(p)?.end || readMotion(p.swordplay)?.stop || bloodStage?.moon || fighting && !primary && ['attack','inspect'].includes(prompt?.[1])?null:prompt;
    el('notice').classList.toggle('royalNote',!!(bloodStage?.moon || bloodStage?.buff.bnRealm));
    // 進度條只反映本層最低停留，世界崩塌由上方另一個計時器顯示。
    const waiting=!!guide?.preview;
    if(hint.disabled!==waiting) hint.disabled=waiting;
    if(waiting) hint.style.setProperty('--stay-progress',String(f.stay.elapsed/f.stay.required));
    hint.classList.toggle('departure',action?.[1]==='next');
    hint.classList.toggle('guided',!!(guide?.action || primary?.action));
    const hot=action && (/^[A-Z]$/.test(action[0])?mappedKey('Key'+action[0]):action[0]);
    const hintLabel=action && action[2].replace(/\b[A-Z]\b/g,k=>mappedKey('Key'+k));
    const signature=action && hot+'|'+action[1]+'|'+hintLabel;
    if(signature!==last) {
      last=signature;
      hint.hidden=!action;
      if(action) {
        hint.innerHTML='<kbd></kbd>';hint.firstChild.textContent=hot;
        hint.append(hintLabel);
        hint.dataset.action=action[1];
      }
    }
    if(action) {
      const half=hint.offsetWidth/2+6;
      const offset=(point.aura || bloodStage?.buff.bnRealm) && !guide && !primary && action[1]==='attack'?
        (point.x<32?1:-1)*Math.min(28,(point.aura?132:95)/hint.parentNode.clientWidth*100):0;
      hint.style.left='clamp('+half+'px,'+(point.x+offset)+'%,100% - '+half+'px)';
      hint.style.top=point.y+'%';
    }
    const label=(key,str)=>{
      const item=document.querySelector('#pad [data-key="'+key+'"]');
      if(item.textContent!==str) item.textContent=str;
    };
    const door=city?(metroTarget(s)?'通行':'互動'):primary || guide?.close?((primary??guide).phase==='take'?'互動':'交談'):guildTarget(s)?.button || (shopAtHero(s)?'交談':site && passageClosed(f,site)?'封閉':site || !canDoor(s)?'互動':!s.elevator.door?'修門':f.open?'關門':'開門');
    label('door',door);put('doorLabel',door);
    const basic=basicAttack(p);
    for(const [i,id] of bindingInputs.entries()) {
      if(i!==primarySlot && !skilled && !starter) continue;
      const k=equippedArt(p,i),cd=k && remaining(p,k);
      const normal=i===primarySlot && !k;
      const bowNeed=p.bow && k && !cd?bowCost(p,k,k==='allArrows'?bowEnemies(s,area(f)):undefined):'';
      const exchange=k==='secondScroll' && readMotion(p.swordplay)?.dimension?.left>0;
      const prayer=prayerSlot(p,i)?prayerQuote(p.divine):null;
      const name=prayer?prayerName:exchange?'移形換影':normal?basic.name:artTitle(p,k);
      put(i===primarySlot?'basicAttackName':id,name || '空');label(id,name || bindingKeys[i]+'＋');
      for(const el of skillKeys.filter(b=>b.dataset.key===id)) {
        const iconKey=prayer?'prayer':normal?'basic':k;
        const stamp=(iconKey??'')+'|'+(name??'')+'|'+(normal?basic.color:'');
        if(el.dataset.glyph!==stamp){
          el.dataset.glyph=stamp;
          el.querySelector('.uiGlyph')?.remove();
          if(name)el.insertAdjacentHTML('afterbegin',artGlyph(iconKey,name,prayer?'#ffd386':normal?basic.color:ART[k]?.color));
        }
        const pack=k==='summon'?p.pack:null;

        const a=p.swordplay,motion=readMotion(a);
        const need=a && k?focusCost(k):0,mp=k===finalBlade?1:a?bladeCost(a,k):0;
        const lack=need && a.focus<need;
        const cue=k && a && (nextDraw(a,k) || motion?.hold?.key===k);
        const primary=i===primarySlot;
        const missing=exchange?'':p.legion && k && !cd && ART[k]?.mp>p.legion.mp?'MP 不足':p.blood && (k || normal) && !cd?bloodCost(p,k||'basic'):p.assassin && k && !cd?shadowCost(p,k):p.bow && k && !cd?bowNeed:lack && primary?'長按普攻':cd && !cue?'':lack?need+'心':a && a.mp<mp?mp+'MP':'';
        const burst=!cd && !missing && p.bow && huntCue(p,readBow(p.bow),k);
        const prompt=burst || (exchange?Math.ceil(motion.dimension.left)+'秒換位':motion?.basicHold && primary?'普攻':missing?'':cue?bladeCue(a):k && !cd && motion?.link?.next===k?'接招':'');
        const cooldown=prompt || missing || (cd?cooldownLabel(p,k,cd)+'秒':'');
        if(el.dataset.bladeCue!==prompt) el.dataset.bladeCue=prompt;
        const active=readReaper(p)?.b[k] || readBlood(p.blood)?.buff[k] || (k==='bowRush' && readBow(p.bow)?.rush || k==='bowLimit' && readBow(p.bow)?.limit) || k && p.swordplay?.stance===k || pack?.active || p.pack&&['barrier','infuse'].includes(k)&&p.pack[k]?'yes':'';
        if(el.dataset.summoned!==active) el.dataset.summoned=active;
        if(el.dataset.cooldown!==cooldown) el.dataset.cooldown=cooldown;
        const ready=prayer?(prayer.reason?'off':'ready'):'';
        if(el.dataset.prayer!==ready)el.dataset.prayer=ready;
        const title=prayer?prayerName+' (O) · '+(prayer.reason || '消耗 '+prayer.cost+' 香火，清除請神冷卻'):normal?basic.name+' · '+basic.desc:k==='summon' && p.pack?p.pack.tier+' 階 · '+summonRoster[p.pack.tier].name+' · '+ART[k].desc:name?name+' · '+bladeDescription(p,k,ART[k].desc):'配置技能';
        if(el.title!==title) el.title=title;
        const aria=prayer?title:bindingKeys[i]+' '+(name??'配置技能')+(active?(p.legion || p.blood || p.assassin || p.swordplay || p.bow?' 已開啟':' 出戰中'):'')+(prompt?' '+prompt:missing && (p.legion || p.blood || p.assassin || p.bow)?' '+missing:missing && lack?' 需要 '+need+' 劍心，長按 J 普攻蓄心':missing?' 需要 '+mp+' MP':cooldown?' 冷卻 '+cooldown:'');
        if(el.getAttribute('aria-label')!==aria) el.setAttribute('aria-label',aria);
      }
    }
    label('moveItem',p.carry?'放下':'搬起');
  }
  return {note,update};
}

export function refreshCalendar(s,byId,now) {
  const clock=byId('gameClock'),label=calendarLabel(s,now);
  if(clock.textContent===label) return;
  clock.textContent=label;
  byId('menuClock').textContent=label+' · 遊戲 1 天＝現實 1 小時';
}
