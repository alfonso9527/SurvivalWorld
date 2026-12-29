// 僅在管理員要求檢視時顯示完整邀請碼，關閉視窗立即移除。
export function betaCodeText(codes) {
  if(!Array.isArray(codes) || codes.some(c=>!/^SW[0-9A-F]{20}$/.test(c))) throw Error('邀請碼格式錯誤');
  return codes.map(c=>'SW-'+c.slice(2).match(/.{4}/g).join('-')).join('\n');
}
export function betaRemovalArgs(ticket,profile,typed) {
  if(!ticket?.used || !ticket.uid || !ticket.id || !ticket.account || ticket.uid===profile.uid ||
      ticket.manager || ticket.revoked || typed!==ticket.account) return null;
  return {id:ticket.id,uid:ticket.uid,account:typed};
}
export function adminBox(title) {
  const d=document.createElement('dialog');
  d.className='betaSheet betaDialog betaAction';
  d.setAttribute('aria-labelledby','betaActionTitle');
  d.innerHTML='<h1 id="betaActionTitle"></h1>';
  d.querySelector('h1').textContent=title;
  d.onclose=()=>d.remove();
  document.body.append(d);
  return d;
}
export function showBetaCodes(codes,created=false){
  const text=betaCodeText(codes);
  const d=adminBox((created?'新建立':'未使用')+'邀請碼 · '+codes.length+' 組');
  d.insertAdjacentHTML('beforeend',`<small>一人一碼，註冊成功就會失效。未使用的碼可能已經發給其他人。</small>
    <textarea aria-label="完整邀請碼" readonly spellcheck="false"></textarea>
    <p role="status"></p><button type="button" class="betaGo">複製</button>
    <button type="button" class="betaBack">關閉</button>`);
  const area=d.querySelector('textarea'),copy=d.querySelector('.betaGo'),msg=d.querySelector('p');
  area.rows=Math.min(codes.length+1,7);area.value=text;
  copy.textContent=codes.length===1?'複製邀請碼':'複製這 '+codes.length+' 組';
  copy.onclick=async()=>{
    area.focus();area.select();
    try{await navigator.clipboard.writeText(text);msg.textContent='已複製 '+codes.length+' 組邀請碼。';}
    catch {msg.textContent='已選取邀請碼，請長按或按 Ctrl+C 複製。';}
  };
  d.querySelector('.betaBack').onclick=()=>d.close();
  d.showModal();copy.focus();
}
export function confirmBetaRemoval(ticket,profile,submit){
  if(!betaRemovalArgs(ticket,profile,ticket.account)) return;
  const d=adminBox('永久刪除玩家帳號');
  d.insertAdjacentHTML('beforeend',`<p>將永久刪除這名玩家的登入帳號、雲端角色、電梯及家園。此操作無法復原，原邀請碼也不會恢復。</p>
    <small></small><label><span>請完整輸入帳號「<b></b>」以確認</span>
    <input type="text" name="confirmAccount" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="20"></label>
    <button type="button" class="betaDanger" disabled>永久刪除</button>
    <button type="button" class="betaBack">取消，保留帳號</button>`);
  const input=d.querySelector('input'),remove=d.querySelector('.betaDanger');
  d.querySelector('b').textContent=ticket.account;
  d.querySelector('small').textContent='UID　'+ticket.uid;
  const selection=()=>betaRemovalArgs(ticket,profile,input.value);
  input.oninput=()=>{remove.disabled=!selection();};
  remove.onclick=()=>{
    const args=selection();
    if(!args) return;
    remove.disabled=true;d.close();submit(args);
  };
  d.querySelector('.betaBack').onclick=()=>d.close();
  d.showModal();d.querySelector('.betaBack').focus();
}
