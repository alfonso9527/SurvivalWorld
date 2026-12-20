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
export function fieldGuidePage(s) {
  const next=nextLesson(s),done=s.hero.lessons?.length??0;
  return fieldReview(s)+'<div class="fieldIntro"><b>電梯輔助系統 · 生存指南 '+done+' / '+lessons.length+'</b><p>先了解各項功能再選擇適合你的玩法。這些課程不消耗任何資源，可隨時返回，不限制探索或撤離。</p>'+
    (next?'<button class="do fieldNext" data-act="lesson-open-'+next.id+'">下一項：'+next.title+' →</button>':done<lessons.length?'<p>目前先返回安全區域，再繼續未完成的指引。</p>':'')+'</div>'+
    lessons.map(item=>'<div class="entry fieldLesson"><div><b>'+(lessonDone(s.hero,item.id)?'✓ ':'')+item.title+'</b><span>'+item.hint+'</span></div>'+
      '<button class="do" data-act="lesson-open-'+item.id+'"'+(lessonAvailable(s,item.id)?'':' disabled')+'>'+
      (lessonAvailable(s,item.id)?'前往':'回電梯')+'</button></div>').join('');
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
