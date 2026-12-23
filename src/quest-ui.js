import { townPerson } from '../assets/haven.js';
import { errandStories, errandPay } from './errand-data.js';
import { canTrackChapter, fieldErrand } from './errand.js';
import { floorCourses } from './course-data.js';
import { pendingLesson, canStudy } from './course-progress.js';

const questButton=(cmd,text,main=false)=>'<button type="button" class="do'+(main?' studyGo':'')+'" data-act="quest-'+cmd+'">'+text+'</button>';
const carriedNotes={parcel:'已打包',food:'罐頭',water:'飲用水',note:'家書',parts:'維修箱',herbs:'藥草和水',mix:'解毒劑',crop:'種苗籃',soup:'胡蘿蔔湯',violet:'紫色樣本',amber:'琥珀樣本',signal:'接收器',photo:'合照',found:'已找到隊員',safe:'護送成功',skill:'已施放技能',kill:'已擊破獵物'};
export function questPanel(s,plan) {
  const {unit,phase}=plan,n=unit.n,p=s.hero,r=p.quests?.[n],story=errandStories[n];
  const offer=phase==='offer',finish=phase==='finish',log=!offer && !finish;
  const face=n===1?'<span class="storyPortrait" aria-hidden="true"><span class="storyAntenna"></span><span class="storyFace"><i></i><i></i><b></b></span></span>':
    '<canvas class="questFace" width="76" height="76" aria-hidden="true"></canvas>';
  const remembered=(n===3 && r?.marks.includes('note')?'這封信是哥哥寫給我的！他說會在高塔等我。':
    n===8 && r?.marks.includes('photo')?'照片裡的人戴著公會徽章。':
    n===10 && p.quests?.[3]?.marks.includes('note')?'小禾讀完了哥哥的信。':'');
  const line=offer || log && !r?.done?story.ask:remembered+story.end;
  const intro='<div class="talkLine">'+face+'<div><b>'+story.name+' · '+story.role+'</b><p class="talkText">'+line+'</p></div></div>';
  const pay='電梯幣 × '+errandPay(n,r)+(n===10?' ＋ 公會介紹信':'');
  if(!log) return intro+'<p class="errandGoal">'+(offer?story.goal+'　報酬 · ': '交付後獲得 · ')+pay+'</p>'+
    '<div class="talkOptions">'+questButton(phase+'-'+n,offer?'接下任務':'交付任務',true)+
    (offer && n===3?questButton('letter-3','也幫你找家書（另加 2 幣）'):'')+questButton('close','等我一下')+'</div>';
  const active=!!r && !r.done,q=fieldErrand(s);
  const status=r?.done?'已交付':active?'進行中':!pendingLesson(p,unit)?'已完成舊教學':n>s.floor.n?'尚未抵達':'未接取';
  const record=r?.marks.map(k=>carriedNotes[k]).filter(Boolean).join('、');
  const side=r?.marks.includes('letter')?'<p>支線 · '+(r.marks.includes('note')?'已找回家書':r.done?'未取信':'水箱右方的舊信箱裡有家書。可以直接交主線。')+'</p>':'';
  const extra=r?.marks.includes('photo')?'<p>隱藏任務 · 診所的合照已找回</p>':'';
  const pass=n===10 && r?.done?'<p>公會介紹信 · '+(r.marks.includes('registered')?'星野已收下':'在安全層進入公會塔一樓找星野登記')+'</p>':'';
  const nav=errandStories.slice(1).map((v,i)=>questButton('log-'+(i+1),(p.quests?.[i+1]?.done?'✓ ':p.commission===i+1?'◆ ':'')+(i+1)+'F',i+1===n)).join('');
  const track=canTrackChapter(s,n) && q?.n!==n?questButton('track-'+n,'在本層尋找'+story.name):'';
  return '<nav class="questTabs" aria-label="章節">'+nav+'</nav>'+intro+
    '<div class="questLog"><b>'+status+' · '+pay+'</b><p>'+story.goal+'</p>'+
    (active && q?.n===n?'<strong>下一步　'+q.text+'</strong>':'')+
    (record?'<p>行動紀錄 · '+record+'</p>':'')+side+extra+pass+track+'</div>'+
    '<details class="talkBook"><summary>生存筆記 · '+unit.title+'</summary>'+
    unit.steps.map(t=>'<b>'+t.title+'</b><p>'+t.text+'</p>'+(t.demo?'<a href="?training='+t.demo[0]+'" target="_blank" rel="noopener">'+t.demo[1]+'（獨立試玩）</a>':'')).join('')+'</details>';
}
export function paintQuestFace(root,n) {
  const el=root.querySelector('.questFace'),a=errandStories[n];
  if(el) townPerson(el.getContext('2d'),38,70,1,a,a.look,0,1);
}
export function questTip(tip,q,page) {
  if(!q?.page || q.page!==page) return;
  const verbs={bench:'製作工作台',expand:'擴建艙房',mix:'替白露調藥',plot:'開墾土地',plant:'播種胡蘿蔔',stove:'解鎖壁爐',fire:'添柴生火',soup:'替阿穗煮湯',parcel:'打包交件',wear:'核對星紋',read:'記錄紋路',map:'記錄訊號',radar:'研發偵測器'};
  const info=({parcel:'任務袋和自己的補給分開，不會用到原本的罐頭和水。',read:'兩項來源天賦都會消失。記錄即可，無須融合或消耗結晶。',map:'記下訊號，確認出口與崩塌時間後再回去找遠舟。',wear:'武器只能穿一件。原有裝備會留在背包。',mix:'任務包提供材料。成品封好交件，自己的藥劑會保留。',soup:'任務包提供食材。成品交給阿穗，會用一次爐火。'})[q.id]??'使用委託附的材料，建設和作物會留在電梯。';
  tip.hidden=false;
  tip.innerHTML='<div><strong>'+errandStories[q.n].name+' · '+q.label+'</strong><p>'+info+'</p></div>'+
    questButton('work-'+q.n+'-'+q.id,verbs[q.id],true);
}

export function courseIndex(s) {
  if(!canStudy(s)) return '';
  const p=s.hero;
  const rows=floorCourses.map(unit=>{
    const n=unit.n,st=p.quests?.[n];
    const status=st?.done?'✓':p.commission===n?'進行中':!pendingLesson(p,unit)?'舊紀錄':s.floor.n>=n?'查看':'預覽';
    return '<button class="do'+(s.floor.n===n?' now':'')+'" type="button" data-act="study-unit-'+n+'"><b>'+n+'F</b><span>'+
      errandStories[n].title+'</span><em>'+status+'</em></button>';
  }).join('');
  return '<section class="studyIndex"><details open><summary>任務日誌與生存筆記　'+
    floorCourses.filter(u=>p.quests?.[u.n]?.done || !pendingLesson(p,u)).length+' / 10</summary><nav>'+rows+'</nav></details></section>';
}
