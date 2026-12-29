import { betaStore, betaDraftKey } from './beta-save.js';

// 新裝置取得遊戲權限之前，不載入角色也不顯示管理介面。
export const awaitBetaLogin=async(api,box,first,format)=>{
  if(first?.result!=='waiting') return first;
  box.innerHTML=`<h1>正在換裝置</h1><p role="status"></p><small></small>
    <button class="betaGo" hidden>使用上次雲端進度</button>
    <button class="betaBack">取消登入</button>`;
  const message=box.querySelector('p'),when=box.querySelector('small');
  const force=box.querySelector('.betaGo'),cancel=box.querySelector('.betaBack');
  let r=first;
  while(r.result==='waiting'){
    when.textContent='上次雲端儲存　'+format(r.savedAt);
    message.textContent=r.canTakeover?
      '舊裝置尚未同步。可繼續等待，或使用上次雲端進度。強制換機會中止舊裝置，無法帶入未上傳的進度。':
      '請保持舊裝置連線。完成同步後會自動登出，這裡將接續最新進度。';
    force.hidden=!r.canTakeover;
    const action=await new Promise(resolve=>{
      const timer=setTimeout(()=>resolve('claim'),r.canTakeover?3000:1400);
      force.onclick=()=>{
        if(confirm('確定使用上次雲端進度？舊裝置未上傳的變動將無法帶入。')){
          clearTimeout(timer);resolve('takeover');
        }
      };
      cancel.onclick=()=>{clearTimeout(timer);resolve('cancel');};
    });
    force.disabled=cancel.disabled=true;
    if(action==='cancel'){await api.logout();return null;}
    r=await api.rpc(action,{revision:r.revision});
    force.disabled=cancel.disabled=false;
  }
  return r;
};

// 即時通知只用來喚醒舊裝置，交接與權限均由伺服器判定。備援查詢不攜帶存檔。
export function watchBetaLogin(api,uid,getGame){
  let stopped=false,busy=false,again=false,timer,connected=false,unsubscribe;
  const prompt=document.createElement('dialog');
  prompt.className='betaSheet betaDialog';
  prompt.innerHTML='<h1>帳號換機</h1><p role="status"></p>';
  prompt.oncancel=e=>e.preventDefault();
  document.body.append(prompt);
  function show(text){
    prompt.querySelector('p').textContent=text;
    if(!prompt.open) prompt.showModal();
  }
  function stop(){
    stopped=true;
    clearTimeout(timer);
    window.removeEventListener('online',check);
    document.removeEventListener('visibilitychange',visible);
    unsubscribe?.();
    api.onReplaced(()=>{});
  }
  async function exit(message){
    if(stopped) return;
    stop();
    getGame()?.freeze(true);
    show(message);
    sessionStorage.setItem('sw-beta-notice',message);
    try{await api.logout();}catch{api.forget();}
    location.replace('?beta=1');
  }
  const replaced=()=>exit('此帳號已在其他裝置登入，本裝置已登出。');
  async function handoff(){
    const game=getGame();
    game?.freeze(true);
    show('另一台裝置正在登入。正在同步進度，完成後將自動登出。');
    let revision;
    try{
      if(game){
        revision=await game.drain();
        if(revision===false) return;
      } else if(sessionStorage.getItem(betaDraftKey(uid))){
        // 重新整理後尚未進入遊戲時，先處理此分頁未完成的寫入。
        const remote=await api.rpc('load',{uid});
        const q=betaStore(uid,remote,sessionStorage,api.rpc,()=>{});
        if(!await q.flush(true)) return;
        revision=q.revision;
      }
      const r=await api.rpc('release',{revision});
      if(r.result==='ok') await exit('進度已同步。帳號已在其他裝置登入，本裝置已登出。');
    } finally {
      if(!stopped){game?.freeze(false);prompt.close();}
    }
  }
  function schedule(){
    clearTimeout(timer);
    if(!stopped) timer=setTimeout(check,connected?60000:8000);
  }
  async function check(){
    if(stopped) return;
    if(busy){again=true;return;}
    busy=true;
    try{
      const r=await api.rpc('probe');
      if(!stopped && r.result==='handoff') await handoff();
      if(r.result==='denied') await exit('帳號已停用，請聯絡管理員。');
    }catch{
      // 網路不通時保留草稿，不能以連線錯誤判定玩家已登出。
      connected=false;
    }finally{
      busy=false;
      if(again){again=false;void check();}else schedule();
    }
  }
  function visible(){if(!document.hidden) void check();}
  window.addEventListener('online',check);
  document.addEventListener('visibilitychange',visible);
  api.onReplaced(replaced);
  unsubscribe=api.listen(uid,check,ok=>{
    connected=ok;
    if(ok) void check();else schedule();
  });
  schedule();
  return stop;
}
