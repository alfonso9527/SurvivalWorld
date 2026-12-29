import { betaCredentials, betaPasswordHint, cleanAccount } from './beta-client.js';
import { betaDraftKey, betaStore } from './beta-save.js';

export function betaPasswordProblem(b,again){
  const why=betaCredentials(b.account,b.password);
  if(why) return why;
  if(b.password!==again) return '兩次輸入的新密碼不同。';
  if(b.mode==='change'){
    if(!b.current) return '請輸入目前密碼。';
    if(b.password===b.current) return '請使用不同於目前密碼的新密碼。';
  }else if(!/^RP[0-9A-F]{32}$/.test(b.code.toUpperCase().replace(/[- ]/g,''))){
    return '請輸入管理員提供的完整 RP 重設碼。';
  }
  return '';
}

// 帳號頁及後台可能留有上次重新整理前尚未傳送的進度。
export const syncBeforePassword=async(api,profile,cloud,cache)=>{
  if(cloud) return (await cloud.drain())!==false;
  if(!cache.getItem(betaDraftKey(profile.uid))) return true;
  const remote=await api.rpc('load',{uid:profile.uid});
  return betaStore(profile.uid,remote,cache,api.rpc,()=>{}).flush(true);
};

const betaPasswordErrors={
  current:'目前密碼不正確，請重新輸入。',
  limited:'嘗試次數過多，請稍後再試。',
  invalid:'帳號或重設碼無效，請核對內容及有效時間。',
  session:'登入狀態或進度已變更，請重新登入後再試。',
  weak:'請設定不同且強度足夠的新密碼。',
  offline:'無法確認結果，請檢查連線並嘗試使用新密碼登入。'
};

export function openBetaPassword(api,{profile=null,account='',prepare,finish}){
  const changing=!!profile;
  const d=document.createElement('dialog');
  d.className='betaSheet betaDialog betaPassword';
  d.setAttribute('aria-labelledby','betaPasswordTitle');
  d.innerHTML=`<h1 id="betaPasswordTitle">${changing?'變更密碼':'忘記密碼'}</h1>
    <small>${changing?'確認後先同步本分頁進度。密碼變更成功後，所有裝置都會登出。':
      '請用當初收到邀請碼的 Discord 帳號私訊管理員。重設碼有效 10 分鐘，限用一次。請勿把密碼交給任何人。'}</small>
    <form>
      <label>遊戲帳號<input name="account" maxlength="24" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>
      ${changing?'<label>目前密碼<input name="current" type="password" autocomplete="current-password" required></label>':
        '<label>一次性重設碼<input name="code" placeholder="RP-…" maxlength="48" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" required></label>'}
      <label>新密碼<input name="password" type="password" autocomplete="new-password" placeholder="至少 6 個字元" aria-describedby="betaNewHint" required></label>
      <small id="betaNewHint">${betaPasswordHint}</small>
      <label>確認新密碼<input name="again" type="password" autocomplete="new-password" required></label>
      ${changing?'':'<small>重設成功後所有裝置將登出，其他裝置尚未同步的進度無法帶入。</small>'}
      <p role="status" aria-live="polite"></p>
      <button class="betaGo" type="submit">${changing?'同步並變更密碼':'重設密碼'}</button>
      <button class="betaBack" type="button">取消</button>
    </form>`;
  document.body.append(d);
  const form=d.querySelector('form'),items=form.elements,msg=d.querySelector('p');
  const status=text=>{msg.textContent=text;msg.scrollIntoView({block:'nearest'});};
  items.account.value=changing?profile.account:account;
  items.account.readOnly=changing;
  let busy=false;
  d.onkeydown=e=>e.stopPropagation();
  d.oncancel=e=>{if(busy)e.preventDefault();};
  d.onclose=()=>{form.reset();d.remove();};
  d.querySelector('.betaBack').onclick=()=>d.close();
  form.onsubmit=async e=>{
    e.preventDefault();
    if(busy)return;
    const b={mode:changing?'change':'reset',account:cleanAccount(items.account.value),password:items.password.value};
    if(changing)b.current=items.current.value;
    else b.code=items.code.value.trim();
    const problem=betaPasswordProblem(b,items.again.value);
    if(problem)return status(problem);
    busy=true;
    for(const input of items)input.disabled=true;
    try{
      if(changing){
        status('正在同步進度…');
        let ready=false;
        try{ready=await prepare();}catch{}
        if(!ready)return status('進度未能同步，密碼未變更。請保留本分頁，先確認雲端進度及網路。');
      }
      status(changing?'正在核對目前密碼…':'正在驗證重設碼…');
      const result=await api.password(b);
      if(result!=='ok'){
        if(items.current)items.current.value='';
        return status(betaPasswordErrors[result]||betaPasswordErrors.offline);
      }
      d.close();
      finish(b.account);
    }catch{status(betaPasswordErrors.offline);}
    finally{busy=false;for(const input of items)input.disabled=false;}
  };
  d.showModal();
  (changing?items.current:account?items.code:items.account).focus();
  d.scrollTop=0;
}
