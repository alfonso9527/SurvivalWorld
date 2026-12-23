import { floorCourses } from './course-data.js';
import { canStudy, canVisitLesson, courseFor, studied, pendingLesson } from './course.js';

const studyButton=(cmd,label,extra='')=>'<button type="button" class="do '+extra+'" data-act="study-'+cmd+'">'+label+'</button>';
const floorCode=n=>String(n).padStart(2,'0')+'F';
export function courseIndex(s) {
  if(!canStudy(s)) return '';
  const n=s.floor.n,p=s.hero,unit=courseFor(n);
  const rows=floorCourses.map(c=>{
    const done=c.steps.filter(t=>studied(p,c,t)).length;
    return studyButton('unit-'+c.n,'<b>'+floorCode(c.n)+'</b><span>'+c.title+'</span><em>'+(done===c.steps.length?'✓':done+' / '+c.steps.length)+'</em>',c.n===n?'now':'');
  }).join('');
  return '<section class="studyIndex">'+(unit?'<div><b>本層教學 · '+unit.title+'</b>'+
    studyButton('unit-'+n,pendingLesson(p,unit)?'接續練習':'重溫本層')+'</div>':'')+
    '<details'+(unit?'':' open')+'><summary>前十層教學　'+floorCourses.filter(c=>!pendingLesson(p,c)).length+' / 10</summary><nav>'+rows+'</nav></details></section>';
}

export function coursePage(s,unit,step,feedback='') {
  const done=t=>studied(s.hero,unit,t);
  const count=unit.steps.filter(done).length;
  const nav=unit.n===1?'':unit.steps.map(t=>studyButton('step-'+t.id,(done(t)?'✓ ':'')+t.title,t===step?'now':'')).join('');
  const title='<div class="studyHead"><b>'+floorCode(unit.n)+'　'+unit.title+'</b><span>'+count+' / '+unit.steps.length+'</span></div>';
  let body='';
  if(unit.n===1) body=unit.steps.map(t=>'<strong>'+t.title+'</strong><p>'+t.text+'</p>').join('');
  else if(step) {
    const practice=step.page?(canVisitLesson(s,step)?studyButton('visit-'+step.id,'前往查看　›','studyGo'):'<p>回到電梯後可開啟建造畫面。</p>'):
      '<strong>'+step.question+'</strong><div class="studyChoices">'+step.choices.map((v,i)=>studyButton('pick-'+step.id+'-'+i,v)).join('')+'</div>';
    const link=step.demo?'<a class="studyDemo" target="_blank" rel="noopener" href="?training='+step.demo[0].replaceAll('&','&amp;')+'">'+step.demo[1]+' ↗（獨立試演，不存檔）</a>':'';
    body='<h2>'+step.title+'</h2><p>'+step.text+'</p>'+practice+link;
  } else {
    const next=courseFor(unit.n+1);
    body='<strong>✓ 本層教學完成</strong><p>'+(next?'下一課 · '+floorCode(next.n)+' '+next.title:'前十層課程到這裡。可在「嚮導」補課或重溫，安全層從 11F 起每十層一次。')+'</p>'+
      studyButton('exit','返回遊戲','studyGo');
  }
  return title+'<div class="studyRail">'+nav+'</div><section class="studyCard">'+
    (feedback?'<div class="studyAnswer" role="status">'+feedback+'</div>':'')+body+'</section>'+
    '<p class="studyFoot">查看功能不必消耗物資。實際購買、製作與配點仍依遊戲規則結算。可隨時回嚮導補課。</p>';
}

export function visitTip(root,tip,unit,step) {
  tip.hidden=false;
  tip.innerHTML='<div><strong>'+floorCode(unit.n)+' · '+step.title+'</strong><p>'+step.text+'</p></div>'+
    studyButton('found-'+step.id,'看過了，下一步','studyGo');
  const target=step.target && root.querySelector(step.target);
  if(target) {
    target.classList.add('studyTarget');
    target.scrollIntoView({block:'nearest'});
  }
}
