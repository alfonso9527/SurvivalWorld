import { careAlert, survivingResidents } from './resident-care.js';
import { itemStamp, panelPortrait, streetChart, keyMap } from './visual-ui.js';
import { uiGlyph } from '../assets/interface-icons.js';
import { inCabin } from './survival.js';
import { roomFor, cargoKey } from './warehouse.js';
import { assemblyPanel } from './assembly-ui.js';
import { signalPanel } from './anomaly-ui.js';
import { outpostPanel, atlasPanel, echoPanel } from './outpost-ui.js';
import { quartersPanel } from './quarters.js';
import { canVisitPost } from './outpost.js';
import { cabinLinks } from './cabin-ui.js';
import { bloodPower } from './blood-state.js';
import { materialHelp } from './material-guide.js';
import { questPanel } from './quest-ui.js';
import { chestAction } from './inventory.js';
import { bagPanel } from './inventory-ui.js';
import { aidPanel } from './first-aid-ui.js';
import { happinessPanel, placementBenefit } from './happiness-ui.js';
import { happinessPreview } from './happiness.js';
import { furnishings, furnishingUse } from './furnishings.js';
import { snacks, isSupplyCase, caseSize } from './supplies.js';
import { awaitingTrial } from './summon-data.js';
import { shopAtHero } from './haven.js';
import { havenMap, counterPanel } from './haven-ui.js';
import { atHaven } from './haven-data.js';
import { homeDevices } from './domestic-data.js';
import { domesticPanel, careSummary } from './domestic-ui.js';
import { freshMeals } from './provision-data.js';
import { inspectPanel } from './living-ui.js';
import { kitchenPanel, provisionPanel } from './kitchen-ui.js';
import { coinBalance } from './coins.js';
import { farmPanel, farmSummary } from './farm-ui.js';
import { farmCommand } from './farm.js';
import { cityBuildings } from './outbreak.js';
import { streetMark } from './street-distance.js';
import { fieldCommand } from './disaster.js';
import { inWorldRoom, worldRooms } from './world-rooms.js';
import { stopList } from './floor-log-ui.js';
import { shelterPanel, surveyPanel } from './disaster-ui.js';
import { skillTreePage, contractPage, feedingPage } from './contract-ui.js';
import { fieldGuidePage } from './field-guide-ui.js';
import { practiceTarget } from './practice.js';
import { openingGuide, guideCommand } from './guide.js';
import { cabinUpgrade, stayLabel } from './elevator.js';
import { collapseRemaining, collapsing } from './world.js';
import { attributeEditor } from './attribute-ui.js';
import { luckOf, pointsLeft } from './attributes.js';
import { raidPower } from './raid-gear.js';
import { gearSlots, equippedItem, toggleGear } from './equipment.js';
import { firstTalentArt } from './skill-bar.js';
import { styleSummary } from './fashion-info.js';
import { activeSuit, suitArts } from './fashion-power.js';
import { lookName } from './fashion.js';
import { firstTrip, exploring } from './progression.js';
import { arrivalPage, routesPage, artsPage } from './role-ui.js';
import { routeAction } from './routes.js';
import { JOBS, BRANCHES, ART, known } from './careers.js';
import { carryDestination } from './building.js';
import { talentPages, talentPage, talentPreview, talentCards } from './talent-ui.js';
import { worldById, worldName, regionName, stopName } from './destinations.js';
import { VERSION, GOODS, GATE } from './data.js';
import { inside } from './physics.js';
import { EVENTS, DISTRICTS } from './regions.js';
import { hiddenEntrance, frontier, recall, recallReason, exitWarning } from './expedition.js';
import {
  MATERIALS, RESOURCES, RECIPES, DYES, EQUIP, needed, craft, quote, pack, unpack, salvage, workshopMade,
  stored, capacity, hasDevice, attackPower, pulsePower, homeSize,
} from './workshop.js';

export const titles={quarters:'居民生活艙',horizon:'萬界航站',partners:'夥伴商店與裝備',broker:'批量出售與回收',zero:'零號航線',signal:'電梯異常訊號',outpost:'星燈家園',atlas:'旅途圖鑑',stops:'回訪樓層',course:'任務日誌',aid:'生存急救',domestic:'電梯生活',inspect:'現場互動',provisions:'飲食補給',kitchen:'壁爐料理',farm:'電梯農牧場',shelter:'永久家園與導航',contract:'萬靈契約',tree:'轉職技能樹',feeding:'土螻餵食',help:'生存嚮導',attributes:'屬性配點',gear:'我的裝備',shop:'商店',fashion:'商店',materials:'商店',studio:'電梯布置',recreate:'重新創角',review:'天賦確認',talents:'天賦',fusion:'天賦融合',trials:'天賦活動',journal:'天賦紀錄',build:'自由建造',arts:'技能配置',routes:'職業與玩法分支',inventory:'背包',home:'電梯管理',craft:'製作工坊',character:'角色資訊',map:'樓層路線',pause:'已暫停'};
const escapeText=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const row=(name,v)=>'<div class="row"><span>'+name+'</span><b>'+v+'</b></div>';
const intro=msg=>'<p>'+msg+'</p>';
const sectionTitle=msg=>'<h2>'+msg+'</h2>';
const action=(cmd,label,disabled=false,extra='')=>'<button type="button" data-act="'+cmd+'" class="do '+extra+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
const entry=(title,desc,button)=>'<div class="entry"><div><b>'+title+'</b><span>'+desc+'</span></div>'+button+'</div>';
const meter=(v,max)=>'<div class="meter"><i style="width:'+Math.min(100,100*v/max)+'%"></i></div>';
const stockSummary=h=>'<div class="stock">'+RESOURCES.filter(k=>(!Object.hasOwn(freshMeals,k) && !Object.hasOwn(snacks,k)) || h[k]).map(k=>'<span>'+MATERIALS[k]+' <b>'+h[k]+'</b></span>').join('')+'</div>';
function inventory(s,view) {
  const p=s.hero,h=s.home;
  return carrying(s)+bagPanel(s,action,view)+
    (p.escort?intro('同行倖存者 · 返艙安置'):'')+
    '<div class="bagFooter"><span>◈ '+coinBalance(h)+' 電梯幣</span>'+
    (h.pantry?action('tab-kitchen','壁爐料理'):'')+action('recall','回程信標',!!recallReason(s))+'</div>';
}
function recipe(s,k) {
  const {name,desc,cap,cost,reason,sponsor}=quote(s,k);
  const label=name+(cap?'　'+(cabinUpgrade(k)?s.elevator:s.home)[k]+' / '+cap:'');
  const price=Object.entries(cost).map(([key,n])=>itemStamp(key)+MATERIALS[key]+' × '+n).join('　');
  return entry(uiGlyph(({tier:'build',store:'inventory',armor:'ward'})[k])+label,desc+'<em>'+(sponsor?'委託供料 · ':'')+price+'</em>',action('make-'+k,reason || (k==='tier'?'向左擴建':k==='store'?'擴倉 +12':'升級'),!!reason))+
    (reason.startsWith('缺')?materialHelp(s,cost,action):'');
}
function transport(s) {
  const reason=recallReason(s);
  return entry('回程信標','每層一次，可攜帶家具',action('recall',reason||'返回電梯',!!reason));
}
function carrying(s) {
  const item=s.hero.carry;
  if(!item) return '';
  if(isSupplyCase(item)) return sectionTitle('搬運中　·　'+GOODS[item.type].name)+intro('回艙自動拆封 '+caseSize+' 份，空間不足時保留整箱。');
  const full=!roomFor(s.home,cargoKey(item.type));
  const d=furnishings[item.type],preview=happinessPreview(s.elevator,item.type);
  return sectionTitle('搬運中　·　'+GOODS[item.type].name)+intro(placementBenefit(preview))+
    (homeDevices[item.type]?intro('安置後按 X · '+homeDevices[item.type]):d?intro('艙內安置後按 X · '+furnishingUse(d,preview?.mood)):'')+
    (inside(s.hero)?action('tab-build','拖曳擺放'):'')+
    '<div class="quick">'+action('pack',full?'倉庫已滿':'收進電梯',full || !inside(s.hero))+action('salvage','拆解為材料',false,'warn')+'</div>'+
    intro('按 F 放下。拆解會消耗物件。'+(workshopMade(item)?'工坊家具只回收基礎材料。':''));
}
function elevator(s) {
  const h=s.home,c=s.elevator,p=s.hero;
  if(firstTrip(p)) return sectionTitle('電梯 Lv.'+(c.tier+1)+'　·　門板耐久 '+c.door+'%')+happinessPanel(s)+stockSummary(h)+
    carrying(s)+intro('搬回的家具可以直接放下，也可以先收納。要指定擺放位置，請在電梯內使用自由建造。')+
    action('tab-build','自由建造',!inside(p))+row('已安置',c.items.map(o=>GOODS[o.type].name).join('、')||'尚無家具')+
    sectionTitle('收納的家具')+packedList(s);
  return '<div class="cabinReadout"><strong>電梯 Lv.'+(c.tier+1)+'</strong><span>'+(c.decks.length+1)+' 層 · 底層 '+homeSize(c)+' m</span><span>門板 '+c.door+'%</span></div>'+
    action('tab-quarters',uiGlyph('door')+' 生活艙 · '+survivingResidents(h)+' 人　'+(canVisitPost(s)?(careAlert(h) || (h.lodging?.rooms.length?'管理 ›':'開艙 ›')):'空手回艙'),!canVisitPost(s),'quartersLink')+
    cabinLinks(s)+carrying(s)+happinessPanel(s)+
    '<div class="cabinUpgrades">'+sectionTitle('擴建與強化')+action('upper','向上加蓋',!!quote(s,'tier').reason)+'</div>'+
    '<div class="stockCompact">電梯箱　'+itemStamp('wood')+'木材 '+h.wood+'　'+itemStamp('gear')+'零件 '+h.gear+'　倉庫格 '+stored(h)+' / '+capacity(h)+'</div>'+
    ['tier','store','armor'].map(k=>recipe(s,k)).join('')+
    intro(c.tier?'向上、向左擴建沒有次數上限，消耗相同。跳躍上樓，按住下方向穿過樓板。':'首次擴建先安置一種家具，再備妥 2 木材、2 零件。')+
    transport(s)+sectionTitle('已安置')+
    '<div class="roomContents">'+(c.items.map(o=>'<span>'+itemStamp('prop'+o.type)+GOODS[o.type].name+'</span>').join('')||'尚無家具')+'</div>'+
    '<details class="cabinStock"><summary>查看箱內物資與生活狀態</summary>'+stockSummary(h)+row('生活設備',careSummary(s))+row('農牧場',farmSummary(h,c))+'</details>'+
    row('供電',hasDevice(c,'generator')?'運轉中 · 換樓修復 20':'未安置發電機')+
    '<details class="cabinStock"><summary>收納家具 · '+h.packed.length+'</summary>'+packedList(s)+'</details>';
}
function packedList(s) {
  const hints=new Map();
  for(const {type} of s.home.packed) if(!hints.has(type)) hints.set(type,placementBenefit(happinessPreview(s.elevator,type)));
  return s.home.packed.map((item,i)=>entry(GOODS[item.type].name,'取出後按 F 放下 · '+hints.get(item.type),
    action('take-'+i,'取出',!!s.hero.carry||!inside(s.hero)))).join('')||intro('目前沒有收納的家具。');
}
function workshop(s,model) {
  const links=inCabin(s) && !s.hero.guild && hasDevice(s.elevator,'bench')?
    '<div class="benchRecovery">'+action('salvage-stock','批量拆解家具')+action('tab-broker','出售與裝備拆解')+'</div>':'';
  return links+(s.hero.carry?carrying(s):'')+assemblyPanel(s,model)+
    '<div class="benchLinks">'+action('tab-home','電梯管理')+action('tab-gear','裝備管理')+action('tab-kitchen','壁爐料理')+'</div>';
}
function recreationPage(s) {
  const {hero:p,home:h,floor:f}=s;
  const dest=carryDestination(s.elevator,p.carry);
  const held=p.carry?'<p class="'+(dest?'':'loss')+'">手中的'+GOODS[p.carry.type].name+
    (dest==='items'?'會放回原位。':dest?'會收進電梯。':'會失去。想保留請先回電梯安置或收納。')+'</p>':'';
  return '<div class="giftPreview">'+
    row('倖存者 '+p.id+'　·　Lv.'+p.rank,(JOBS[p.career.job]?.name||'倖存者')+'　·　'+p.traits.length+' 項天賦')+
    sectionTitle('保留電梯 Lv.'+(s.elevator.tier+1)+'、電梯箱、家具、農牧進度與時裝衣櫃')+stockSummary(h)+
    intro('新角色從 '+f.n+' 樓的電梯出發，重新配點並抽天賦。搬回一件門外家具並換樓後，自選職業和玩法分支。樓層倒數、門板耐久和已領獎勵紀錄不變。')+
    '<h2 class="loss">永久放棄目前角色，無法復原</h2>'+
    intro('失去角色成長、職業、天賦、技能、召喚物、試煉次數及分支進度。隨身與穿戴中的物品會失去，存入倉庫的物品可繼承。')+
    held+action('recreate-confirm','放棄倖存者 '+p.id+' 並重新創角',false,'warn')+'</div>';
}
function character(p) {
  const stats=entry(uiGlyph('echo','#ffcf77')+'幸運 '+luckOf(p)+'　·　可用點數 '+pointsLeft(p),'心情與幸運會影響暴擊和開箱',action('tab-attributes','屬性配點'));
  if(firstTrip(p)) return entry('倖存者 '+p.id,'首趟搬運',action('recreate','重新創角',false,'warn'))+
    stats+sectionTitle(p.career.stage==='haul'?'搬一件門外的家具回來':'✓ 已完成搬運，下一層自選職業')+
    intro(p.career.stage==='haul'?'在地面搬起家具，回到電梯放下、安置或收納。完成後換樓，就能自選職業。':'擊倒練習怪，回到電梯關妥門即可換樓，首趟免等。')+
    row('天賦主動技能',ART[firstTalentArt(p)]?'K · '+ART[firstTalentArt(p)].name:'K · 空位')+
    intro('取得職業並選好分支後，可點功能列圖示配置技能、管理裝備，或到商店選購時裝。')+
    sectionTitle('已生效的天賦')+talentCards(p);
  const set=activeSuit(p);
  const equipped=Object.keys(gearSlots).map(k=>equippedItem(p,k)).filter(Boolean);
  return '<section class="heroSheet">'+panelPortrait('hero')+entry('倖存者 '+p.id+'　·　Lv.'+p.rank,JOBS[p.career.job].name+'　·　'+BRANCHES[p.career.branch].name+(p.divine?'　·　固定 0 階 1 級':awaitingTrial(p)?'　·　滿級，公會二樓轉階　累積經驗 '+p.xp:'　·　經驗 '+p.xp+' / '+needed(p)),action('recreate','重新創角',false,'warn'))+'</section>'+meter(p.xp,needed(p))+
    stats+'<div class="heroTotals"><span>'+uiGlyph('target','#ffad9e')+'擊倒 '+p.kills+' 隻</span><span>'+uiGlyph('wave','#ffdb8c')+(p.legion||p.blood||p.assassin||p.bow||p.swordplay?'攻擊力 ':'普攻 ')+Number((p.blood?bloodPower(p):attackPower(p)*raidPower(p)).toFixed(p.assassin||p.bow||p.swordplay?4:2))+(known(p,'echo')?'　共鳴 '+Number((pulsePower(p)*(p.blood?bloodPower(p):raidPower(p))).toFixed(2)):'' )+'</span><span>'+uiGlyph('talents','#dea7ff')+'天賦 '+p.traits.length+' 項</span><span>'+uiGlyph('gear','#83eed9')+'裝備 '+equipped.length+' / '+Object.keys(gearSlots).length+'</span></div>'+
    (p.sigils?entry('裂隙星印 · '+p.sigils.items.length+' 枚','星砂 '+p.sigils.dust+'　·　強化、鑑定與替換',action('tab-gear','裝備管理')):'')+
    entry(lookName(p.look),styleSummary(p.look),'')+
    (set?intro('套裝被動「'+set.name+'」'+set.desc+'　可配置技能「'+suitArts[set.skill].name+'」'):'')+
    sectionTitle('原裝染色')+(p.look.hat?intro('染色會保留到卸下時裝頭飾後顯示。'):'')+'<div class="quick dyeStrip">'+DYES.map((name,i)=>action('dye-'+i,panelPortrait(i)+name,p.color===i,p.color===i?'chosen':'')).join('')+'</div>';
}
function chart(s) {
  if(atHaven(s.floor)) return echoPanel(s,{action,entry,intro})+havenMap(s,{sectionTitle,row,intro});
  const f=s.floor,p=s.hero;
  const pos=f.room>=0?f.rooms[f.room].center:p.x;
  const label=inside(p)?'電梯':f.room>=0?escapeText(f.rooms[f.room].name):'主街';
  const time=collapseRemaining(f);
  const next=f.events[f.ev],warning=exitWarning(s);
  return echoPanel(s,{action,entry,intro})+row(f.n+'F · '+worldName(f.world),'第 '+f.world.region+' 區 · '+regionName(f.world))+
    streetChart()+row('世界規則',worldById(f.world.id).rule)+surveyPanel(s,{row,sectionTitle,intro,action})+
    row('目前位置　·　'+label,(f.room>=0?'出口里程 ':'主街里程 ')+streetMark(pos))+
    (warning?row('撤離',warning):'')+
    meter(Math.max(0,pos-GATE),f.end-GATE)+row('最低停留',firstTrip(p)?'完成教學免等':stayLabel(f))+row('世界崩塌',f.limit===null?'永不崩塌':!f.started?'首次開門後起算':Math.ceil(time)+' 秒後完全崩塌')+(collapsing(f)?row('崩塌邊界',streetMark(frontier(f))):'')+
    (f.rich?row('特殊樓層','晶礦層 · 主街散落額外晶石'):'')+
    (next===undefined?'':row('下一事件',EVENTS[next].name+' · '+Math.ceil((f.ev+1)*45-f.elapsed)+' 秒後'))+
    (f.zones.length?row('最深處寶庫',f.enemies.some(m=>m.kind==='king' && !m.duel)?'需擊倒晶冠守衛':f.sites.at(-1).done?'已取得獎勵':'可以開啟'):'')+
    transport(s)+sectionTitle('主街與支線　·　已進入 '+f.rooms.filter(r=>r.visited).length+' / '+f.rooms.length)+
    (f.rooms.map((r,i)=>({r,i})).sort((a,b)=>a.r.center-b.r.center).map(({r,i})=>{
      const closed=frontier(f)<r.center;
      const hidden=r.secret && hiddenEntrance(f,{type:'enter',x:r.center});
      const building=f.disaster?.city && cityBuildings[r.building];
      const name=i===f.rift?.room?'雙塔裂隙':i===f.exploration?.room?'世界支線':building && !hidden?'搜索 · '+MATERIALS[building.stock]:
        i===0?worldName(f.world):escapeText(f.zones[i-1]?.name??DISTRICTS[r.kind].name);
      const mark=closed?(f.room===i?'所在處 · 出口已崩塌':'已崩塌'):hidden?'封鎖中':f.room===i?'所在位置':r.visited?'已探索':r.stair;
      return '<div class="station '+(closed?'lost':'')+'"><i style="background:'+(building && !hidden?building.color:DISTRICTS[r.kind].color)+'"></i><span>'+streetMark(r.center)+'</span><b>'+name+'</b><span>'+(hidden?'未知密室':escapeText(r.name))+'</span><em>'+escapeText(mark)+'</em></div>';
    }).join('') || intro('保留舊進度中，下一層啟用擴大地圖。'))+
    '<details class="visualNotes"><summary>進出與撤離</summary>'+intro('到發光的門前，在地面按 E 進入或回到主街。室內往兩側探索，留意回程時的崩塌邊界。最深處的守衛守著寶庫。')+'</details>';
}
function directions(s) {
  const f=s.floor;
  if(firstTrip(s.hero)) return sectionTitle('首趟搬運')+keyMap(true)+
    intro('點「！」或靠近小叮按 E 接任務。跟著閃爍的金色圖示操作。切換分頁不會暫停，暫離前先回到安全處。')+
    '<details class="visualNotes"><summary>首趟操作詳解</summary>'+row('① 開門　② 搬起','E 開門，按住方向鍵靠近，F 搬起')+
    row('③ 搬回電梯','往左回艙按 F，空間不足按 B 收納')+
    row('④ 練習攻擊','交貨後才出怪，按住 J 擊倒牠')+
    row('⑤ 關門　⑥ 換樓','關妥門後找「？」交任務，再點「換樓」或按 R')+
    intro('練習怪不會反擊。交貨、換樓並選好職業與分支後，即可自由操作。')+'</details>';
  return '<button type="button" class="deckEntry" data-open-deck>'+uiGlyph('gear')+' 道具快捷列與鍵盤設定　›</button>'+keyMap(false)+intro(inWorldRoom(f)?worldRooms[f.world.id].hint:worldById(f.world.id).tip)+
    '<details class="visualNotes"><summary>完整按鍵與探索說明</summary>'+intro('最低停留倒數結束後，回電梯關門，點「換樓」或按 R 自行換樓。崩塌時間由世界決定。')+
    '<div class="pactOptions hunterLink"><a class="do" href=\'?training=worlds\' target="_blank" rel="noopener">末日世界試玩（不存檔）</a><a class="do" href="?training=monsters" target="_blank" rel="noopener">怪物練習場 · 七種怪物與首領試作（不存檔）</a></div>'+
    row('前十層委託','開門後找「！」按 E 接任務。沿著標記尋物、作戰或護送，回「？」交付。點任務日誌可重溫劇情、補接漏掉的章節。')+
    row('移動、跳躍、穿下平台','A D　空白鍵　S')+row('六格技能（J 預設長按普攻）','J K L U I O')+row('技能配置、自由建造','V　N')+
    row('開關門、修門、互動','E')+row('搬起、放下家具','地面 F')+row('撿取地上的裝備','走近按 Z 或點「撿取」，按住可連撿')+row('使用設施、搜索或拆解','靠近按 X 或點頭頂提示')+row('補血，罐頭優先','Q')+
    intro('下一站隨機，可能續往同世界的新區域。世界完全崩塌後只會撤往其他世界。')+
    row('關門後自行換樓','點「換樓」、點頭頂提示或按 R')+row('背包、電梯、地圖','B　T　G')+row('電梯箱、製作工坊','回艙按 B 存取，按 T 進工坊')+
    row('角色、天賦、音效、選單','C　P　M　Esc')+row('技能、裝備、商店','點功能列對應圖示')+
    intro('可點角色頭頂的提示。搬運時不能攻擊，在背包可拆解手中家具。回艙打開背包，點物品存入電梯箱。電梯和箱內物資永久保留，陣亡會失去角色與隨身物資。')+'</details>';
}
export function panel(s,page,message='',plan=null) {
  const p=s.hero,h=s.home,f=s.floor,death=page==='dead';
  const byId=id=>document.getElementById(id);
  byId('editionText').textContent='SURVIVALWORLD   /   V'+VERSION+'  試玩版';
  const draft=page==='arrival',stage=p.career.stage,gift=Object.hasOwn(talentPages,page);
  const guide=openingGuide(s),command=guideCommand(s,guide);
  const shop=page==='inspect' && shopAtHero(s);
  byId('modal').dataset.page=page;
  byId('clearAccount').hidden=!['pause','character','dead','help'].includes(page);
  byId('heading').textContent=draft?'倖存者 '+String(p.id).padStart(2,'0')+'　·　'+({talent:'配點與天賦抽獎',ready:'出生天賦',job:'自選職業',route:'選擇分支'})[stage]:death?'倖存者 '+p.id+' 已陣亡':shop?'星燈商街 · '+shop.name:titles[page];
  const recreate=page==='recreate';
  byId('feedback').textContent=message;
  byId('content').innerHTML=shop?counterPanel(s,shop,{sectionTitle,action,entry,intro}):gift?talentPage(s,page,escapeText):
    page==='contract'?contractPage(p,plan||''):page==='tree'?skillTreePage(p,plan):page==='feeding'?feedingPage(p):
    page==='attributes'?attributeEditor(p,plan?.draft,h,plan??{}):recreate?recreationPage(s):page==='review'?talentPreview(plan):draft?arrivalPage(s):
    page==='course'?questPanel(s,plan):page==='help'?fieldGuidePage(s):page==='routes'?routesPage(s):page==='arts'?artsPage(p,plan):page==='partners' || page==='broker' || page==='build' || page==='shop' || page==='materials' || page==='studio' || page==='fashion' || page==='gear'?'':
    death?intro(escapeText(s.dead))+row('最後樓層',(s.deathFloor??f.n)+'F · '+stopName(s.deathWorld??f.world))+row('擊倒',p.kills)+
    sectionTitle('保留電梯箱　·　電梯 Lv.'+(s.elevator.tier+1))+stockSummary(h)+
    intro('失去角色成長、隨身和穿戴物品。電梯、倉庫內的裝備與物資、家具及衣櫃都會保留。'):
    page==='inventory' && command?intro(guide.text)+action(command,command==='pack'?'收進電梯':'使用回程信標',false,'guided'):
    page==='inventory'?inventory(s,plan):
    page==='aid'?aidPanel(s,action):page==='domestic'?domesticPanel(s,action):page==='inspect'?inspectPanel(s,{sectionTitle,action,intro,entry},plan):page==='provisions'?provisionPanel(s,{action,entry,intro}):page==='kitchen'?kitchenPanel(s,{action,entry,intro,sectionTitle}):
    page==='quarters'?quartersPanel(s,plan??0,action,itemStamp):
    page==='farm'?farmPanel(s,{sectionTitle,action,intro},plan):
    page==='zero'||page==='horizon'?'':page==='signal'?signalPanel(s,!!plan,escapeText):
    page==='stops'?stopList(s,{entry,action,intro,sectionTitle}):
    page==='outpost'?outpostPanel(s,plan??0,{entry,intro,sectionTitle,action}):page==='atlas'?atlasPanel(s,{entry,intro,sectionTitle,action,row}):
    page==='shelter'?shelterPanel(s,{sectionTitle,row,entry,action,intro}):page==='home'?elevator(s):page==='craft'?workshop(s,plan):page==='character'?character(p):page==='map'?chart(s):directions(s);
  byId('secondary').hidden=page==='zero' || page==='signal' || !!guide || death || draft || page==='review' || recreate;
  byId('secondary').textContent=page==='attributes'?'返回角色':page==='pause'?'背包':'操作說明';
  byId('confirm').disabled=page==='attributes' || draft && (stage==='job' || stage==='route' && p.career.branch===null);
  byId('confirm').textContent=page==='attributes'?'確認分配':recreate?'取消，保留角色':draft?({talent:'確認配點並免費抽取天賦',ready:'開始探索',job:'請先選擇職業',route:'繼續探索'})[stage]:death?'建立新角色':'繼續遊戲';
  if(!message || gift) byId('content').scrollTop=0;
}
export function menuCommand(s,cmd,farmOptions) {
  if(s.dead || s.travel || !exploring(s.hero)) return '';
  const guide=openingGuide(s);
  if(guide && cmd!==guideCommand(s,guide)) return '';
  const result=farmCommand(s,cmd,farmOptions) || fieldCommand(s,cmd) || routeAction(s,cmd);
  if(result) return result;
  const [task,k]=cmd.split('-'),p=s.hero;
  if(task==='make' && craft(s,k)) return RECIPES[k][0]+(GOODS[k]?'已完成，回遊戲按 F 放下':EQUIP[k]?'已穿戴':'完成');
  if(task==='in' || task==='out' || task==='bag') return chestAction(s,cmd);
  if(firstTrip(p) && (task==='dye'||task==='wear')) return '';
  if(task==='dye' && DYES[k]) {p.color=Number(k);return '換上'+DYES[k]+'色';}
  if(task==='wear' && Object.hasOwn(EQUIP,k) && p.owned[k]) {
    if(!toggleGear(p,k)) return '';
    return EQUIP[k]+(p.wear[k]?'已穿戴':'已卸下');
  }
  if(task==='salvage' && salvage(s)) return '已拆解家具並回收材料';
  if(task==='pack') {
    const pending=p.career.stage==='haul';
    if(!pack(s)) return '';
    if(practiceTarget(s.floor)) return '已收納 · 按住攻擊練習';
    return pending && p.career.stage==='loaded'?'搬運完成，下一層自選職業':'已收納，可在電梯頁取出';
  }
  if(task==='take' && unpack(s,Number(k))) return '已取出，回到遊戲按 F 放下';
  if(task==='recall' && recall(s)) return '已返回電梯';
  return '';
}
