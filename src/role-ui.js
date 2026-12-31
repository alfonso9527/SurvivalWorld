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
      '<b>'+(active?'✓ ':'')+b.name+'</b><span>'+b.perk+'</span><em>'+b.goal+'</em></button>';
  }).join('')+'</div>';
}
function jobOptions() {
  return '<div class="jobOptions" role="radiogroup" aria-label="自選職業">'+selectableJobs.map(i=>{
    const job=JOBS[i],art=ART[job.skill];
    if(i===MEDIUM) return '<label class="jobOption godJob" style="--glint:#ffce75"><input type="radio" name="job" value="'+i+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+jobIcons.gdCloud+'"/></svg>'+
      '<span class="jobName">'+job.name+'</span><span class="jobSkill"><b>萬神錄</b> · 不升級</span><span class="jobBrief">'+job.style+'</span>'+
      '<span class="jobEffect">確認後隨機取得一張神格面具，首張附 100 香火。</span><span class="jobPassive">'+job.passive+'</span><span class="jobKit">孫悟空、楊戩、哪吒、關羽、刑天　·　共用冷卻 '+godRest.slice(1).join('／')+' 秒，可用香火抵扣</span></label>';
    const icon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(jobIcons[job.skill]||'')+'"/></svg>';
    return '<label class="jobOption" style="--glint:'+(art?.color||'#ced7ed')+'">'+
      '<input type="radio" name="job" value="'+i+'">'+icon+
      '<span class="jobName">'+job.name+'</span><span class="jobSkill">'+
      (art?'<b>'+art.name+'</b>'+(art.seconds?' · 冷卻 '+art.seconds+' 秒':' · 隨時開啟'):'無主動技能')+'</span>'+
      '<span class="jobBrief">'+job.style+'</span>'+
      (art?'<span class="jobEffect">'+art.desc+'</span>':'')+
      '<span class="jobPassive">被動 · '+job.passive+'</span>'+
      '<span class="jobKit"><b>J · '+jobCombat[i].basic.name+'</b> '+jobCombat[i].basic.desc+'<br>'+jobCombat[i].arts.map((key,n)=>artKeys[n]+' '+(ART[key]?.name??'空位')).join('　')+'</span></label>';
  }).join('')+'</div>';
}
export function arrivalPage(s) {
  const p=s.hero,stage=p.career.stage;
  if(stage==='talent') return attributeEditor(p);
  if(stage==='ready') return '<div class="tripBrief"><b>第一趟　·　搬一件家具回來</b>'+
    '<p>跟著閃爍的金色圖示操作。搬運時沒有怪物。交貨後擊倒練習怪，關好門就能點「換樓」或按 R 出發，不用等倒數。</p>'+
    '<p>抵達下一層後自選職業與分支，之後的樓層才需要等最低停留時間結束。</p></div>'+
    '<h2>已獲得 '+p.traits.length+' 項天賦，立即生效</h2>'+talentCards(p)+
    (firstTalentArt(p)?'<p>完成引導後可使用 K · '+ART[firstTalentArt(p)].name+'　'+ART[firstTalentArt(p)].desc+'</p>':'<p>本次天賦沒有主動技能，K 欄留空。</p>');
  const banner='<div class="steps"><span class="lit">自選職業</span><span class="'+(stage==='route'?'lit':'')+'">選擇分支</span></div>';
  if(stage==='job') return banner+
    '<p class="jobIntro">從 '+selectableJobs.length+' 個職業中選一個。確認前可改選，日後可更換玩法分支。</p>'+
    jobOptions()+'<h2>目前天賦</h2>'+talentCards(p);
  const branch=BRANCHES[p.career.branch];
  return banner+identity(p)+'<h2>選擇玩法分支</h2>'+choices(s,true)+
    (branch?'<div class="tripBrief"><b>本層任務 · '+branch.goal+'</b><p>'+branch.hint+'點右上任務鍵查看進度。</p></div>':'')+
    '<p>J 預設為本職普攻，六鍵都能配置技能。天賦、時裝技能可從技能頁替換。點「天賦」可領試玩補給。回電梯可換分支，每層可領一份任務獎勵。</p>'+talentCards(p);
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
    if(i===primarySlot && !key) return '<button disabled style="--glint:'+basic.color+'"><kbd>J</kbd>'+basic.name+'</button>';
    if(prayerSlot(p,i))return '<button disabled style="--glint:#ffd386"><kbd>O</kbd>'+prayerName+'</button>';
    const spec=ART[key]&&{...ART[key],name:artTitle(p,key)};
    return '<button data-act="clearArt-'+i+'" style="--glint:'+(spec?.color||'#91aabc')+'" '+
      (spec?'aria-label="卸下 '+bindingKeys[i]+' 的'+spec.name+'"':'disabled')+'><kbd>'+bindingKeys[i]+'</kbd>'+
      (spec?spec.name+' ×':'空位')+'</button>';
  }).join('')+'</div>';
  const help='<p>點技能旁的按鍵配置，已裝備的技能會和目標欄位交換。點上方欄位卸下。J 預設長按普攻，換招後按一次施放一次，卸下後恢復普攻。「套用本職預設」會移除目前的欄位配置（包含套裝覆蓋），不會失去技能。穿齊指定套裝可用專屬技能，拆套恢復原欄位。換裝和替換都保留冷卻。</p>';
  function artRow(key,shared=false) {
    let spec=ART[key];
    if(!known(p,key)) {
      const locked=t>skillTier(p);
      return '<div class="entry pendingArt"><div><b>'+spec.name+'</b><span>'+spec.desc+'</span></div><small>'+(locked?'未開放':'未習得')+'</small></div>';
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
    return '<div class="entry art"><div><b style="color:'+spec.color+'">'+(tiered && !shared?'':source+' · ')+spec.name+'</b>　'+
      (sec?'剩 '+sec+' 秒':Number(recharge(p,key).toFixed(2))+' 秒')+'<span>'+(spec.price<0?'全部血池 · ':spec.price?'血池 '+bloodFee(p,spec.price)+' · ':'')+(spec.intent?'殺意 '+spec.intent+' · ':'')+(!p.swordplay&&spec.mp&&spec.kind?'耗魔 '+spec.mp+(spec.kind==='開關'?'/秒':'')+' · ':'')+spec.desc+'</span></div>'+
      '<div class="quick">'+buttons+'</div></div>';
  }
  const available=Object.keys(ART).filter(k=>known(p,k));
  if(p.divine) {
    const g=godOf(p);
    if(p.divine.form) return maskBook(p)+'<h2>降神技能</h2>'+g.arts.map((k,i)=>'<div class="entry"><div><b>'+'KLUIO'[i]+' · '+ART[k].name+'</b><span>'+ART[k].desc+'</span></div></div>').join('');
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
