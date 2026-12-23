import { guideName, guideReply } from './guide-talk.js';
import { turnStory } from './story.js';

// 原生模態對話支援鍵盤、觸控與焦點隔離；不在畫面模組中推進遊戲邏輯。
export function setupStory(state,onTurn,onOpen,onClose) {
  const dialog=document.getElementById('storyDialog');
  const text=document.getElementById('storyText'),title=document.getElementById('storyTitle');
  const count=document.getElementById('storyCount'),back=document.getElementById('storyBack');
  const next=document.getElementById('storyNext'),reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  let scene=null,started=0,shown=0,full='';
  function render(now) {
    if(!scene) return;
    const length=reduce.matches?full.length:Math.min(full.length,Math.floor((now-started)/23)+shown);
    text.textContent=full.slice(0,Math.max(0,length));
  }
  function show(value) {
    if(!value) return;
    if(scene?.id===value.id && scene.index===value.index && dialog.open) return;
    scene=value;full=value.lines[value.index];started=performance.now();shown=0;
    title.textContent=value.title;
    document.getElementById('storySpeaker').textContent=guideName+' · 引導機';
    dialog.setAttribute('data-tone',value.id==='wake' && !value.index?'worried':'happy');
    back.hidden=value.index===0;
    count.textContent=(value.index+1)+' / '+value.lines.length;
    back.disabled=value.index===0;
    next.textContent=guideReply[value.id]?.[value.index]??'接著呢？';
    text.setAttribute('aria-label',full);
    render(started);
    if(!dialog.open) {onOpen();dialog.showModal();}
    next.focus({preventScroll:true});
  }
  function close() {
    scene=null;
    if(dialog.open) {dialog.close();onClose();}
  }
  function move(direction) {
    if(!dialog.open || !scene) return;
    if(direction===1 && text.textContent!==full) {shown=full.length;render(performance.now());return;}
    if(turnStory(state.hero,scene,direction)) onTurn(scene,direction);
  }
  next.onclick=()=>move(1);
  back.onclick=()=>move(-1);
  dialog.oncancel=e=>e.preventDefault();
  dialog.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.target.id==='storyAccount') return;
    if(e.repeat && ['Space','Enter','ArrowRight','ArrowLeft'].includes(e.code)) {e.preventDefault();return;}
    if(e.code==='Space' && e.target!==back || e.code==='ArrowRight') {e.preventDefault();move(1);}
    else if(e.code==='ArrowLeft') {e.preventDefault();move(-1);}
  });
  return {get open(){return dialog.open;},show,close,render};
}
