import { adminBox } from './beta-admin-actions.js';

export function betaContactArgs(t,discord,note){
  const id=discord.trim(),label=note.trim();
  if(!t?.id || t.used || t.revoked || t.manager || !/^[1-9][0-9]{16,19}$/.test(id) ||
     label.length>60 || /[\x00-\x1f\x7f]/.test(label)) return null;
  return {id:t.id,discord:id,note:label,before:t.discord??null,beforeNote:t.note??null};
}

export function editBetaContact(t,save){
  const d=adminBox('發放邀請碼 · '+t.suffix);
  d.insertAdjacentHTML('beforeend',`<small>從 Discord 複製收件人的數字 ID。請確認私訊對象再發碼，註冊後即鎖定。只供管理員查看。</small>
    <form><label>Discord 使用者 ID<input name="discord" type="text" inputmode="numeric" placeholder="17～20 位數字" maxlength="20" autocomplete="off" required></label>
    <label>玩家備註（選填）<input name="note" placeholder="例如朋友的暱稱" maxlength="60" autocomplete="off"></label>
    <p role="status"></p><button class="betaGo">儲存發放資料</button><button type="button" class="betaBack">取消</button></form>`);
  const form=d.querySelector('form'),items=form.elements;
  items.discord.value=t.discord||'';items.note.value=t.note||'';
  form.onsubmit=e=>{
    e.preventDefault();
    const args=betaContactArgs(t,items.discord.value,items.note.value);
    if(!args){d.querySelector('p').textContent='請輸入 17～20 位數字 ID，備註限 60 字。';return;}
    if(t.discord && args.discord!==t.discord && !confirm('確定更換收件人？若已經發出邀請碼，請撤銷並重新發放。'))return;
    d.close();save(args);
  };
  d.querySelector('.betaBack').onclick=()=>d.close();
  d.showModal();items.discord.focus();
}

const resetLabels={active:'有效',used:'已使用',revoked:'已撤銷',expired:'已過期',
  superseded:'已重發',changed:'已變更密碼',disabled:'已停用'};
export function betaResetText(value){
  if(!/^RP[0-9A-F]{32}$/.test(value))throw Error('重設碼格式錯誤');
  return 'RP-'+value.slice(2).match(/.{4}/g).join('-');
}

export function betaRecovery(t,api){
  const target={id:t.id,uid:t.uid,account:t.account};
  const d=adminBox('密碼救援 · '+t.account);
  d.classList.add('betaRescue');
  d.insertAdjacentHTML('beforeend',`<small class="betaRecipient"></small>
    <form><label>請貼上私訊者的 Discord 使用者 ID<input name="verify" type="text" inputmode="numeric" placeholder="請從對方的 Discord 複製" maxlength="20" autocomplete="off" required></label>
    <button class="betaGo">產生重設碼</button></form>
    <section class="betaSecret" hidden><small></small><textarea rows="2" aria-label="一次性重設碼" readonly spellcheck="false"></textarea>
      <button class="betaGo" type="button">複製重設碼</button></section>
    <p role="status" aria-live="polite"></p>
    <strong>最近 30 筆重設紀錄</strong><div class="betaLog"></div>
    <button type="button" class="betaBack">關閉</button>`);
  const get=s=>d.querySelector(s),form=get('form'),field=form.elements.verify,log=get('.betaLog');
  const secret=get('.betaSecret'),value=get('textarea'),say=txt=>{get('p').textContent=txt;};
  const time=v=>new Date(v).toLocaleString('zh-TW',{hour12:false});
  form.hidden=!t.discord || !t.enabled;
  get('.betaRecipient').textContent=!t.enabled?'帳號停用中，無法發碼。':!t.discord?'沒有發放時的 DC ID，無法驗證身分或發碼。':
    '僅限原收件人。重設碼只顯示一次，10 分鐘內有效，重新發碼會使舊碼失效。';
  let busy=false,expires=0,timer;
  const discard=()=>{value.value='';secret.hidden=true;clearTimeout(timer);};
  function render(events){
    log.replaceChildren();
    if(!events.length)log.textContent='尚無重設紀錄。';
    for(const e of events){
      const row=document.createElement('div'),s=document.createElement('small');
      const active=e.outcome==='active' && Date.parse(e.expiresAt)>Date.now();
      const state=e.outcome==='active'&&!active?'expired':e.outcome;
      s.textContent=time(e.issuedAt)+'　'+(e.issuer||'管理員')+'　'+resetLabels[state]+'\n'+
        (e.closedAt && state!=='expired'?'處理於 '+time(e.closedAt):'到期於 '+time(e.expiresAt));
      row.append(s);
      if(active){
        const button=document.createElement('button');
        button.type='button';button.className='betaDanger';button.textContent='撤銷';
        button.onclick=()=>{if(confirm('確定撤銷這組重設碼？'))void send('revoke_reset',{resetId:e.id});};
        row.append(button);
      }
      log.append(row);
    }
  }
  async function send(action,args={}){
    if(busy)return;
    busy=true;d.querySelectorAll('button').forEach(b=>b.disabled=true);say('處理中…');
    try{
      let note='';
      if(action){
        discard();
        const r=await api.rpc(action,{...target,...args});
        if(r.result!=='ok')note='資料已變動或驗證未通過，請重新核對。';
        else if(action==='issue_reset'){
          value.value=betaResetText(r.code);field.value='';
          secret.hidden=false;expires=Date.parse(r.expiresAt);
          get('.betaSecret small').textContent='請私訊交給原收件人。到期時間 '+time(r.expiresAt);
          timer=setTimeout(()=>{discard();void send();},Math.max(0,expires-Date.now()));
          note='重設碼已產生，關閉後無法再次查看。';
        }else note='已撤銷重設碼。';
      }
      const r=await api.rpc('reset_history',target);
      if(r.result!=='ok')throw Error();
      render(r.events);say(note);
    }catch{say('無法確認最新紀錄，請重新開啟並核對。');}
    finally{busy=false;d.querySelectorAll('button').forEach(b=>b.disabled=false);}
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const discord=field.value.trim();
    if(!discord || discord!==t.discord)return say('與邀請碼的原始 DC ID 不符，無法發碼。');
    if(confirm('已核對原收件人，確定為「'+t.account+'」產生一次性重設碼？'))void send('issue_reset',{discord});
  };
  get('.betaSecret button').onclick=async()=>{
    if(Date.now()>=expires){discard();return say('這組重設碼已過期。');}
    value.focus();value.select();
    try{await navigator.clipboard.writeText(value.value);say('已複製重設碼。請勿張貼在公開頻道。');}
    catch{say('已選取重設碼，請長按或按 Ctrl+C 複製。');}
  };
  get('.betaBack').onclick=()=>d.close();
  d.oncancel=e=>{if(busy)e.preventDefault();};
  d.addEventListener('close',discard);
  d.showModal();d.scrollTop=0;void send();
}
