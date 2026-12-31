import { composeMail } from './mail-admin.js';
import { betaBackups } from './beta-backups.js';
import { editBetaContact, betaRecovery } from './beta-rescue.js';
import { betaMonitorData, betaMonitorWarning, drawBetaMonitor } from './beta-monitor.js';
import { showBetaCodes, confirmBetaRemoval } from './beta-admin-actions.js';

// 已兌換但帳號已刪除的碼只留在歷史紀錄，不列入玩家或可用碼。
export function betaRosterGroups(tickets){
  const available=[],players=[],history=[];
  for(const t of tickets){
    if(t.manager) continue;
    if(!t.used && !t.revoked) available.push(t);
    else history.push(t);
    if(t.used && t.uid && t.account) players.push(t);
  }
  return {available,players,history};
}
export function betaAdmin(root,api,profile,back,changePassword) {
  root.innerHTML=`<div class="betaAdminTitle"><h1>內測管理</h1><button class="betaMailOpen" type="button">贈送禮物</button><button class="betaMyBackups betaAssist" type="button">我的備份</button><button class="betaChange" type="button">變更密碼</button><button class="betaRefresh" type="button">重新整理</button></div>
    <nav aria-label="管理分類"><button data-group="available"></button><button data-group="players"></button><button data-group="history"></button><button data-group="monitor"></button></nav>
    <p class="betaLimit" role="alert" hidden></p>
    <section class="betaIssue">
      <form class="betaRow"><label>建立數量（1～50）<input name="count" type="number" min="1" max="50" required value="1"></label>
      <button class="betaGo">建立邀請碼</button></form>
      <button class="betaBatch" type="button" hidden>查看全部未使用碼</button>
      <small>發放前先登記 Discord 使用者 ID，忘記密碼才能核對。每組碼只發給一人。</small>
    </section>
    <p role="status" aria-live="polite"></p><div class="betaRoster"></div><section class="betaMonitor" hidden></section><button class="betaBack">回到帳號</button>`;
  const pick=s=>root.querySelector(s),message=pick('[role=status]'),roster=pick('.betaRoster'),form=pick('form');
  const tabs=root.querySelectorAll('[data-group]'),batch=pick('.betaBatch');
  const panel=pick('.betaMonitor'),limit=pick('.betaLimit');
  let snapshot=null,timer;
  const groups={available:'未使用',players:'玩家',history:'紀錄'};
  const empty={available:'目前沒有可發放的邀請碼。',players:'目前沒有一般玩家。',history:'尚無已使用或已撤銷的邀請碼。'};
  let working=false,selected='available',items=betaRosterGroups([]);
  const addButton=(parent,text,fn,style='')=>{
    const b=document.createElement('button');
    b.type='button';b.textContent=text;b.className=style;
    b.onclick=()=>{if(!working)fn();};parent.append(b);
  };
  function draw(){
    const monitoring=selected==='monitor';
    panel.hidden=!monitoring;roster.hidden=monitoring;
    const warning=betaMonitorWarning(snapshot);
    limit.textContent=warning?warning+'。請核對官方用量。':'';
    limit.hidden=!warning;
    pick('.betaIssue').hidden=selected!=='available';
    batch.hidden=!items.available.length;
    for(const tab of tabs){
      const key=tab.dataset.group;
      tab.textContent=key==='monitor'?'監控':groups[key]+' '+items[key].length;
      if(key===selected)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current');
    }
    roster.replaceChildren();
    if(monitoring){drawBetaMonitor(panel,snapshot);return;}
    for(const t of items[selected]){
      const row=document.createElement('div'),info=document.createElement('div'),buttons=document.createElement('div');
      const title=document.createElement('strong'),desc=document.createElement('small');
      const used=t.revoked?'已撤銷':t.account?'已使用 · '+t.account:'已使用 · 帳號已刪除';
      title.textContent='末四碼　'+t.suffix;
      desc.textContent=selected==='history'?used:'未使用';
      if(selected==='available'){
        addButton(buttons,t.discord?'編輯發放資料':'登記 DC ID',()=>editBetaContact(t,args=>update('bind_discord',args)));
        addButton(buttons,'查看與複製',()=>update('copy_invites',{id:t.id}));
        addButton(buttons,'撤銷',()=>{
          if(confirm('確認撤銷末四碼「'+t.suffix+'」的邀請碼？'))update('revoke',{id:t.id});
        });
      }else if(selected==='players'){
        title.textContent=t.account+'　·　'+(t.enabled?'正常':'已停用');
        desc.textContent=(t.savedAt?'儲存於 '+new Date(t.savedAt).toLocaleString('zh-TW'):'尚未存檔')+'　·　末四碼 '+t.suffix;
        const id=document.createElement('small');id.textContent='UID　'+t.uid;
        info.append(title,desc,id);
        if(t.uid!==profile.uid){
          if(t.enabled)addButton(buttons,'送禮',()=>composeMail(api,profile,t.uid),'betaAssist');
          addButton(buttons,'存檔備份',()=>betaBackups(t,api,update),'betaAssist');
          addButton(buttons,'密碼救援',()=>betaRecovery(t,api),'betaAssist');
          const label=t.enabled?'停用':'恢復';
          addButton(buttons,label,()=>{
            if(confirm('確認'+label+'「'+t.account+'」？'))update(t.enabled?'disable':'enable',{id:t.id});
          });
          addButton(buttons,'刪除帳號',()=>confirmBetaRemoval(t,profile,args=>update('delete_player',args)),'betaDanger');
        }
      }
      if(!info.childElementCount)info.append(title,desc);
      if(t.discord || selected==='players' || selected==='available'){
        const dc=document.createElement('small');
        dc.className='betaDiscord';
        dc.textContent=t.discord?'DC ID　'+t.discord+(t.note?'　·　'+t.note:''):'尚未登記 DC ID';
        info.append(dc);
      }
      row.append(info,buttons);roster.append(row);
    }
    if(!items[selected].length)roster.textContent=empty[selected];
  }
  // 只在監控頁仍開啟且可見時更新，不定時下載整份名冊。
  function schedule(){
    clearTimeout(timer);
    if(selected!=='monitor' || !root.contains(panel) || !root.isConnected) return;
    timer=setTimeout(()=>{if(document.hidden) schedule();else refresh();},60000);
  }
  async function refresh(){
    if(working || !root.contains(panel) || selected!=='monitor') return;
    working=true;root.setAttribute('aria-busy','true');
    message.textContent='更新監控資料…';
    try{
      const r=await api.rpc('monitor');
      snapshot=r.result==='ok'?betaMonitorData(r.monitor):null;
      message.textContent='';draw();
    }catch{
      message.textContent=snapshot?'更新失敗，仍顯示上次結果。':'';
      if(!snapshot) draw();
    }finally{working=false;root.removeAttribute('aria-busy');schedule();}
  }
  async function update(action,args){
    if(working) return;
    working=true;message.textContent='處理中…';root.setAttribute('aria-busy','true');
    let note='',changed=false;
    try {
      if(action){
        const r=await api.rpc(action,args);
        if(r.result!=='ok')note='資料已變動，請核對最新名單。';
        else if(action==='mint' || action==='copy_invites'){
          if(r.codes?.length) showBetaCodes(r.codes,action==='mint');
          else note='邀請碼已失效或無法取回，請核對最新狀態。';
        }else{
          changed=true;
          note=action==='delete_player'?'已永久刪除帳號「'+args.account+'」。':'已更新。';
        }
      }
      const r=await api.rpc('list');
      if(r.result!=='ok') throw Error();
      snapshot=betaMonitorData(r.monitor);items=betaRosterGroups(r.tickets);draw();message.textContent=note;
    } catch {
      message.textContent=(changed?note:'')+'無法確認最新名單，請重新整理後再操作。';
      snapshot=null;items=betaRosterGroups([]);draw();
    } finally {working=false;root.removeAttribute('aria-busy');}
  }
  pick('.betaBack').onclick=()=>{if(!working){clearTimeout(timer);back();}};
  pick('.betaMailOpen').onclick=()=>{if(!working)composeMail(api,profile);};
  pick('.betaMyBackups').onclick=()=>{if(!working)betaBackups(profile,api,update,true);};
  pick('.betaChange').onclick=()=>{if(!working)changePassword();};
  pick('.betaRefresh').onclick=()=>selected==='monitor'?refresh():update();
  batch.onclick=()=>update('copy_invites',{all:true});
  form.onsubmit=e=>{e.preventDefault();update('mint',{count:form.elements.count.valueAsNumber});};
  for(const tab of tabs)tab.onclick=()=>{
    if(working) return;
    clearTimeout(timer);
    selected=tab.dataset.group;message.textContent='';draw();
    if(selected==='monitor') void refresh();
  };
  draw();update();
}
