import { uiGlyph } from '../assets/interface-icons.js';
import { clinicUsed } from './clinic-kit.js';
import { lessonRoute } from './lesson-route.js';
import { combatLesson } from './lesson-combat.js';
import { noteAction } from './quest-notes.js';
import { witnessLine } from './quest-lines.js';
import { specimenPair, signalMap } from './quest-puzzles.js';
import { questHas, commissionPack } from './quest-record.js';
import { townPerson } from '../assets/haven.js';
import { errandStories, errandPay } from './errand-data.js';
import { canTrackChapter, fieldErrand, workTarget } from './errand.js';
import { floorCourses } from './course-data.js';
import { pendingLesson, canStudy } from './course-progress.js';

const questButton=(cmd,text,main=false)=>'<button type="button" class="do'+(main?' studyGo':'')+'" data-act="quest-'+cmd+'">'+text+'</button>';
const carriedNotes={bench:'工作台',expand:'擴建艙房',plot:'開墾土地',plant:'播種',stove:'解鎖壁爐',fire:'添柴',read:'比對融合',radar:'啟用偵測',pin:'定位訊號',map:'校準天線',wear:'佩劍',parcel:'已打包',food:'罐頭',water:'飲用水',note:'家書',parts:'維修箱',herbs:'藥草和水',mix:'解毒劑',crop:'種苗籃',soup:'胡蘿蔔湯',violet:'紫色樣本',amber:'琥珀樣本',signal:'接收器',photo:'合照',found:'已找到隊員',safe:'護送成功',skill:'已施放技能',kill:'已擊破獵物'};
function notebook(s,unit,focus) {
  const n=unit.n;
  const steps=unit.steps.map(t=>{
    const move=noteAction(s,t);
    const choices=t.choices?'<p>小叮　「'+t.question+'」</p><div class="talkOptions">'+
      t.choices.map((v,i)=>questButton('reply-'+n+'-'+t.id+'-'+i,v)).join('')+
      '</div><p role="status"></p>':'';
    const brief=!!move;
    const body='<p>'+t.text+'</p>';
    return '<details class="fieldNote"'+(focus===t.id?' open':'')+'><summary>'+t.title+'</summary>'+(brief?'':body)+
      (move?'<p class="tryLine">'+(brief?move.line.split('。')[0]:move.line)+'</p>'+(move.page?questButton('try-'+n+'-'+t.id,'跟著做　›'):''):choices)+
      (brief?'<details><summary>完整說明</summary><p>'+move.line+'</p>'+body+'</details>':'')+
      (t.demo?'<a href="?training='+t.demo[0]+'" target="_blank" rel="noopener">'+t.demo[1]+'（獨立試玩）</a>':'')+'</details>';
  }).join('');
  return '<section class="talkBook"><b>生存筆記 · '+unit.title+'</b>'+steps+'</section>';
}
const errandGlyphs={open:'door',haul:'build',practice:'wave',close:'home',skill:'arts',kill:'target',food:'food',water:'water',parcel:'inventory',
  parts:'inventory',bench:'craft',expand:'build',herbs:'plant',mix:'heal',crop:'farm',plot:'craft',plant:'plant',stove:'home',fire:'fire',soup:'kitchen',
  violet:'talents',amber:'talents',pair:'pair',read:'search',signal:'signal',radar:'target',pin:'map',map:'signal',blade:'wave',wear:'gear',found:'character',safe:'home',handin:'handin'};
const chapterGlyphs=['','build','wave','water','craft','heal','farm','pair','signal','gear','character'];
function routePanel(s,n) {
  const steps=lessonRoute(s,n),next=steps.find(t=>!t.done);
  return '<ol class="lessonRoute" aria-label="實作步驟">'+steps.map((t,i)=>
    '<li'+(t.done?' class="checked"':t===next?' aria-current="step"':'')+'><b>'+(t.done?'✓':i+1)+'</b>'+uiGlyph(errandGlyphs[t.id],t.id==='violet'?'#daabff':t.id==='amber'?'#ffca6a':'currentColor')+'<span>'+t.name+'</span></li>').join('')+'</ol>';
}
export function questPanel(s,plan) {
  const {unit,phase}=plan,n=unit.n,p=s.hero,r=p.quests?.[n],story=errandStories[n];
  const offer=phase==='offer',log=!offer && phase!=='finish';
  const face=n===1?'<span class="storyPortrait" aria-hidden="true"><span class="storyAntenna"></span><span class="storyFace"><i></i><i></i><b></b></span></span>':
    '<canvas class="questFace" width="76" height="76" aria-hidden="true"></canvas>';
  const remembered=(n===3 && r?.marks.includes('note')?'這封信是哥哥寫給我的！他說會在高塔等我。':
    n===8 && r?.marks.includes('photo')?'照片裡的人戴著公會徽章。':
    n===10 && p.quests?.[3]?.marks.includes('note')?'小禾讀完了哥哥的信。':'');
  const talking=['chat','clue','after'].includes(phase);
  const q=fieldErrand(s),sideChoice=n===3 && r && !r.done && !r.marks.includes('legacy') && !r.marks.includes('note')?
    (r.marks.includes('letter')?questButton('leave-3','先不找家書了'):questButton('join-3','我也幫你找家書（＋2 幣）')):'';
  const lesson=n===2?combatLesson(p):null;
  const welcome=n===5 && s.home.clinicKit?'手一直在抖，沒辦法調藥。請從醫療箱帶回藥草和水，回艙調一劑給我。清潔設備之前已經送到你的電梯了。':story.brief??story.ask;
  const line=talking?witnessLine(s,n,phase,q):offer || log && !r?.done?welcome:remembered+(story.goodbye??story.end);
  const intro='<div class="talkLine">'+face+'<div><b>'+story.name+' · '+story.role+'</b><p class="talkText">'+line+'</p></div></div>';
  const route=routePanel(s,n);
  const pay='電梯幣 × '+errandPay(n,r)+(n===10?' ＋ 公會介紹信':'');
  const supplies=n===5 && !s.home.clinicKit?'接單即送洗衣機、淋浴間和首次清洗用的水電。空間不足先收納。':'';
  if(talking) {
    const next=phase==='after'?'':q?.n===n?q.text:n===1?'跟著小叮的發光圖示繼續。':'';
    return intro+(next?'<p class="errandGoal">下一步　'+next+'</p>':'')+
      '<div class="talkOptions">'+(phase==='chat'?questButton('clue-'+n,'再給我一點線索',true):'')+
      (phase==='clue' && q?.page?questButton('help-'+n,'帶我看這個功能',true):'')+
      sideChoice+(n!==1?questButton('book-'+n,'翻開生存筆記'):'')+questButton('close','我知道了')+'</div>';
  }
  const advice=lesson?'<div class="lessonCall"><b>'+lesson.job+' · 起手</b><span>'+lesson.text+'</span></div>':'';
  if(offer && n<=3){
    const icons=[null,['開門','搬運','守門'],['出招','獵物'],['罐頭','飲水','打包']];
    const marks=[null,['door','box','guard'],['skill','target'],['can','drop','bag']];
    const path={door:'M4 21h16M6 21V3h12v18M14 12h1',box:'M3 3h18v18H3zM3 3l18 18M3 21L21 3',guard:'M12 2l9 4v6q0 6-9 10-9-4-9-10V6zM8 12l3 3 5-6',
      skill:'M14 2L4 14h7l-1 8 10-13h-7z',target:'M12 2v5m0 10v5M2 12h5m10 0h5M4 12a8 8 0 1 1 16 0a8 8 0 1 1-16 0',
      can:'M5 3h14v18H5zM5 8h14M5 16h14',drop:'M12 2Q4 12 4 15a8 7 0 1 0 16 0Q20 12 12 2z',bag:'M3 7h18v14H3zM8 7V3h8v4M4 12h16'};
    const strip=icons[n].map((word,i)=>'<span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path[marks[n][i]]+'"/></svg>'+word+'</span>').join('<i>›</i>');
    return intro+'<div class="introStrip">'+strip+'</div><div class="introPay">'+pay+'</div>'+
      '<details class="fieldNote"><summary>完整步驟</summary>'+advice+route+'<p>'+story.goal+'</p></details>'+
      '<div class="talkOptions">'+questButton('offer-'+n,'接下任務',true)+(n===3?questButton('letter-3','加找家書（＋2 幣）'):'')+questButton('close','等我一下')+'</div>';
  }
  if(offer) return intro+route+(supplies?'<p>'+supplies+'</p>':'')+
    '<div class="introPay">'+pay+'</div><details class="fieldNote"><summary>完整步驟</summary>'+advice+'<p>'+story.goal+'</p>'+(story.brief?'<p>'+story.ask+'</p>':'')+'</details>'+
    '<div class="talkOptions">'+questButton('offer-'+n,'接下任務',true)+questButton('close','等我一下')+'</div>';
  if(!log) return intro+'<p class="errandGoal">交付後獲得 · '+pay+'</p>'+
    '<div class="talkOptions">'+questButton(phase+'-'+n,'交付任務',true)+sideChoice+questButton('close','等我一下')+'</div>';
  const details=story.brief || story.goodbye?'<details class="fieldNote"><summary>'+(({1:'帳號、換機與永久死亡',2:'七職戰鬥詳解',3:'小禾的請託',10:'公會與外界導覽'})[n]??'完整對話')+'</summary><p>'+(story.goodbye?story.end:story.ask)+'</p></details>':'';
  const active=!!r && !r.done;
  const status=r?.done?'已交付':active?'進行中':!pendingLesson(p,unit)?'已完成舊教學':n>s.floor.n?'尚未抵達':'未接取';
  const record=r?.marks.map(k=>carriedNotes[k]).filter(Boolean).join('、');
  const side=r?.marks.includes('letter')?'<p>支線 · '+(r.marks.includes('note')?'已找回家書':r.done?'未取信':'水箱右方的舊信箱裡有家書。可以直接交主線。')+'</p>':'';
  const extra=r?.marks.includes('photo')?'<p>隱藏任務 · 診所的合照已找回</p>':'';
  const pass=n===10 && r?.done?'<p>公會介紹信 · '+(r.marks.includes('registered')?'星野已收下':'在安全層進入公會塔一樓找星野登記')+'</p>':'';
  const nav=errandStories.slice(1).map((v,i)=>questButton('log-'+(i+1),(p.quests?.[i+1]?.done?'✓ ':p.commission===i+1?'◆ ':'')+(i+1)+'F',i+1===n)).join('');
  const track=canTrackChapter(s,n) && q?.n!==n?questButton('track-'+n,'在本層尋找'+story.name):'';
  return '<nav class="questTabs" aria-label="章節">'+nav+'</nav>'+intro+
    '<div class="questLog"><b>'+status+' · '+pay+'</b><p>'+story.goal+'</p>'+
    route+(n===5 && r?'<p>衛生課（選做） · '+(s.home.clinicKit?'在電梯生活練習洗衣與淋浴，補給已使用 '+clinicUsed(s.home.clinicKit)+' / 2 次。':'回艙到電梯生活補領設備。')+'</p>':'')+(active && q?.n===n?'<strong>下一步　'+q.text+'</strong>':'')+
    (record?'<p>行動紀錄 · '+record+'</p>':'')+side+extra+pass+track+'</div>'+
    (advice?'<details class="fieldNote"><summary>操作提示</summary>'+advice+'</details>':'')+details+notebook(s,unit,plan.note?.id);
}
export function paintQuestFace(root,n) {
  const el=root.querySelector('.questFace'),a=errandStories[n];
  if(el) townPerson(el.getContext('2d'),38,70,1,a,a.look,0,1);
}
export function questTip(tip,q,page,s) {
  q=workTarget(q);
  if(tip.dataset.quest) {
    delete tip.dataset.quest;
    tip.hidden=true;
  }
  const preview=page==='fusion' && q?.n===7 && questHas(s.hero,'read') && specimenPair(s.hero);
  if(!preview && (!q?.page || q.page!==page)) return;
  tip.hidden=false;tip.dataset.quest='1';
  if(preview) {
    tip.innerHTML='<div><strong>雁博士 · 比對成功</strong><p>'+preview.samples.map(o=>o.label).join(' ＋ ')+' → '+preview.result+
      '</p><p>正式融合會失去兩項原始天賦。本次只比對標本，結晶與個人天賦皆保留。</p></div>'+questButton('return','回到街上',true);
    return;
  }
  if(q.id==='pair' || q.id==='read') {
    const {samples,first}=specimenPair(s.hero);
    tip.innerHTML='<div><strong>雁博士 · '+q.label+'</strong><p>'+(first?'已放入 '+first.label+'。兩份不能相同。':'從採回的兩份樣本選一份。也可在下方預覽自己的融合配方。')+
      ' 不消耗個人天賦或結晶。</p><section>'+samples.filter(o=>o!==first).map(o=>questButton('work-7-'+q.id+'-'+o.key,o.label,true)).join('')+'</section></div>';
    return;
  }
  if(q.id==='pin') {
    const map=signalMap(s.floor);
    tip.innerHTML='<div><strong>遠舟 · '+q.label+'</strong><p>電梯門是起點。對照里程選一處，再到現場校準。</p><section class="signalMap">'+
      map.spots.map(o=>questButton('work-8-pin-'+o.x,o.name+' · '+o.distance)).join('')+'</section></div>';
    return;
  }
  const verbs={bench:'排入配方',expand:'擴建艙房',mix:'替白露調藥',plot:'開墾土地',plant:'播種胡蘿蔔',stove:'解鎖壁爐',fire:'添柴生火',soup:'替阿穗煮湯',parcel:'打包交件',wear:'核對星紋',radar:'研發偵測器'};
  const info=({bench:'用維修箱供料。確認合成後，找空位按 F 放下。',parcel:'任務袋和自己的補給分開，不會用到原本的罐頭和水。',wear:'武器只能穿一件。原有裝備會留在背包。',mix:'任務包供料，保留自己的藥。調好可練習洗衣和淋浴，各送一次水電。',soup:'任務包提供食材。成品交給阿穗，會用一次爐火。'})[q.id]??'使用委託附的材料，建設和作物會留在電梯。';
  const paid=q.id==='fire' && !commissionPack(s,'fire');
  tip.innerHTML='<div><strong>'+errandStories[q.n].name+' · '+q.label+'</strong><p>'+(paid?'贈送的木材已用完。這次使用電梯箱的木材 × 1。':info)+'</p></div>'+
    questButton('work-'+q.n+'-'+q.id,verbs[q.id],true);
}

export function courseIndex(s) {
  if(!canStudy(s)) return '';
  const p=s.hero;
  const rows=floorCourses.map(unit=>{
    const n=unit.n,st=p.quests?.[n];
    const status=st?.done?'✓':p.commission===n?'進行中':!pendingLesson(p,unit)?'舊紀錄':s.floor.n>=n?'查看':'預覽';
    return '<button class="do'+(s.floor.n===n?' now':'')+'" type="button" data-act="study-unit-'+n+'"><b>'+n+'F</b>'+uiGlyph(chapterGlyphs[n])+'<span>'+
      errandStories[n].title+'</span><em>'+status+'</em></button>';
  }).join('');
  return '<section class="studyIndex"><details open><summary>任務日誌與生存筆記　'+
    floorCourses.filter(u=>p.quests?.[u.n]?.done || !pendingLesson(p,u)).length+' / 10</summary><nav>'+rows+'</nav></details></section>';
}
