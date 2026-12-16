import { inside } from './physics.js';
import { newArrival } from './routes.js';
import { setupEditor } from './editor.js';
import { STEP } from './data.js';
import { start, step, successor } from './game.js';
import { makeView } from './view.js';
import { storage } from './save.js';
import { input, audio } from './controls.js';
import { panel, menuCommand } from './menus.js';
import { hud, el } from './hud.js';

const ui=hud();
const view=makeView(el('screen'));
const sound=audio(el('sound'),el('waves'));
const save=storage(()=>localStorage,msg=>{
  el('storage').hidden=false;
  el('storage').textContent=msg;
});
const state=save.read() || start(Math.random,true);
const modal=el('modal');
let page='', tick=0, time=0, prev=0, dirty=true;
const controls=input(toggleMenu,()=>!page && !state.dead,sound);
function persist() { save.write(state);dirty=false; }
function display(name) {
  if(!state.dead && state.hero.career.stage!=='play' && !state.travel) name='arrival';
  if(name==='build' && !inside(state.hero)) {name='home';ui.note('回到電梯後可自由建造');}
  page=name; controls.clear();tick=0;
  if(page) {
    persist();panel(state,page);
    if(!modal.open) modal.showModal();
    if(page==='build') setupEditor(state,persist);
    el('confirm').focus({preventScroll:true});
  } else {
    modal.close(); el('screen').focus();
  }
}
function toggleMenu(name) {
  if(!state.dead && !state.travel && page!=='arrival') display(page===name || (name==='pause' && page)?'':name);
}
el('confirm').onclick=()=>{
  if(page==='arrival') {
    const a=state.hero.career;
    if(newArrival(state,({talent:'birth',job:'job',route:'start'})[a.stage])) {
      sound.unlock();sound.play('arrive');persist();display(a.stage==='play'?'':'arrival');
    }
    return;
  }
  if(state.dead) {successor(state,Math.random,true);persist();ui.note('新角色已繼承電梯');}
  display('');
};
modal.addEventListener('click',event=>{
  const button=event.target.closest('[data-act]');
  if(!button || button.disabled || state.dead) return;
  const cmd=button.dataset.act;
  if(page==='arrival') {
    if(newArrival(state,cmd)) {persist();panel(state,page);sound.play('pickup');}
    return;
  }
  if(cmd.startsWith('tab-')) return display(cmd.slice(4));
  const message=menuCommand(state,cmd);
  if(!message) return;
  sound.play('bank');
  persist();
  if(cmd==='recall') {display('');ui.note(message);}
  else panel(state,page,message);
});
el('secondary').onclick=()=>display(page==='pause'?'inventory':'pause');
modal.oncancel=e=>{e.preventDefault();if(!state.dead && page!=='arrival') display('');};
el('hint').onclick=()=>controls.tap(el('hint').dataset.action);
document.querySelectorAll('[data-menu]').forEach(b=>b.onclick=()=>toggleMenu(b.dataset.menu));
function suspend() {
  controls.clear();persist();
  if(!page && state.floor.started) display('pause');
}
window.addEventListener('blur',suspend);
window.addEventListener('pagehide',persist);
document.addEventListener('visibilitychange',()=>{if(document.hidden) suspend();});
function emit(kind,message,x,y) {
  ui.note(message);
  sound.play(kind);
  view.effect(kind,x,y);
  if(kind!=='jump' && kind!=='swing' && kind!=='note') dirty=true;
}
let lastSave=0;
function frame(now) {
  const dt=Math.min((now-prev)/1000,.1);prev=now;
  if(!page) {
    time+=dt;tick+=dt;
    while(tick>=STEP && !state.dead) {
      step(state,controls.poll(),STEP,emit);
      tick-=STEP;
    }
    if(dirty || now-lastSave>=1200) {persist();lastSave=now;}
    if(state.dead) display('dead');
    else if(!state.travel && state.hero.career.stage!=='play') display('arrival');
  }
  const point=view.draw(state,time,page?0:dt);
  ui.update(state,point);
  requestAnimationFrame(frame);
}
persist();
if(!state.dead && !state.travel && state.hero.career.stage!=='play') display('arrival');
else if(state.floor.started && !state.dead && !state.travel) display('pause');
requestAnimationFrame(frame);
