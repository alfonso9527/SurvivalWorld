import { nextAction, tracking } from './navigation.js';
import { inside } from './physics.js';
import { missionGuide } from './mission-guide.js';
import { fieldSteps, fieldDone } from './field-progress.js';
import { fieldCoach } from './field-coach.js';
import { fieldSites } from './disaster.js';
import { streetMark } from './street-distance.js';
import { lessons, lessonFor, lessonDone, nextLesson, lessonAvailable } from './field-guide.js';

function fieldReview(s) {
  const done=fieldSteps.filter(step=>fieldDone(s,step.id)),muted=s.hero.fieldTraining?.muted;
  const toggle=muted?'<button class="do" data-act="field-resume">恢復提示</button>':
    done.length<fieldSteps.length?'<button class="do" data-act="field-mute">略過提示</button>':'';
  return '<div class="fieldIntro"><div class="fieldHeading"><b>實地操作 '+done.length+' / '+fieldSteps.length+'</b>'+toggle+
    '</div><details><summary>回看偵測、取樣、入庫與研發</summary>'+
    fieldSteps.map(step=>'<p><b>'+(done.includes(step)?'✓ ':'')+step.name+'</b>　'+step.help+'</p>').join('')+'</details></div>';
}

function panelStep(s,page) {
  const step=fieldCoach(s)?.id;
  if(page==='map' && step==='sample') {
    const site=fieldSites(s.floor)[0];
    return {text:'返回主街，在電梯右方 '+streetMark(site.x)+' 的'+site.name+'站穩後啟動取樣。'};
  }
  if(step!=='research') return null;
  if(page==='home') return {text:'研究資料已入庫。點「家園與導航」旁的「管理」。',action:'tab-shelter'};
  if(page==='shelter') return {text:'點「研發」消耗 1 份研究資料，升級電梯偵測器。',action:'research'};
  return null;
}
// 功能閱讀、實地進度和分支任務分開顯示，釘選不等同完成。
const guideChapters=[
  ['戰鬥準備','M4 3l5 1 10 11-4 4L4 8zM12 20l8-8m-3 5 4 4',['arts','gear','attributes','character']],
  ['探索與補給','M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15',['routes','map','inventory']],
  ['電梯家園','M2 11l10-8 10 8M5 9v12h14V9M10 21v-7h4v7',['home','build','craft']],
  ['天賦與外觀','M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',['talents','fusion','trials','fashion']]
];
export function fieldGuidePage(s) {
  const next=nextLesson(s),done=s.hero.lessons?.length??0,prefs=tracking(s.hero);
  const action=nextAction(s),task=missionGuide(s);
  const go=(page,title,lock=false)=>'<button class="do" data-act="tab-'+page+'"'+(lock?' disabled':'')+'>'+title+'</button>';
  const intro='<div class="guideLead"><div><small>目前建議</small><b>'+action.title+'</b><p>'+action.text+'</p></div>'+
    go(action.page,({map:'看地圖',shelter:'查看研發',farm:'前往收成',routes:'查看任務'})[action.page])+'</div>';
  const branch='<div class="guideTask"><div><b>'+(task?.label??'本層任務已領獎')+'</b><p>'+(task?.hint??'可切換玩法分支')+'</p></div>'+
    '<button class="do" data-act="track-branch" aria-pressed="'+prefs.branch+'">'+(prefs.branch?'取消追蹤':'追蹤')+'</button>'+go('routes','分支')+'</div>';
  const cabin=s.floor.room<0 && inside(s.hero);
  const links='<div class="quick courseList">'+go('farm',cabin?'種植與養殖':'回艙開啟農牧',!cabin)+go('shelter','家園與導航')+go('shop','電梯商店')+'</div>';
  const chapter=([name,path,ids])=>'<details class="guideChapter"><summary><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'+name+
    '<small>'+ids.filter(id=>lessonDone(s.hero,id)).length+' / '+ids.length+'</small></summary>'+
    ids.map(id=>{
      const item=lessonFor(id),open=lessonAvailable(s,id),pinned=prefs.pin===id;
      return '<div class="guideTask"><details><summary>'+(lessonDone(s.hero,id)?'✓ ':'')+item.title+'</summary><p>'+item.hint+'</p></details>'+
        '<button class="do" aria-pressed="'+pinned+'" data-act="track-'+id+'">'+(pinned?'取消釘選':'釘選')+'</button>'+
        '<button class="do" data-act="lesson-open-'+id+'"'+(open?'':' disabled')+'>'+(open?'前往':'回電梯')+'</button></div>';
    }).join('')+'</details>';
  return intro+branch+fieldReview(s)+links+'<div class="guideStudy"><b>已讀生存指南 '+done+' / '+lessons.length+'</b>'+
    (next?'<button class="do" data-act="lesson-open-'+next.id+'">下一項：'+next.title+' →</button>':'')+
    '</div>'+guideChapters.map(chapter).join('')+'<p class="guideFoot">釘選一項功能到追蹤區，僅本次遊玩有效。已讀紀錄與實地操作分開計算。</p>';
}
export function showLessonTip(s,page,fromGuide=false) {
  const panel=document.getElementById('featureTip'),item=lessonFor(page);
  // 從指南主動開啟時，保留原本的閱讀與下一項流程。
  const tip=!fromGuide && panelStep(s,page);
  if(tip) {
    panel.hidden=false;
    panel.innerHTML='<div><strong>實地操作</strong><p>'+tip.text+'</p></div><button class="do" data-act="field-mute">略過</button>';
    if(tip.action) {
      const button=document.querySelector('#content [data-act="'+tip.action+'"]:enabled');
      button?.classList.add('fieldFocus');
      button?.scrollIntoView({block:'nearest'});
    }
    return;
  }
  const visible=item && lessonAvailable(s,page) && !lessonDone(s.hero,page);
  panel.hidden=!visible;
  if(!visible) {panel.replaceChildren();return;}
  panel.innerHTML='<div><strong>電梯輔助系統 · '+item.title+'</strong><p>'+item.hint+'</p></div>'+
    '<button class="do" data-act="lesson-read-'+item.id+'">已了解</button>';
}

export function showLessonCompletion(s) {
  const panel=document.getElementById('featureTip'),next=nextLesson(s);
  panel.hidden=false;
  panel.innerHTML='<div><strong>✓ 已閱讀功能指引</strong><p>'+(next?'下一項：'+next.title:'可返回指南查看剩餘或已閱讀的項目。')+'</p></div>'+
    '<button class="do" data-act="lesson-continue">下一項</button>';
  if(!next) panel.querySelector('button').textContent='返回指南';
}
