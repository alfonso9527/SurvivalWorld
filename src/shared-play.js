import { atPort } from './plaza-data.js';
import { metroZone } from './metro.js';

// 只有真人同場的地區開選單時仍會運作。切換分頁則適用所有正在遊玩的場景。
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

// 失焦只釋放操作。背景不依賴瀏覽器重繪，每次依實際經過時間推進。
// 瀏覽器節流時將未處理的時間分批補完，避免長時間休眠後一次迴圈卡住畫面。
export function bindWorldFocus({active,release,advance,resume}){
  let timer=null,work=null,last=0,debt=0,departed=false,hidden=false;
  function stop(){
    if(timer!==null)clearInterval(timer);
    if(work!==null)clearTimeout(work);
    timer=work=null;
  }
  function drain(){
    work=null;
    const start=performance.now();
    while(debt>0 && active()){
      const dt=Math.min(1,debt);
      debt-=dt;
      advance(dt);
      if(debt && performance.now()-start>=12){
        work=setTimeout(drain,0);
        return;
      }
    }
    debt=0;
    if(!hidden)resume();
    else if(!active())stop();
  }
  function pulse(){
    if(departed || !hidden)return;
    const now=performance.now();
    if(active())debt+=Math.max(0,now-last)/1000;
    last=now;
    if(work===null)drain();
  }
  function visibility(){
    if(departed || hidden===document.hidden)return;
    hidden=document.hidden;
    if(hidden){
      release();
      last=performance.now();
      if(active())timer=setInterval(pulse,500);
    }else{
      if(timer!==null && active())debt+=Math.max(0,performance.now()-last)/1000;
      stop();drain();
    }
  }
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',()=>{
    departed=true;hidden=false;debt=0;stop();
  });
  window.addEventListener('pageshow',e=>{
    if(!e.persisted)return;
    departed=false;
    if(document.hidden)visibility();
    else resume();
  });
  visibility();
  return ()=>departed || hidden || work!==null;
}
