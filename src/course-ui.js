import { errandLines } from './errand-data.js';
import { guideName, guideMeet, guideFarewell, guideNudge } from './guide-talk.js';
import { currentTask } from './course-drills.js';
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

const guideFace=tone=>'<span class="storyPortrait" data-tone="'+tone+'" aria-hidden="true"><span class="storyAntenna"></span><span class="storyFace"><i></i><i></i><b></b></span></span>';
const guideSpeech=(line,tone)=>'<div class="talkLine">'+guideFace(tone)+'<div><b>'+guideName+' · 引導機</b><p class="talkText" aria-live="polite">'+line+'</p></div></div>';
const noteBook=(step,extra='')=>'<details class="talkBook"><summary>隨身筆記 · '+step.title+'</summary><p>'+step.text+'</p>'+extra+'</details>';

export function coursePage(s,unit,step,feedback='',phase='') {
  if(phase==='offer' || phase==='finish') {
    const n=unit.n,[title,line,goal,end]=errandLines[n],offer=phase==='offer';
    const action=offer?'接下任務':'交付任務';
    const note=offer?goal:'已完成 · '+title;
    return guideSpeech(offer?line:end??guideFarewell[n],offer?'listen':'happy')+
      '<p class="errandGoal">'+note+'</p><div class="talkOptions">'+
      studyButton(phase+'-'+n,action,'studyGo')+studyButton('later','等我一下。')+'</div>';
  }
  const pending=pendingLesson(s.hero,unit);
  if(unit.n===1) return '<section class="studyCard">'+unit.steps.map(t=>'<strong>'+t.title+'</strong><p>'+t.text+'</p>').join('')+'</section>';
  const returning=step && s.hero.drillSteps?.[step.id];
  const nav=pending || !step?'':'<div class="studyRail">'+unit.steps.map(t=>studyButton('step-'+t.id,t.title,t===step?'now':'')).join('')+'</div>';
  if(!step) {
    return guideSpeech(guideFarewell[unit.n],'happy')+
      '<div class="talkOptions">'+studyButton('exit',unit.n===10?'星野，我們下一站見！':'走吧，小叮。','studyGo')+'</div>'+
      '<details class="talkBook"><summary>重溫這段旅程</summary><div class="studyRail">'+unit.steps.map(t=>studyButton('step-'+t.id,t.title)).join('')+'</div></details>';
  }
  const link=step.demo?'<a class="studyDemo" target="_blank" rel="noopener" href="?training='+step.demo[0].replaceAll('&','&amp;')+'">'+step.demo[1]+' ↗（獨立試演，不存檔）</a>':'';
  const [line,reply]=guideMeet[step.id]??[step.question];
  const response=step.page?(canVisitLesson(s,step)?studyButton('visit-'+step.id,returning?'接著剛才的地方繼續。':reply,'studyGo'):'<p>回到電梯後就能一起動手。</p>'):
    step.choices.map((v,i)=>studyButton('pick-'+step.id+'-'+i,v,i===step.answer?'studyGo':'askGuide')).join('');
  const tone=['escape','deadline','boss','conditions','power'].includes(step.id)?'worried':feedback?'happy':'listen';
  return nav+guideSpeech(returning?'剛才做到一半，我把東西都留在原位了。要接著來嗎？':line,tone)+
    '<div class="talkOptions">'+response+'</div>'+noteBook(step,(feedback?'<p>剛才 · '+feedback+'</p>':'')+link);
}

export function guideAnswer(root,answer) {
  const text=root.querySelector('.talkText');
  text.textContent=answer;
  root.querySelector('.storyPortrait').dataset.tone='listen';
  root.querySelector('.askGuide').hidden=true;
  root.scrollTop=0;
  root.querySelector('.studyGo').focus({preventScroll:true});
}

export function visitTip(root,tip,unit,step,lab) {
  const task=currentTask(lab),op='do-'+step.id+'-'+lab.index;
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
    target.classList.add('studyTarget');
  }
  const side=task.choices;
  const nudge=side?task.question:guideNudge[step.id][lab.index];
  const choices=side?task.choices.map((v,i)=>studyButton(op+'-'+i,v,i===task.answer?'studyGo':'askGuide')).join(''):'';
  tip.hidden=false;
  tip.innerHTML=guideSpeech(nudge,lab.index?'happy':'listen')+
    '<section class="talkOptions">'+choices+'</section><small class="giftNote"></small>';
  const note=tip.querySelector('.giftNote');
  note.textContent=lab.feedback || (lab.kit?'借你用 · '+lab.kit:'');
  note.hidden=!note.textContent;
  tip.scrollTop=0;

  // 只有沒有可操作的原生按鈕時，才補上模擬動作。保留鍵盤與窄螢幕入口。
  const direct=target && target.getClientRects().length && !target.closest('[inert]');
  if(!direct && !side) tip.querySelector('section').innerHTML=studyButton(op,task.label,'studyGo');
  if(direct) {
    const prompt=document.createElement('small');
    prompt.className='talkTarget';
    prompt.textContent='▸ '+task.label;
    tip.querySelector('section').append(prompt);
  }
  if(hint) hint.scrollIntoView({block:'nearest'});
  (direct?target:tip.querySelector('.studyGo'))?.focus({preventScroll:true});
}
