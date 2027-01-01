import { gameKey } from './action-keys.js';
import { zeroPanel } from './zero-ui.js';
import { zeroAction, zeroFailure } from './zero.js';
import { zeroStart, zeroStep, zeroPrompt, zeroTarget } from './zero-field.js';
import { paintZeroBanner, paintZeroRun } from '../assets/zero-art.js';

export function setupZero(s,active,write,trial,el,sound) {
  const root=el('content'),keys=new Map(),down={};
  const actions={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',KeyW:'jump',ArrowUp:'jump',Space:'jump',KeyJ:'hit',KeyE:'use'};
  let r=null,canvas=null,wait=false,time=0,acc=0;
  function sync() {
    for(const k of Object.values(actions)) down[k]=false;
    for(const k of keys.values()) down[k]=true;
    for(const b of root.querySelectorAll('[data-zkey]')) b.classList.toggle('held',down[b.dataset.zkey]);
  }
  function clear() {keys.clear();sync();}
  function reset() {clear();r=null;canvas=null;wait=false;acc=0;}
  function show(msg='') {
    clear();
    root.innerHTML=zeroPanel(s,trial,r);
    canvas=el(r?'zeroField':'zeroSky');
    root.scrollTop=0;
    el('feedback').textContent=msg;
    el('confirm').textContent=r?'撤回分身':'返回';
    if(wait) {
      const retry=document.createElement('button');
      retry.dataset.z='dock';retry.textContent='重試儲存交涉';
      root.querySelector('.zeroPads').replaceWith(retry);
    }
  }
  function back() {
    if(!r) return false;
    reset();show('已撤回分身，本站可重新挑戰。');return true;
  }
  function dock() {
    const msg=zeroAction(s,'dock',write,r);
    if(s.elevator.zero.docked) {reset();sound.play('arrive');}
    else wait=true;
    show(msg||zeroFailure);
  }
  function running(){return !!(canvas && r?.started && !wait && !r.lost);}
  function frame(dt,background=false) {
    if(!canvas || background && !running())return;
    time+=dt;
    if(!r) {
      const z=s.elevator.zero;
      paintZeroBanner(canvas,z?.log.length??0,z?.kind,time,z?.docked);return;
    }
    if(!wait && !r.lost) {
      acc+=dt;
      while(acc>=1/60) {
        const n=r.step,h=r.hearts;
        zeroStep(r,background?{}:down,1/60);acc-=1/60;
        if(!background && h>r.hearts) sound.play('hurt');
        if(!background && n!==r.step) sound.play('pickup');
        if(r.lost) {show('訊號中斷，可免費重試。');break;}
        if(!zeroTarget(r)) return dock();
      }
    }
    if(background)return;
    const w=Math.min(608,Math.max(308,Math.floor(root.clientWidth)));
    if(canvas.width!==w) canvas.width=w;
    paintZeroRun(canvas,r,s.hero,time);
    const timing=r.bent?'':r.index===3?' · '+Math.ceil(35-r.age)+' 秒':r.index===1?' · 音量 '+Math.floor(r.noise*100/1.5)+'%':'';
    const hud='護盾 '+r.hearts+'/'+r.max+'　'+r.step+'/3'+timing;
    const cue=zeroPrompt(r);
    if(el('zeroHUD').textContent!==hud) el('zeroHUD').textContent=hud;
    if(el('zeroCue').textContent!==cue) el('zeroCue').textContent=cue;
  }
  root.addEventListener('change',e=>{
    if(!active() || !trial || e.target.id!=='zeroCase' || !e.target.value) return;
    const url=new URL(location.href);
    url.searchParams.set('stage',e.target.value);
    if(e.target.value!=='0' && s.elevator.zero) url.searchParams.set('core',s.elevator.zero.kind);
    location.assign(url);
  });
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-z]');
    if(!active() || !b || b.disabled || e.detail>1) return;
    let cmd=b.dataset.z;
    sound.unlock();
    if(cmd==='dock' && wait) return dock();
    if(cmd==='enter' && (!r || r.lost)) {
      reset();r=zeroStart(s);show();return;
    }
    if(r) return;
    if(cmd==='world-add' || cmd==='world-swap') cmd+='-'+el('zeroRule').value;
    if((cmd.startsWith('world-swap-') || cmd==='world-erase') && el('zeroOld')) cmd+='-'+el('zeroOld').value;
    const msg=zeroAction(s,cmd,write);
    show(msg||'狀態已變更，請重新確認。');
    if(cmd.startsWith('world-') && root.querySelector('details')) root.querySelector('details').open=true;
  });
  for(const name of ['keydown','keyup']) window.addEventListener(name,e=>{
    const key=actions[gameKey(e)];
    if(!active() || !r || r.lost || wait || !key || e.metaKey || e.altKey || e.ctrlKey) return;
    e.preventDefault();e.stopImmediatePropagation();
    if(name==='keydown') keys.set(e.code,key);else keys.delete(e.code);
    sync();
  },true);
  root.addEventListener('pointerdown',e=>{
    const b=e.target.closest('[data-zkey]');
    if(!b || !active() || !r) return;
    e.preventDefault();b.setPointerCapture(e.pointerId);
    keys.set(e.pointerId,b.dataset.zkey);sync();
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture']) root.addEventListener(ev,e=>{
    if(keys.delete(e.pointerId)) sync();
  });
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',clear);
  return {reset,show,back,frame,running};
}
