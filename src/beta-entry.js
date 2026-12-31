import { validNickname, nicknameHint } from '../supabase/functions/shared/nickname.js';
import { betaCredentials, betaLoginProblem, betaPasswordHint, cleanAccount, connectBeta, betaSessionKey } from './beta-client.js';

const betaStage=version=>`<div class="betaColumn">
  <div class="betaLift" aria-hidden="true"><i></i><b>▲ 01</b><i></i></div>
  <strong>電梯求生</strong><small>SURVIVALWORLD　/　封閉內測</small>
  <div class="betaSheet"></div>
  <p class="betaFooter">v${version}　·　雲端角色與單機進度分開保存</p>
</div>`;

// 登入與註冊只依賴格式檢查和驗證服務。遊戲尚未載完也能填寫、切換分頁與驗證。
export function betaEntry(version,ready,showError,progress) {
  const hasSession=!!sessionStorage.getItem(betaSessionKey);
  const notice=hasSession?'':sessionStorage.getItem('sw-beta-notice')||'';
  if(notice)sessionStorage.removeItem('sw-beta-notice');
  const host=document.createElement('main');
  host.id='betaGate';host.innerHTML=betaStage(version);
  host.querySelector('.betaFooter').before(progress);
  document.body.append(host);
  const box=host.querySelector('.betaSheet'),pick=s=>box.querySelector(s);
  const say=msg=>{pick('[role=status]').textContent=msg;};
  const connection=connectBeta(()=>{progress.querySelector('span').textContent='改用備援登入服務…';});
  ready.then(runtime=>{if(host.isConnected)runtime.paintBetaCity(host);}).catch(()=>{});
  const accountPage=async()=>{
    box.textContent='正在準備內測帳號…';
    const [api,runtime]=await Promise.all([connection,ready]);
    await runtime.launchBeta(api,host,welcome,showError);
  };
  function welcome(register=false,account='',message=''){
    box.innerHTML=`<nav aria-label="帳號"><button id="betaLogin">登入</button><button id="betaJoin">邀請註冊</button></nav>
      <form autocomplete="on">
        <label>帳號<input name="account" maxlength="24" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="英文字母開頭，3～20 字" required></label>
        ${register?'<label>公開暱稱（選填）<input name="nickname" autocomplete="off" spellcheck="false" placeholder="中英文、數字或底線，1～8 字"></label><small>聊天室會顯示此名稱，請避開個資。留空會用旅人編號，進入遊戲後也能改名。</small>':''}
        <label>密碼<input name="password" type="password" autocomplete="${register?'new-password':'current-password'}" placeholder="至少 6 個字元" required></label>
        ${register?`<label>確認密碼<input type="password" name="again" autocomplete="new-password" required></label>
          <label>一次性邀請碼<input name="invite" placeholder="SW-…" maxlength="48" autocomplete="off" spellcheck="false" required></label>
          <small>帳號不分大小寫，可加數字和底線。${betaPasswordHint}忘記密碼請用原 Discord 帳號私訊管理員。</small>`:''}
        <p role="status" aria-live="polite"></p>
        <button class="betaGo" type="submit">${register?'建立內測帳號':'登入電梯'}</button>
      </form>
      ${register?'':'<button class="betaForgot" type="button">忘記密碼</button>'}
      <button class="betaBack" type="button">返回單機試玩</button>`;
    const form=pick('form'),inputs=form.elements;
    inputs.account.value=account;
    pick(register?'#betaJoin':'#betaLogin').setAttribute('aria-current','page');
    pick('#betaLogin').onclick=()=>welcome(false,inputs.account.value);
    pick('#betaJoin').onclick=()=>welcome(true,inputs.account.value);
    pick('.betaBack').onclick=()=>location.assign(location.pathname);
    if(!register)pick('.betaForgot').onclick=async()=>{
      say('正在準備密碼重設…');
      try{
        const [api,runtime]=await Promise.all([connection,ready]);
        if(!form.isConnected || pick('.betaGo').disabled)return;
        say('');
        runtime.openBetaPassword(api,{account:inputs.account.value,
          finish:name=>welcome(false,name,'密碼已重設，所有裝置已登出。請用新密碼登入。')});
      }catch{showError('AUTH');}
    };
    say(message);host.scrollTop=0;
    form.onsubmit=async e=>{
      e.preventDefault();
      if(pick('.betaGo').disabled)return;
      const name=cleanAccount(inputs.account.value),password=inputs.password.value;
      const nickname=register?inputs.nickname.value.trim():'';
      if(nickname && !validNickname(nickname))return say('公開暱稱'+nicknameHint);
      const code=register?inputs.invite.value:null;
      const why=register?betaCredentials(name,password,code):betaLoginProblem(name,password);
      if(why) return say(why);
      if(register && password!==inputs.again.value) return say('兩次輸入的密碼不同。');
      const buttons=box.querySelectorAll('button');
      buttons.forEach(b=>b.disabled=true);
      try {
        say('正在連接登入服務…');
        const api=await connection;
        if(register){
          say('正在驗證邀請碼…');
          const error=await api.register(name,password,code,nickname);
          if(error) return say(error);
          return welcome(false,name,'註冊成功！請用剛設定的密碼登入。');
        }
        say('正在確認帳號…');
        const error=await api.login(name,password);
        if(error) return say(error);
        await accountPage().catch(()=>showError('AUTH'));
      } catch {if(form.isConnected)say('無法連線。若剛才註冊時中斷，請先嘗試登入。');}
      finally {buttons.forEach(b=>b.disabled=false);}
    };
  }

  // 有工作階段才走恢復流程，避免下載完成後清掉已輸入的帳號。
  if(hasSession)accountPage().catch(()=>showError('AUTH'));
  else welcome(false,'',notice);
  return connection;
}
