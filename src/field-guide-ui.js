import { lessons, lessonFor, lessonDone, nextLesson, lessonAvailable } from './field-guide.js';

// 唯一資料來源是功能教學清單；這裡不寫入進度或改動玩法。
export function fieldGuidePage(s) {
  const next=nextLesson(s),done=s.hero.lessons?.length??0;
  return '<div class="fieldIntro"><b>電梯輔助系統 · 生存指南 '+done+' / '+lessons.length+'</b><p>先了解各項功能再選擇適合你的玩法。這些課程不消耗任何資源，可隨時返回，不限制探索或撤離。</p>'+
    (next?'<button class="do fieldNext" data-act="lesson-open-'+next.id+'">下一項：'+next.title+' →</button>':done<lessons.length?'<p>目前先返回安全區域，再繼續未完成的指引。</p>':'')+'</div>'+
    lessons.map(item=>'<div class="entry fieldLesson"><div><b>'+(lessonDone(s.hero,item.id)?'✓ ':'')+item.title+'</b><span>'+item.hint+'</span></div>'+
      '<button class="do" data-act="lesson-open-'+item.id+'"'+(lessonAvailable(s,item.id)?'':' disabled')+'>'+
      (lessonAvailable(s,item.id)?'前往':'回電梯')+'</button></div>').join('');
}
export function showLessonTip(s,page) {
  const panel=document.getElementById('featureTip'),item=lessonFor(page);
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
