import { atPort } from './plaza-data.js';
import { metroZone } from './metro.js';

// 只有真人同場的地區持續運作。帶著聊天頻道回電梯不會改變單人暫停規則。
export function sharedWorld(s,cloud,match){
  return !!cloud?.starport && !match && !s.dead && !s.travel && !s.duel &&
    (atPort(s.hero) || metroZone(s.floor)?.sector===10);
}

export function worldMenu(button){
  const icon=button.querySelector('path');
  const title=button.title,label=button.getAttribute('aria-label'),shape=icon.getAttribute('d');
  let shared=false;
  return live=>{
    if(live===shared)return;
    shared=live;
    button.title=live?'多人選單 · 不會暫停 (Esc)':title;
    button.setAttribute('aria-label',live?'多人選單，不會暫停':label);
    icon.setAttribute('d',live?'M3 5h18M3 12h18M3 19h18':shape);
  };
}

// 瀏覽器可能停止重繪背景分頁。只在多人同場時啟用一個低頻計時器。
// 長時間休眠不重播斷線期間的戰鬥，返回時重新對時。
export function bindWorldFocus({live,release,pause,advance,resume}){
  let timer=null,last=0,departed=false;
  function blur(){
    release();
    if(!live())pause();
  }
  function stop(){
    if(timer!==null)clearInterval(timer);
    timer=null;
  }
  function pulse(){
    if(departed || !live()){stop();return;}
    const now=performance.now(),seconds=(now-last)/1000;
    last=now;
    advance(Math.min(1,Math.max(0,seconds)));
  }
  function visibility(){
    if(departed)return;
    if(document.hidden){
      blur();
      if(live() && timer===null){
        last=performance.now();
        timer=setInterval(pulse,500);
      }
    }else{
      if(timer!==null)pulse();
      stop();
      if(live())resume();
    }
  }
  window.addEventListener('blur',blur);
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',()=>{departed=true;stop();});
  window.addEventListener('pageshow',e=>{
    if(!e.persisted)return;
    departed=false;visibility();
  });
  if(document.hidden)visibility();
}
