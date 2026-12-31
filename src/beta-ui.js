import { exchangeCall } from './exchange.js';
import { mailboxControl } from './mail-inbox.js';
import { receiveLetter } from './mail-delivery.js';
import { nicknameControl } from './beta-nickname.js';
import { validNickname, nicknameHint } from '../supabase/functions/shared/nickname.js';
import { betaCredentials, betaLoginProblem, betaPasswordHint, cleanAccount, connectBeta } from './beta-client.js';
import { betaStore, betaDraftKey } from './beta-save.js';
import { awaitBetaLogin } from './beta-handoff.js';
import { watchBetaLogin } from './beta-login.js';
import { betaCheckpoints } from './beta-save.js';
import { openBetaPassword, syncBeforePassword } from './beta-password.js';
import { betaAdmin } from './beta-admin.js';
import { skyline, district } from '../assets/city.js';
import { VERSION } from './data.js';

const betaStage=`<div class="betaColumn">
  <div class="betaLift" aria-hidden="true"><i></i><b>▲ 01</b><i></i></div>
  <strong>電梯求生</strong><small>SURVIVALWORLD　/　封閉內測</small>
  <div class="betaSheet"></div>
  <p class="betaFooter">v${VERSION}　·　雲端角色與單機進度分開保存</p>
</div>`;
const betaMessages={
  replaced:'帳號已在其他裝置登入。',pending:'已暫存，換樓時自動同步',saving:'同步中',saved:'已同步',offline:'連線中斷，請重試，暫勿關閉分頁。',
  invalid:'存檔驗證失敗。已停止同步，請聯絡管理員。',storage:'暫存空間不足，請保留本分頁。',
  conflict:'其他分頁或裝置已有新進度。已停止寫入，避免覆蓋。',denied:'此帳號已停用，雲端存檔已鎖定。'
};
function betaTime(value){
  return value?new Date(value).toLocaleString('zh-TW',{hour12:false}):'尚無存檔';
}

export function launchBeta(startGame) {
  const game=document.getElementById('game');
  game.hidden=true;
  const host=document.createElement('main');
  host.id='betaGate';host.innerHTML=betaStage;
  const art=document.createElement('canvas');
  art.width=720;art.height=348;art.setAttribute('aria-hidden','true');
  const city=art.getContext('2d');
  city.drawImage(skyline(2),0,0);
  city.drawImage(district(0,{id:'beta',name:'廢棄超市',regions:['倖存者公會']},1),0,0);
  host.prepend(art);
  document.body.append(host);
  const box=host.querySelector('.betaSheet'),pick=s=>box.querySelector(s);
  let api,cloud,stopWatch;
  const say=msg=>{pick('[role=status]').textContent=msg;};
  const leave=async()=>{
    try {await api.logout();location.replace('?beta=1');}
    catch {say('登出失敗，請確認網路後重試。');}
  };
  function changePassword(profile){
    openBetaPassword(api,{profile,prepare:()=>syncBeforePassword(api,profile,cloud,sessionStorage),
      finish:()=>{
        stopWatch?.();api.forget();
        sessionStorage.setItem('sw-beta-notice','密碼已變更，所有裝置已登出。請用新密碼登入。');
        location.replace('?beta=1');
      }});
  }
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
    if(!register)pick('.betaForgot').onclick=()=>openBetaPassword(api,{account:inputs.account.value,
      finish:name=>welcome(false,name,'密碼已重設，所有裝置已登出。請用新密碼登入。')});
    say(message);host.scrollTop=0;
    form.onsubmit=async e=>{
      e.preventDefault();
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
        if(register){
          say('正在驗證邀請碼…');
          const error=await api.register(name,password,code,nickname);
          if(error) return say(error);
          return welcome(false,name,'註冊成功！請用剛設定的密碼登入。');
        }
        say('正在確認帳號…');
        const error=await api.login(name,password);
        if(error) return say(error);
        await accountPage().catch(failed);
      } catch {say('無法連線。若剛才註冊時中斷，請先嘗試登入。');}
      finally {buttons.forEach(b=>b.disabled=false);}
    };
  }
  async function accountPage(){
    const p=await awaitBetaLogin(api,box,await api.current(),betaTime);
    const notice=sessionStorage.getItem('sw-beta-notice') || '';
    sessionStorage.removeItem('sw-beta-notice');
    if(!p) return welcome(false,'',notice);
    if(p.result==='replaced'){
      try{await api.logout();}catch{api.forget();}
      return welcome(false,'',p.reason==='restore'?'管理員已還原雲端存檔，請重新登入。':betaMessages.replaced);
    }
    box.innerHTML='<h1></h1><small></small><p role="status"></p><button class="betaGo"></button><button class="betaBack">登出</button>';
    const go=pick('.betaGo'),out=pick('.betaBack');
    out.onclick=leave;
    if(p.result!=='ok'){
      pick('h1').textContent='無法進入內測';go.hidden=true;
      return say('帳號未啟用或已停權，請聯絡管理員。');
    }
    stopWatch??=watchBetaLogin(api,p.uid,()=>cloud);
    pick('h1').textContent=p.account;pick('small').textContent='UID　'+p.uid;
    say(p.revision?'上次儲存　'+betaTime(p.savedAt):'尚無雲端存檔。按「開始探索」建立角色，角色死亡後仍保有內測資格。');
    go.before(nicknameControl(api,p));
    go.textContent=p.revision?'繼續探索':'開始探索';
    const change=document.createElement('button');
    change.className='betaChange';change.textContent='變更密碼';
    change.onclick=()=>{if(!go.disabled)changePassword(p);};
    out.before(change);
    if(p.manager){
      const button=document.createElement('button');button.textContent='內測管理 · 送禮與玩家';
      button.onclick=()=>{if(!go.disabled)betaAdmin(box,api,p,()=>accountPage().catch(failed),()=>changePassword(p));};
      out.before(button);
    }
    go.onclick=async()=>{
      go.disabled=out.disabled=true;
      say('正在讀取雲端進度…');
      try {
        const remote=await api.rpc('load',{uid:p.uid});
        if(remote.result!=='ok') return say(betaMessages.denied);
        if(Object.hasOwn(remote,'nickname'))p.nickname=remote.nickname;
        cloud=betaSession(api,p,remote,()=>changePassword(p));
        game.hidden=false;host.remove();
        startGame(cloud);
      }catch(e){
        if(e.message==='conflict'){
          say(betaMessages.conflict);
          go.textContent='放棄本分頁未同步進度，重讀雲端';
          go.onclick=()=>{
            if(confirm('放棄本分頁尚未上傳的紀錄？雲端版本將保留。')){
              sessionStorage.removeItem(betaDraftKey(p.uid));location.reload();
            }
          };
        } else say(e.message==='invalid'?betaMessages.invalid:'讀取失敗，請確認網路及瀏覽器儲存權限後再試。');
      }finally{go.disabled=out.disabled=false;}
    };
  }
  function failed(){
    box.innerHTML='<h1>暫時無法連線</h1><p>請檢查網路與瀏覽器儲存權限，重新載入後再試。</p><button class="betaGo">重新載入</button><button class="betaBack">返回單機試玩</button>';
    pick('.betaGo').onclick=()=>location.reload();
    pick('.betaBack').onclick=()=>location.assign(location.pathname);
  }
  box.textContent='連接內測伺服器…';
  connectBeta().then(c=>{api=c;return accountPage();}).catch(failed);
}

function betaSession(api,p,remote,changePassword) {
  const dialog=document.createElement('dialog');dialog.className='betaSheet betaDialog';
  dialog.innerHTML='<h1></h1><small></small><p role="status"></p><small>換樓時會自動同步。其他裝置登入時，本機會先同步再登出。</small><button class="betaGo">立即同步</button><button class="betaChange">變更密碼</button><button class="betaExit">同步並登出</button><button class="betaBack">回到遊戲</button>';
  const label=dialog.querySelector('[role=status]'),sync=dialog.querySelector('.betaGo'),leave=dialog.querySelector('.betaExit');
  const buttons=['clearAccount','storyAccount'].map(id=>document.getElementById(id));
  const warning=document.createElement('button');
  warning.id='betaWarning';warning.hidden=true;
  let disconnected=false;
  function report(status,last){
    if(status==='offline') disconnected=true;
    if(status==='saved' || queue?.halted) disconnected=false;
    if(disconnected && status==='pending') status='offline';
    const urgent=!['pending','saved','saving'].includes(status);
    for(const b of buttons)b.textContent=urgent?'同步異常':'雲端帳號';
    label.textContent=betaMessages[status]+'　·　上次儲存 '+betaTime(last);
    warning.hidden=!urgent;warning.textContent='雲端 · '+betaMessages[status];
    if(['denied','conflict','storage','invalid'].includes(status)){
      sync.disabled=true;dialog.querySelectorAll('.betaChange').forEach(b=>b.disabled=true);leave.textContent='返回登入頁';dialog.querySelector('.betaBack').hidden=true;
      if(!dialog.open) dialog.showModal();
    }
  }
  const queue=betaStore(p.uid,remote,sessionStorage,api.rpc,report);
  const sessionDraft=queue.pending;
  document.body.append(dialog,warning);
  dialog.querySelector('h1').textContent='內測帳號　'+p.account;
  dialog.querySelector('small').textContent='UID　'+p.uid;
  label.before(nicknameControl(api,p));
  report(queue.pending?'pending':'saved',remote.savedAt);
  let snapshot=()=>false,closing=false,frozen=false,checkpoint;
  for(const b of buttons)b.classList.add('betaMenu');
  buttons[1].hidden=false;
  for(const b of [...buttons,warning]) b.onclick=()=>{if(!dialog.open)dialog.showModal();};
  dialog.onkeydown=e=>e.stopPropagation();
  dialog.oncancel=e=>{if(closing || queue.halted)e.preventDefault();};
  dialog.querySelector('.betaBack').onclick=()=>{if(!closing)dialog.close();};
  let receiving=null,liveState;
  const drain=async()=>{
    if(receiving)await receiving.catch(()=>{});
    return snapshot() && await queue.flush(true)?queue.revision:false;
  };
  const ready=()=>!!liveState && !closing && !frozen && !receiving && !queue.halted;
  const inbox=mailboxControl(api,id=>{
    if(!ready())return {result:'busy'};
    receiving=receiveLetter(api,p,id,{snapshot,queue,state:liveState}).finally(()=>{receiving=null;});
    return receiving;
  },ready);
  document.getElementById('guideBook').before(inbox.button);
  sync.onclick=async()=>{await drain();};
  dialog.querySelector(':scope > .betaChange').onclick=()=>{if(!closing && !queue.halted)changePassword();};
  leave.onclick=async()=>{
    if(closing) return;
    closing=true;leave.disabled=true;
    try {
      if(!queue.halted){
        if(await drain()===false) return;
      } else if(queue.pending && !confirm('放棄本分頁未同步的進度並登出？伺服器資料會保留。'))return;
      await api.logout();
      sessionStorage.removeItem(betaDraftKey(p.uid));
      location.replace('?beta=1');return;
    } catch {label.textContent='無法完成登出，請稍後再試。';}
    finally {closing=false;leave.disabled=false;}
  };
  const flush=()=>{if(!closing && !frozen && !receiving && !queue.halted)void queue.flush();};
  window.addEventListener('online',flush);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)queueMicrotask(flush);});
  window.addEventListener('beforeunload',e=>{if(queue.pending && !closing && !frozen && !queue.halted){e.preventDefault();e.returnValue='';}});
  return {store:queue.store,get nickname(){return p.nickname;},starport:{...api.starport,save:drain},get suspended(){return frozen || closing || !!receiving || !!queue.halted;},
    get locked(){return this.suspended || dialog.open || inbox.open;},
    exchange(op,args){
      if(!ready())return Promise.resolve({result:'busy'});
      receiving=exchangeCall(api,queue,liveState,snapshot,op,args).finally(()=>{receiving=null;});
      return receiving;
    },
    freeze(value){frozen=value;},drain,
    attach(write,state){
      snapshot=write;liveState=state;
      checkpoint=betaCheckpoints(state,()=>{if(snapshot())flush();});
      if(!remote.revision || sessionDraft) flush();
    },
    checkpoint(state){checkpoint(state);}};
}
