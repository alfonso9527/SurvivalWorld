import { STEP } from './data.js';
import { start, step, successor, reinforce } from './game.js';
import { makeView } from './view.js';
import { storage } from './save.js';
import { input, audio } from './controls.js';
import { hud, el, panel } from './hud.js';

const ui=hud();
const view=makeView(el('screen'));
const sound=audio(el('sound'),el('waves'));
const save=storage(()=>localStorage,msg=>{
  el('storage').hidden=false;
  el('storage').textContent=msg;
});
const state=save.read() || start();
const modal=el('modal');
let page='', tick=0, time=0, prev=0, dirty=true;
const controls=input(toggleMenu,()=>!page && !state.dead,sound);
function persist() { save.write(state);dirty=false; }
function display(name) {
  page=name; controls.clear();tick=0;
  if(page) {
    persist();panel(state,page);
    if(!modal.open) modal.showModal();
    el('confirm').focus({preventScroll:true});
  } else {
    modal.close(); el('screen').focus();
  }
}
function toggleMenu(name) {
  if(!state.dead) display(page===name || (name==='pause' && page)?'':name);
}
el('confirm').onclick=()=>{
  if(state.dead) {successor(state);persist();ui.note('新角色已繼承電梯');}
  display('');
};
el('upgrade').onclick=()=>{
  if(page==='inventory' && reinforce(state)) {
    persist();
    sound.play('bank');
    panel(state,page);
  }
};
el('secondary').onclick=()=>display(page==='inventory'?'pause':'inventory');
modal.oncancel=e=>{e.preventDefault();if(!state.dead) display('');};
el('hint').onclick=()=>controls.tap(el('hint').dataset.action);
document.querySelectorAll('[data-menu]').forEach(b=>b.onclick=()=>display(b.dataset.menu));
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
  }
  const point=view.draw(state,time,page?0:dt);
  ui.update(state,point);
  requestAnimationFrame(frame);
}
persist();
if(state.floor.started && !state.dead) display('pause');
requestAnimationFrame(frame);
