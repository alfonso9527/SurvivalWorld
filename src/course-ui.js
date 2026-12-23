import { currentTask, drillCount } from './course-drills.js';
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
  const nav=unit.n===1?'':pendingLesson(s.hero,unit)?
    unit.steps.map((t,i)=>'<span class="'+(t===step?'now':done(t)?'past':'')+'">'+(done(t)?'✓':i+1)+'</span>').join(''):
    unit.steps.map(t=>studyButton('step-'+t.id,'✓ '+t.title,t===step?'now':'')).join('');
  const title='<div class="studyHead"><b>'+floorCode(unit.n)+'　'+unit.title+'</b><span>'+count+' / '+unit.steps.length+'</span></div>';
  let body='';
  if(unit.n===1) body=unit.steps.map(t=>'<strong>'+t.title+'</strong><p>'+t.text+'</p>').join('');
  else if(step) {
    const practice=step.page?(canVisitLesson(s,step)?studyButton('visit-'+step.id,'開始練習　›','studyGo'):'<p>回到電梯後可開啟建造畫面。</p>'):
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
    '<p class="studyFoot">每次只練一個動作。教材由電梯提供，練習物資與成果不會帶回，也不會扣除你的庫存。</p>';
}

export function visitTip(root,tip,unit,step,lab) {
  const task=currentTask(lab),op='do-'+step.id+'-'+lab.index;
  const label=task.question||task.label;
  const controls=task.choices?task.choices.map((v,i)=>studyButton(op+'-'+i,v)).join(''):
    studyButton(op,task.label,'studyGo');
  tip.hidden=false;
  tip.innerHTML='<div><strong>'+floorCode(unit.n)+' · '+step.title+'　'+(lab.index+1)+' / '+drillCount(step.id)+'</strong>'+
    '<p>'+(lab.feedback?'✓ '+lab.feedback:lab.kit?'已提供 '+lab.kit:'依畫面線索作答')+'</p>'+
    (task.question?'<b>'+label+'</b>':'')+'</div><section>'+controls+'</section>';
  tip.scrollTop=0;
  const target=task.cmd && root.querySelector('button[data-act="'+task.cmd+'"]:enabled');
  const hint=target || (step.target && root.querySelector(step.target));
  for(const item of root.querySelectorAll('button,input,select,textarea')) item.disabled=item!==target;
  for(const item of root.querySelectorAll('a,canvas,[tabindex],summary')) {
    if(item!==target && !item.contains(target)) item.inert=true;
  }
  if(target) {
    for(let node=target.parentElement;node && node!==root;node=node.parentElement) if(node.tagName==='DETAILS') node.open=true;
    target.dataset.act='study-'+op;
    target.removeAttribute('data-movable');
  }
  if(hint) {
    hint.classList.add('studyTarget');
    hint.scrollIntoView({block:'nearest'});
  }
  tip.querySelector('button')?.focus({preventScroll:true});
}
