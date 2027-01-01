import { survivingResidents } from './resident-care.js';
import { hasMask } from './divine-data.js';
import { nextFloorNumber } from './floor-log.js';
import { voyageReport } from './voyage-ui.js';
import { squall } from './voyage.js';
import { diving } from './world-rooms.js';
import { commissionPack } from './quest-record.js';
import { havenNumber } from './haven-data.js';
import { farmSummary } from './farm-ui.js';
import { disasterProfiles, disasterOf, signals, encounters, fieldRule } from './disaster-data.js';
import { fieldDone } from './field-progress.js';
import { streetSignals, fieldInteraction } from './disaster.js';
import { travelWorlds, canNavigate, worldById, knownWorlds, relicAccess, orbitAccess } from './destinations.js';
import { inside, CABIN_RIGHT } from './physics.js';
import { cityBuildings, cityAnnex } from './outbreak.js';
import { MATERIALS } from './workshop.js';
import { bearing, streetMark, walkDistance } from './street-distance.js';
import { collapsing } from './world.js';

export function hazardLabel(f) {
  const d=f.disaster,w=disasterOf(f.world.id);
  if(!d || f.tutorial) return '';
  if(diving(f)) return '氧氣 '+Math.ceil(100-d.dose)+'%';
  const effect=squall(f)?w.id==='dunes'?'沙塵暴':'暴風雪':fieldRule(f)?.name;
  return (d.shield>0?'防護 '+Math.ceil(d.shield)+'秒':w.meter+' '+Math.floor(d.dose)+'%')+(effect?' · '+effect:'');
}
export function fieldGuideText(s) {
  const {floor:f,hero:p}=s,d=f.disaster,w=disasterOf(f.world.id);
  if(!d || f.tutorial || f.room>=0) return '';
  if(!f.started) return w.tip;
  if(inside(p) && !f.open || p.carry) return '';
  if(d.dose>=65) return w.tip;
  if(inside(p) && d.linked) return '';
  const target=fieldInteraction(s),site=target?.site;
  if(target?.inRange) {
    if(target.reason) return target.reason;
    if(site.index===1) return encounters[d.visitor].line;
    if(site.index===2) return '自選挑戰 · 先把收穫帶回電梯更安全';
    if(p.fieldTraining?.muted || fieldDone(s,'sample')) return site.name+' · '+w.material;
    return '啟動補給站，取得防護、樣本和研究資料';
  }
  if(d.city && d.linked && !collapsing(f)) {
    const branch=cityAnnex(f);
    if(!branch.visited && !inside(p) && p.x<branch.center)
      return '← 回艙 '+walkDistance(p.x,CABIN_RIGHT)+'　或　→ '+branch.name+' '+walkDistance(p.x,branch.center);
  }
  if(site) return (site.x<p.x?'← ':'→ ')+site.name+' '+walkDistance(p.x,site.x)+'　'+target.reason+
    (p.salvage?'　或回艙入庫':'');
  if(p.salvage) return '← 回電梯保住收穫　'+walkDistance(p.x,CABIN_RIGHT);
  return '';
}
function cityRoute(s,{row,sectionTitle,intro}) {
  const {floor:f,hero:p}=s,room=cityAnnex(f);
  if(collapsing(f)) return intro(f.room>=0?'崩塌中，先確認出口是否封閉。':'崩塌中，優先回電梯。');
  const building=cityBuildings[room.building];
  const back=f.room>=0?f.rooms[f.room].center:p.x;
  const mark=f.room>=0?'先回中央出口，再向左 '+walkDistance(back,CABIN_RIGHT):
    inside(p)?'取樣後向左折返':'← '+walkDistance(back,CABIN_RIGHT)+' 回艙';
  return sectionTitle('殭屍都市 · 路線選擇')+
    row('快速撤回',mark)+
    row('繞路搜索',building.name+' · 主街 '+streetMark(room.center)+' · '+(room.visited?'已進入':MATERIALS[building.stock]))+
    intro('第一道路障前可進樓。兩側找物資，從中央出口回原街口。室內仍會崩塌。');
}

export function surveyPanel(s,{row,sectionTitle,intro,action}) {
  const {floor:f,elevator:c,hero:p}=s,d=f.disaster,w=worldById(f.world.id);
  const radar=c.radar??0,read=radar || hasMask(p,'wukong') || hasMask(p,'yang') || d?.linked || f.elapsed>=30;
  const live=f.enemies.length+f.rooms.reduce((n,r)=>n+r.enemies.length,0);
  const stock=f.loot.length+f.rooms.reduce((n,r)=>n+r.loot.length,0);
  const site=streetSignals(f)[0];
  const info=voyageReport(s,{sectionTitle,row,intro})+sectionTitle('電梯偵測 Lv.'+radar+' · 試玩')+
    row('生命訊號',radar?live+' 個敵對訊號':live?'發現敵對訊號':'未偵測到')+
    row('資源反應',radar?stock+' 份散落物資':stock?'有物資':'未偵測到')+
    row('完全崩塌',f.limit===null?'永不崩塌':'首次開門後 '+f.limit+' 秒')+intro(w.tip+
      (w.overload?' 安全期足夠時，挑戰晶冠王會讓崩塌提前 '+w.overload+' 秒。':''));
  if(!d || f.tutorial) return info;
  const second=signals[(d.signal+1)%signals.length];
  const signal=collapsing(f)?'':site?row('下一個訊號',site.name+' · 主街 '+streetMark(site.x)+(f.room<0?' · '+bearing(p.x,site.x):' · 回主街後 '+bearing(f.rooms[f.room].center,site.x))):
    row('挑戰',d.boss==='won'?'晶冠王已倒下':d.boss==='awake'?'晶冠王已甦醒':'訊號消失');
  return info+signal+(d.city?cityRoute(s,{row,sectionTitle,intro}):'')+row('災害規則',read?'2 / 2':'1 / 2 · 一項隱藏')+
    row('環境危害',hazardLabel(f))+
    intro('累積至 100% 會'+(w.id==='outbreak'?'招來活屍。':'損失 12 點生命。')+'回到電梯即可恢復安全。')+
    (read?row('30 秒',signals[d.signal].name+' · '+signals[d.signal].desc)+row('75 秒替換',second.name+' · '+second.desc)+row('120 秒','額外規則消失'):
      intro('啟動補給站或升級偵測器，可預先解析第 30 秒的變化。'))+
    row('訪客訊號',d.met?'已互動':radar || d.linked || hasMask(p,'wukong')?encounters[d.visitor].name:'身分不明')+
    row('隨身收穫',p.salvage?w.material+' × '+p.salvage.samples+' · 研究 +'+p.salvage.research+(p.salvage.resident?' · 居民同行':''):'無')+
    intro('返艙自動入庫，途中死亡會失去隨身收穫。')+action('tab-shelter','家園與導航');
}
export function shelterPanel(s,{sectionTitle,row,entry,action,intro}) {
  const {home:h,elevator:c,floor:f,hero:p}=s,aboard=inside(p)&&f.room<0;
  const cost=c.radar?3:1;
  const title=c.radar?'導航模組 · 指定重訪':'偵測模組 · 解析隱藏規則';
  const fixed=havenNumber(nextFloorNumber(s));
  const course=fixed?'安全層':c.target?worldById(c.target).name:'隨機';
  return entry('回訪樓層','回到曾經探索的原場景，不需導航模組。',action('tab-stops','選擇樓層'))+
    sectionTitle('電梯研究 · 偵測 Lv.'+(c.radar??0))+
    row('研究資料',h.research??0)+intro('在末日世界的補給站取樣，回電梯後自動入庫。所有消耗與產量均為試玩值。')+
    (!aboard?intro('回到電梯內即可操作。'):'')+
    (c.radar!==2?entry(title,commissionPack(s,'radar')?'接收器提供研究資料':'消耗 '+cost+' 份研究資料',action('research','研發',!aboard || !commissionPack(s,'radar') && !(h.research>=cost))):
      entry('導航電力 '+c.power+' / 3','指定穿越扣 1 格，2 零件補 1 格',action('charge','充電',!aboard || c.power>=3 || h.gear<2))+
      entry('下次主動換樓 · '+course,fixed?'固定停靠，不耗電。抵達後可指定下一站。':'完全崩塌時自動改道，不耗電',action('course-random','隨機',!aboard || !c.target))+
      '<div class="quick courseList">'+travelWorlds.filter(w=>c.logbook?.includes(w.id)).map(w=>action('course-'+w.id,w.name,fixed || !aboard || !canNavigate(c,f.world,w.id),w.id===c.target?'chosen':'')).join('')+'</div>'+
      entry('失落天文台',orbitAccess(h)?'已拼齊星圖 · 消耗 1 格導航電力':'完成四種不同的主街回聲後解鎖',
        action('course-orbit','前往觀星',fixed || !aboard || !canNavigate(c,f.world,'orbit',h),c.target==='orbit'?'chosen':''))+
      entry('星蝕密庫',relicAccess(c)?'低重力、快速崩塌 · 消耗 1 格導航電力':'到訪四種一般世界後解鎖',
        action('course-relic','指定密庫',fixed || !aboard || !canNavigate(c,f.world,'relic'),c.target==='relic'?'chosen':'')))+
    entry('電梯農牧場',farmSummary(h,c),action('tab-farm','種植與養殖'))+
    sectionTitle('永久家園 · 居民 '+survivingResidents(h)+' 人')+
    intro('每座設施需要對應樣本 1 份。就職後主動換樓才生產，有居民時另得 1 零件。')+
    disasterProfiles.map(w=>{
      const built=h.projects?.includes(w.id),amount=h.samples?.[w.id]??0;
      return entry(w.project+' · '+w.material+' × '+amount,w.value,
        built && w.id==='flood' && f.disaster?action('filter',f.disaster.used?'已取用':'取淨水',!aboard || f.disaster.used):
        action('project-'+w.id,built?'已建造':'建造',!aboard || !amount || built));
    }).join('')+
    row('角色秘技',p.survivalArt?'荒野求生 · 危害累積 −25%':'尋找末日世界的危險訊號');
}
export function setupFieldBar(s,restart) {
  const bar=document.createElement('section');
  bar.className='hunterBar worldTrial';bar.id='trialBar';
  bar.setAttribute('aria-label','世界試玩');
  bar.innerHTML='<strong>世界試玩<small>不存檔</small></strong><select aria-label="切換世界"></select>'+
    '<select aria-label="世界階級" class="worldTier"></select><button>換奇遇</button><button>重試</button>'+
    '<button>去支線</button><span>隔離試玩 · 同階重試保留布局</span>';
  const [select,tier]=bar.querySelectorAll('select'),[shuffle,reset,branch]=bar.querySelectorAll('button');
  for(const w of knownWorlds) select.add(new Option(w.name,w.id));
  for(let i=0;i<10;i++) tier.add(new Option(i+' 階',String(i)));
  let seed=17,room=s.floor.room>=0;
  select.value=s.floor.world.id;tier.value=String(s.floor.exploration?.tier??0);
  function choose(next,insideRoom=room) {
    const id=select.value;
    seed=next;room=insideRoom;
    restart({id,seed,tier:tier.value,room});
    const url=new URL(location.href);
    url.searchParams.set('world',id);
    url.searchParams.set('tier',tier.value);
    if(room) url.searchParams.set('start','room');else url.searchParams.delete('start');
    if(/^https?:$/.test(url.protocol)) history.replaceState(null,'',url);
    document.getElementById('screen').focus({preventScroll:true});
    branch.textContent=room?'回入口':'去支線';
  }
  branch.textContent=room?'回入口':'去支線';
  select.onchange=()=>choose(17);
  tier.onchange=()=>choose(seed);
  shuffle.onclick=()=>choose(seed+1);
  branch.onclick=()=>choose(seed,!room);
  const retry=()=>choose(seed);
  reset.onclick=retry;
  bar.addEventListener('keydown',e=>e.stopPropagation());
  document.body.prepend(bar);
  return {retry};
}
