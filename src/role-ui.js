import { artGlyph, uiGlyph } from '../assets/interface-icons.js';
import { prayerName, MEDIUM, godOf, divineArts, godRest } from './divine-data.js';
import { maskBook } from './divine-ui.js';
import { reaperSummary, reaperInvite } from './reaper-ui.js';
import { reaperArts } from './reaper-data.js';
import { bloodArts, bloodUpgrade } from './blood-data.js';
import { bloodFee } from './blood-state.js';
import { bloodSummary } from './blood-ui.js';
import { assassinArts, assassinUpgrade } from './assassin-data.js';
import { assassinSummary } from './assassin-ui.js';
import { bowArts } from './bow-data.js';
import { bowSummary } from './bow-ui.js';
import { skillTier, tierFrame } from './skill-tiers.js';
import { swordEvolution, swordTree } from './sword-tree.js';
import { bladeDescription, cooldownLabel, routesPanel } from './sword-tree-ui.js';
import { swordPanel } from './sword-ui.js';
import { packPanel, packHint } from './summon-ui.js';
import { basicAttack, jobCombat, jobOwns } from './job-combat.js';
import { missionGuide } from './mission-guide.js';
import { jobIcons } from '../assets/job-icons.js';
import { pointsLeft } from './attributes.js';
import { attributeEditor } from './attribute-ui.js';
import { talentCards } from './talent-ui.js';
import { evolution, contractArts } from './contract-data.js';
import { artKeys, bindingKeys, primarySlot, firstTalentArt, hasTalentArt } from './skill-bar.js';
import { suitArts } from './fashion-power.js';
import { JOBS, selectableJobs, BRANCHES, ART, artTitle, known, equippedArt, prayerSlot, remaining, recharge } from './careers.js';
import { inside } from './physics.js';
import { missionReward } from './routes.js';

function identity(p) {
  if(p.divine) {
    const g=godOf(p);
    return '<div class="vocation" style="--glint:'+g.color+'"><i>神</i><div><strong>請神使 · 首張面具　'+g.name+'</strong><span>'+g.blessing+'</span><span>V 萬神錄 · 6 演神 · 7 化神 · 8 成神 · 9 送神 · O 燒香拜佛</span></div></div>';
  }
  const job=JOBS[p.career.job],spec=ART[job.skill] || {name:'無主動技能',desc:'職業技能欄留空',color:'#a7c8da'};
  return '<div class="vocation" style="--glint:'+spec.color+'"><i>'+job.mark+'</i><div><strong>'+job.name+
    '　·　'+spec.name+'</strong><span>'+(p.pack?packHint(p):'')+spec.desc+'</span><span>被動　'+job.passive+'</span></div></div>';
}
function choices(s,draft) {
  const p=s.hero,a=p.career;
  return '<div class="routes">'+BRANCHES.map((b,i)=>{
    const active=a.branch===i;
    return '<button data-act="route-'+i+'" aria-pressed="'+active+'"'+(!draft && !inside(p)?' disabled':'')+'>'+
      uiGlyph(['target','shelter','craft'][i],['#ffad8e','#89e8e2','#fada85'][i])+'<b>'+(active?'✓ ':'')+b.name+'</b><span>'+b.perk+'</span><em>'+b.goal+'</em></button>';
  }).join('')+'</div>';
}
const jobPitch=['雙犬出戰','貼身連斬','走射鎖敵','隱身背刺','存血吸血','亡靈軍團','借神之力'];
function jobOptions() {
  const cards=selectableJobs.map((i,index)=>{
    const job=JOBS[i],art=ART[job.skill],medium=i===MEDIUM;
    const skill=medium?'萬神錄':art.name;
    const effect=medium?'確認後隨機取得一張神格面具，首張附 100 香火。':art.desc;
    const kit=medium?'孫悟空、楊戩、哪吒、關羽、刑天 · 共用冷卻 '+godRest.slice(1).join('／')+' 秒，可用香火抵扣':
      'J · '+jobCombat[i].basic.name+' '+jobCombat[i].basic.desc+'<br>'+jobCombat[i].arts.map((key,n)=>artKeys[n]+' '+(ART[key]?.name??'空位')).join('　');
    return '<label class="jobOption" style="--glint:'+(art?.color||'#ffce75')+'">'+
      '<input type="radio" name="job" value="'+i+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+jobIcons[medium?'gdCloud':job.skill]+'"/></svg>'+
      '<span class="jobName">'+job.name+'</span><span class="jobPitch">'+jobPitch[index]+'</span>'+
      '<template><b>'+job.name+' · '+skill+(art?.seconds?' · 冷卻 '+art.seconds+' 秒':'')+'</b><p>'+job.style+'。'+effect+'</p><p>被動 · '+job.passive+'</p>'+kit+'</template></label>';
  }).join('');
  return '<div class="audition"><div class="jobOptions" role="radiogroup" aria-label="自選職業">'+cards+'</div>'+
    '<section class="jobTheatre"><div class="jobScreen"><canvas id="jobStage" width="400" height="205" aria-label="職業戰鬥預覽"></canvas>'+
    '<b id="jobSample"></b><span id="jobHit" role="status"></span></div>'+
    '<div id="jobHands" hidden>'+['J','K','L'].map(k=>'<button type="button" data-try="'+k+'"><kbd>'+k+'</kbd><span></span></button>').join('')+'</div>'+
    '<div class="jobActions"><button id="playJob" type="button">試用職業</button><details id="jobDetail"><summary>詳細技能</summary><div id="jobInfo"></div></details></div>'+
    '<small id="jobAdvice">點選職業即可預覽，確認就職後無法改選。</small></section></div>';
}
export function arrivalPage(s) {
  const p=s.hero,stage=p.career.stage;
  if(stage==='talent') return '<section class="wakePanel"><canvas id="birthPortrait" width="64" height="64"></canvas><div><strong>小叮　·　電梯引導機</strong><p>醒了嗎？先抽一張天賦，我帶你去超市。</p></div></section>'+
    '<details id="birthEdit"><summary>自行配點　<span>還有 '+pointsLeft(p)+' 點</span></summary>'+attributeEditor(p)+'</details>'+
    '<small class="birthChoice">點數可留到就職後。現在加幸運會提高抽到高階天賦的機率。</small>';
  if(stage==='ready') return '<div class="birthGifts">'+talentCards(p)+'</div>'+
    '<div class="tripBrief"><b>第一趟　·　搬一件家具回來</b><p>點小叮頭上的「！」，我在電梯左邊等你。</p></div>'+
    (firstTalentArt(p)?'<small>完成引導後可使用 K · '+ART[firstTalentArt(p)].name+'</small>':'');
  const banner='<div class="steps"><span class="lit">自選職業</span><span class="'+(stage==='route'?'lit':'')+'">選擇分支</span></div>';
  if(stage==='job') return banner+jobOptions()+'<details class="birthRecap"><summary>我的天賦</summary>'+talentCards(p)+'</details>';
  const branch=BRANCHES[p.career.branch];
  return banner+'<div class="routeLead">'+JOBS[p.career.job].name+'　·　先挑一個目標，回艙可以換。</div>'+choices(s,true)+
    (branch?'<div class="tripBrief"><b>本層任務 · '+branch.goal+'</b><p>'+branch.hint+'點任務鍵查看進度，或從「更多」展開。</p></div>':'')+
    '<details class="birthRecap"><summary>職業與天賦</summary>'+identity(p)+talentCards(p)+'</details>';
}
export function routesPage(s) {
  const p=s.hero,a=p.career,m=s.floor.mission,b=BRANCHES[a.branch];
  const first=!a.earned.includes(a.branch),task=missionGuide(s);
  const label=!task?'本層已領取':task.phase==='active'?'進行中':task.phase!=='claim'?task.label:first?'抽取成長天賦':'領取經驗';
  return '<div class="entry missionCard"><div><b>'+b.name+' · '+b.goal+'　'+m.counts[a.branch]+' / '+b.quota+'</b>'+
    (task?'<span>'+task.hint+'</span><em>本層獎勵　'+missionReward(p)+(first?'、成長天賦 × 1':'')+'</em>':'<span>下一層會有新任務。</span>')+
    '</div><button class="do" data-act="reward"'+(task?.phase==='claim'?'':' disabled')+'>'+label+'</button></div>'+
    identity(p)+'<h2>玩法分支　·　'+(inside(p)?'可更換':'回電梯可更換')+'</h2>'+choices(s,false)+
    '<p>只累計目前分支的目標。每層可領一次，首次完成各分支可額外抽天賦。換樓前記得領取。</p>'+
    '<h2>天賦抽獎結果　·　'+p.traits.length+' 項</h2>'+talentCards(p);
}
export function artsPage(p,selected) {
  const order=[primarySlot,...artKeys.keys()];
  const slots=bindingKeys.map((_,i)=>equippedArt(p,i));
  const basic=basicAttack(p);
  const tiered=p.legion || p.blood || p.assassin || p.bow || p.swordplay || p.pack,t=skillTier(p,selected);
  const basicRow='<div class="entry"><div><b style="color:'+basic.color+'">本職普攻 · '+basic.name+'</b><span>'+basic.desc+' 射程 '+basic.range+'</span></div>'+
    '<button class="do" data-act="jobDefaults">套用本職預設</button></div>';
  const loadout=reaperInvite(p)+'<div class="loadout">'+order.map(i=>{
    const key=slots[i];
    if(i===primarySlot && !key) return '<button disabled style="--glint:'+basic.color+'">'+artGlyph('basic',basic.name,basic.color)+'<kbd>J</kbd>'+basic.name+'</button>';
    if(prayerSlot(p,i))return '<button disabled style="--glint:#ffd386">'+artGlyph('prayer',prayerName,'#ffd386')+'<kbd>O</kbd>'+prayerName+'</button>';
    const spec=ART[key]&&{...ART[key],name:artTitle(p,key)};
    return '<button data-act="clearArt-'+i+'" style="--glint:'+(spec?.color||'#91aabc')+'" '+
      (spec?'aria-label="卸下 '+bindingKeys[i]+' 的'+spec.name+'"':'disabled')+'>'+artGlyph(key,spec?.name,spec?.color)+'<kbd>'+bindingKeys[i]+'</kbd>'+
      (spec?spec.name+' ×':'空位')+'</button>';
  }).join('')+'</div>';
  const help='<details class="visualNotes" data-skill-fold="bind"><summary>配置與交換規則</summary><p>展開技能卡，點按鍵配置，已裝備的技能會和目標欄位交換。點上方欄位卸下。J 預設長按普攻，換招後按一次施放一次，卸下後恢復普攻。「套用本職預設」會移除目前的欄位配置（包含套裝覆蓋），不會失去技能。穿齊指定套裝可用專屬技能，拆套恢復原欄位。換裝和替換都保留冷卻。</p></details>';
  function artRow(key,shared=false) {
    let spec=ART[key];
    if(!known(p,key)) {
      const locked=t>skillTier(p);
      return '<details class="artCard pendingArt" data-skill-fold="a-'+key+'"><summary>'+artGlyph(key,spec.name,spec.color)+'<b>'+spec.name+'</b><small>'+(locked?'未開放':'未習得')+'</small></summary><p>'+spec.desc+'</p></details>';
    }
    const upgrade=p.swordplay?swordEvolution(p,key):evolution(p,key);
    spec={...spec,name:artTitle(p,key),desc:(p.blood && bloodUpgrade(p,key) && spec.desc+bloodUpgrade(p,key).desc) || (p.assassin && assassinUpgrade(p,key)?.desc) || bladeDescription(p,key,key==='trio' && p.bow?.sp.nineShot?'集中射出九箭。':spec.desc)+(upgrade?' '+upgrade.desc:'')};
    const sec=cooldownLabel(p,key,remaining(p,key));
    const buttons=order.map(n=>{
      const c=bindingKeys[n];
      return '<button class="do" data-act="equip-'+n+'-'+key+'" aria-label="'+spec.name+' 裝備到 '+c+'"'+
      (slots[n]===key?' disabled':'')+'>'+c+'</button>';
    }).join('');
    const source=Object.hasOwn(suitArts,key)?'套裝':hasTalentArt(p,key)?'天賦':jobOwns(p,key)?'職業':'已學';
    const price=(spec.price<0?'全部血池 · ':spec.price?'血池 '+bloodFee(p,spec.price)+' · ':'')+(spec.intent?'殺意 '+spec.intent+' · ':'')+
      (!p.swordplay&&spec.mp&&spec.kind?'耗魔 '+spec.mp+(spec.kind==='開關'?'/秒':'')+' · ':'');
    const at=slots.indexOf(key);
    return '<details class="artCard" draggable="true" data-skill-fold="a-'+key+'" style="--glint:'+spec.color+'"><summary>'+
      artGlyph(key,spec.name,spec.color)+'<div><b>'+(tiered && !shared?'':source+' · ')+spec.name+'</b><small>'+price+
      (sec?'剩 '+sec+' 秒':'冷卻 '+Number(recharge(p,key).toFixed(2))+' 秒')+'</small></div>'+
      (at<0?'<strong>配鍵</strong>':'<kbd>'+bindingKeys[at]+'</kbd>')+'</summary>'+
      '<p>'+spec.desc+'</p><div class="artBind"><span>裝備到</span>'+buttons+'</div></details>';
  }
  const available=Object.keys(ART).filter(k=>known(p,k));
  if(p.divine) {
    const g=godOf(p);
    if(p.divine.form) return maskBook(p)+'<h2>降神技能</h2>'+g.arts.map((k,i)=>'<div class="entry"><div><b>'+artGlyph(k,ART[k].name,ART[k].color)+'KLUIO'[i]+' · '+ART[k].name+'</b><span>'+ART[k].desc+'</span></div></div>').join('');
    const mortalHelp=prayerSlot(p,4)?'':'<p>卸下 O 的自訂技能，可恢復「'+prayerName+'」。</p>';
    return maskBook(p)+basicRow+loadout+mortalHelp+help+available.filter(k=>!divineArts[k] || divineArts[k].god===g.id).map(k=>artRow(k)).join('');
  }
  if(!tiered) return basicRow+loadout+help+available.map(k=>artRow(k)).join('');
  // 進化技沿用原招式的頁次與鍵位。天賦、時裝與舊角色保留的技能不受分頁限制。
  const tree=p.legion?reaperArts:p.blood?bloodArts:p.assassin?assassinArts:p.bow?bowArts:p.swordplay?swordTree:contractArts;
  const keys=t?Object.keys(tree).filter(k=>tree[k].tier===t && (!p.swordplay || tree[k].art)):jobCombat[p.career.job].arts.filter(Boolean);
  const shared=available.filter(k=>!jobOwns(p,k) && !tree[k]);
  return tierFrame(p,t,loadout+(p.legion?reaperSummary(p):p.blood?bloodSummary(p):p.assassin?assassinSummary(p):p.bow?bowSummary(p):p.swordplay?routesPanel(p,t):'')+
    '<div class="tierArts">'+keys.map(k=>artRow(k)).join('')+'</div>'+
    (shared.length?'<details class="skillHelp" data-skill-fold="shared"><summary>共用技能 · 天賦與套裝（'+shared.length+'）</summary>'+
      shared.map(k=>artRow(k,true)).join('')+'</details>':'')+
    '<details class="skillHelp" data-skill-fold="help"><summary>普攻與按鍵設定 · 本職預設</summary>'+basicRow+help+'</details>'+
    swordPanel(p)+packPanel(p,t));
}
