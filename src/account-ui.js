import { el } from './hud.js';

// 在原選單上層確認，取消時保留尚未送出的配點、職業選取及捲動位置。
export function setupAccount(state,save) {
  const prompt=el('accountDialog'),done=el('accountDone');
  const check=el('acceptLoss'),confirm=el('confirmClear'),error=el('accountError');
  function resetChoice() {
    check.checked=false;
    confirm.disabled=true;
  }
  el('storyAccount').hidden=false;
  el('storyAccount').onclick=el('clearAccount').onclick=()=>{
    if(save.retired || prompt.open || (!el('modal').open && !el('storyDialog').open)) return;
    resetChoice();
    error.hidden=true;
    el('accountTarget').textContent=el('storage').hidden?
      '倖存者 '+state.hero.id+'　·　第 '+state.floor.n+' 層　·　電梯 Lv.'+(state.elevator.tier+1):
      '本機存檔異常，清除也會刪除原檔與備份';
    prompt.showModal();
    prompt.querySelector('.accountBody').scrollTop=0;
  };
  check.onchange=()=>{confirm.disabled=!check.checked;};
  el('cancelClear').onclick=()=>prompt.close();
  prompt.onclose=resetChoice;
  // 不將快捷鍵傳給下層選單。保留原生 Esc、返回鍵及鍵盤焦點行為。
  for(const dialog of [prompt,done]) dialog.addEventListener('keydown',e=>e.stopPropagation());
  done.oncancel=e=>e.preventDefault();
  function finish(remote) {
    if(prompt.open) prompt.close();
    if(el('storyDialog').open) el('storyDialog').close();
    if(el('modal').open) el('modal').close();
    el('game').hidden=true;
    if(remote) {
      el('clearedTitle').textContent='其他分頁已清除帳號';
      el('clearedNote').textContent='已停止儲存這個分頁的進度。請重新載入以取得最新狀態。';
      el('restartGame').textContent='重新載入';
    }
    done.showModal();
  }
  confirm.onclick=()=>{
    if(!prompt.open || confirm.disabled || !check.checked || save.retired) return;
    resetChoice();
    const result=save.clearAccount();
    if(result.ok) return finish(false);
    error.textContent=result.message;
    error.hidden=false;
    error.scrollIntoView({block:'nearest'});
    el('cancelClear').focus({preventScroll:true});
  };
  el('restartGame').onclick=()=>window.location.reload();
  window.addEventListener('storage',event=>{
    if(save.removedElsewhere(event)) finish(true);
  });
}
