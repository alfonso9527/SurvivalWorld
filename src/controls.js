import { gameKey } from './action-keys.js';
import { playShrineSound } from '../assets/divine-audio.js';
import { playBloodSound } from '../assets/blood-audio.js';
import { artKeys, artInputs } from './skill-bar.js';
const keys={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'down',KeyS:'down',
  Digit1:'giveBlood',Digit2:'takeBlood',KeyW:'jump',Space:'jump',ArrowUp:'jump',KeyJ:'attack',KeyZ:'pickup',KeyE:'door',KeyR:'next',KeyQ:'eat',KeyF:'moveItem'};

artKeys.forEach((k,i)=>keys['Key'+k]=artInputs[i]);

export function input(menu,active,sound,instant) {
  const held=new Map();
  let pressed={};
  function pressOnce(name){
    sound.unlock();
    pressed[name]=true;
    if(name==='attack') pressed.attackStart=true;
    if(name==='onlyKit') pressed.eat=true;
  }
  function press(id,name){
    // 在按下當下依境界分流，避免送神與出招同幀時誤花香火。
    if(instant?.(name))return;
    held.set(id,name);pressOnce(name);
  }
  function release(id) { held.delete(id); }
  function clear(walking=false) {
    // 只有連續切換一般視窗才保留仍按著的實體方向鍵。失焦和觸控一律放開。
    for(const [id,key] of held)if(walking!==true || typeof id!=='string' || !['left','right'].includes(key))held.delete(id);
    pressed={};
    document.querySelectorAll('.pressed').forEach(el=>el.classList.remove('pressed'));
  }
  window.addEventListener('keydown',e=>{
    if(e.target?.closest?.('#friendDialog'))return;
    if(e.ctrlKey || e.altKey || e.metaKey || e.isComposing || e.target?.closest?.('input,textarea,select,[contenteditable=true]')) return;
    const code=gameKey(e);
    if(code==='Digit0' || code==='Numpad0'){
      e.preventDefault();if(!e.repeat)menu('horizon');return;
    }
    if(code==='KeyY' || code==='KeyX' || code==='Escape' || code==='KeyB' || code==='KeyH' || code==='KeyG' || code==='KeyT' || code==='KeyC' || code==='KeyV' || code==='KeyN' || code==='KeyP') {
      e.preventDefault();
      if(!e.repeat) menu(({KeyY:'signal',KeyX:'inspect',KeyB:'inventory',KeyG:'map',KeyT:'home',KeyC:'character',KeyV:'arts',KeyN:'build',KeyP:'talents'})[code] || 'pause');
      return;
    }
    if(code==='KeyM' && !e.repeat) sound.toggle();
    const name=keys[code];
    if(!name || !active(name)) return;
    e.preventDefault();
    if(!e.repeat) press(e.code,name);
  });
  window.addEventListener('keyup',e=>release(e.code));
  window.addEventListener('blur',clear);
  for(const b of document.querySelectorAll('[data-key]')) {
    // 換樓是單次操作，讓瀏覽器處理點按、滑開取消與輔助操作，不依賴指標捕捉。
    if(b.dataset.key==='next') {
      b.addEventListener('click',()=>{
        if(!b.disabled && active('next')) pressOnce('next');
      });
      continue;
    }
    if(b.dataset.key==='fifth') b.addEventListener('click',e=>{
      if(!e.detail && !b.disabled && active('fifth'))instant?.('fifth');
    });
    if(b.dataset.key==='pickup') b.addEventListener('click',e=>{
      if(!e.detail && !b.disabled && active('pickup')) pressOnce('pickup');
    });
    b.addEventListener('pointerdown',e=>{
      if(b.disabled || !active(b.dataset.key) || e.button!==0) return;
      e.preventDefault();
      if(b.dataset.empty==='true') return menu('arts');
      b.setPointerCapture(e.pointerId);
      b.classList.add('pressed');press(e.pointerId,b.dataset.key);
    });
    if(['left','right'].includes(b.dataset.key)) b.addEventListener('pointermove',e=>{
      if(e.pointerType!=='touch' || !held.has(e.pointerId))return;
      const other=document.elementFromPoint(e.clientX,e.clientY)?.closest('#pad [data-key]');
      const next=other?.dataset.key;
      if(!['left','right'].includes(next) || held.get(e.pointerId)===next || other.disabled || !active(next))return;
      held.set(e.pointerId,next);
      for(const target of document.querySelectorAll('#pad [data-key="left"],#pad [data-key="right"]'))target.classList.toggle('pressed',target===other);
    });
    for(const event of ['lostpointercapture','pointercancel','pointerup']) b.addEventListener(event,e=>{
      release(e.pointerId);b.classList.remove('pressed');
      if(['left','right'].includes(b.dataset.key))for(const target of document.querySelectorAll('#pad [data-key="left"],#pad [data-key="right"]'))
        target.classList.toggle('pressed',[...held.values()].includes(target.dataset.key));
    });
  }
  function poll() {
    const i=pressed;
    pressed={};
    for(const [id,name] of held) if(!active(name)) held.delete(id);
    const set=new Set(held.values());
    i.axis=Number(set.has('right')||!!i.right)-Number(set.has('left')||!!i.left);
    i.attack=!!i.attack || set.has('attack');
    for(const [slot,key] of [...artInputs,'attack'].entries()) if(set.has(key)) i.heldArts=(i.heldArts||0)|(1<<slot);
    for(const key of ['giveBlood','takeBlood']) if(set.has(key)) i[key]=true;
    i.jumpHeld=set.has('jump');
    if(set.has('pickup')) i.pickup=true;
    i.down=!!i.down || set.has('down');
    return i;
  }
  return {clear,poll,tap(name){if(active(name)) pressOnce(name);}};
}

export function audio(button,waves) {
  const notes={lowKey:[294,294,.27],midKey:[370,370,.27],highKey:[440,440,.27],jump:[325,565,.12],swing:[330,65,.09],hit:[127,35,.1],hurt:[110,48,.23],dead:[240,42,.55],
    openUI:[335,552,.076],closeUI:[490,310,.069],chooseUI:[540,650,.046],impactUI:[156,72,.05],heavyUI:[96,29,.135],critUI:[392,820,.079],gate:[83,162,.26],break:[123,34,.18],pickup:[659,987,.12],bank:[650,1280,.17],place:[130,95,.17],
    leave:[200,470,.41],arrive:[988,659,.48]};
  let ctx,output,muted=false;
  function unlock() {
    if(muted || !window.AudioContext) return;
    if(!ctx) {
      ctx=new AudioContext();output=ctx.createGain();output.connect(ctx.destination);
    }
    if(ctx.state==='suspended') ctx.resume().catch(()=>{});
  }
  function play(type) {
    if(!ctx || muted || !type || playShrineSound(ctx,output,type) || playBloodSound(ctx,output,type) || !notes[type]) return;
    const [a,b,d]=notes[type],t=ctx.currentTime;
    const osc=ctx.createOscillator(),volume=ctx.createGain();
    osc.type=type==='heavyUI'?'sawtooth':'triangle';
    osc.frequency.setValueAtTime(a,t);osc.frequency.exponentialRampToValueAtTime(b,t+d);
    volume.gain.setValueAtTime(.105,t);volume.gain.exponentialRampToValueAtTime(.0001,t+d);
    osc.connect(volume);volume.connect(output);
    osc.start(t);osc.stop(t+d);
  }
  const on=waves.getAttribute('d');
  function toggle(){
    muted=!muted;
    if(output) output.gain.value=muted?0:1;
    button.setAttribute('aria-label',muted?'開啟音效':'關閉音效');
    waves.setAttribute('d',muted?'M16 9l6 6m0-6l-6 6':on);
    if(!muted) {unlock();play('pickup');}
  }
  button.onclick=toggle;
  return {unlock,toggle,play};
}
