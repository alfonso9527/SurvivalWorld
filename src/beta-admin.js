// 所有指令在伺服器再次驗證管理權限。邀請碼原文只在建立時回傳一次。
export function betaAdmin(root,api,profile,back) {
  root.innerHTML=`<h1>內測管理</h1>
    <form class="betaRow"><label>邀請碼數量<input name="count" type="number" min="1" max="50" required value="1"></label>
    <button class="betaGo">建立邀請碼</button></form>
    <section hidden><p>請立即複製保存，離開後只能查詢末四碼。</p>
      <textarea aria-label="新邀請碼" readonly rows="4"></textarea><button type="button">複製全部</button></section>
    <p role="status"></p><div class="betaRoster"></div><button class="betaBack">回到帳號</button>`;
  const pick=s=>root.querySelector(s),message=pick('[role=status]'),codes=pick('textarea');
  const roster=pick('.betaRoster'),form=pick('form');
  let working=false;
  pick('.betaBack').onclick=()=>{if(!working)back();};
  pick('section button').onclick=async()=>{
    codes.select();
    try {await navigator.clipboard.writeText(codes.value);message.textContent='已複製。';}
    catch {message.textContent='已選取全部邀請碼，請手動複製。';}
  };
  async function update(action,args){
    if(working) return;
    working=true;message.textContent='處理中…';form.querySelector('button').disabled=true;
    try {
      if(action){
        const r=await api.rpc(action,args);
        if(r.result!=='ok') throw Error();
        if(action==='mint'){
          codes.value=r.codes.map(c=>'SW-'+c.slice(2).match(/.{4}/g).join('-')).join('\n');
          pick('section').hidden=false;
        }
      }
      const r=await api.rpc('list');
      if(r.result!=='ok') throw Error();
      roster.replaceChildren();
      message.textContent='已註冊 '+r.tickets.filter(t=>t.used).length+' 人　·　可用 '+r.tickets.filter(t=>!t.used && !t.revoked).length+' 組';
      for(const t of r.tickets){
        const row=document.createElement('div'),name=document.createElement('span');
        name.textContent='…'+t.suffix+'　'+(t.revoked?'已撤銷':!t.used?'未使用':t.account?
          t.account+' · '+(t.enabled?'正常':'停用')+' · '+(t.savedAt?'存檔 '+new Date(t.savedAt).toLocaleString('zh-TW'):'尚未存檔')+'　'+t.uid:'已使用');
        row.append(name);
        if(!t.revoked && (!t.used || t.uid && t.uid!==profile.uid)){
          const button=document.createElement('button');
          button.textContent=!t.used?'撤銷':t.enabled?'停用':'恢復';
          button.onclick=()=>{
            if(!working && confirm('確認'+button.textContent+'「'+(t.account||'末四碼 '+t.suffix)+'」？'))
              update(!t.used?'revoke':t.enabled?'disable':'enable',{id:t.id});
          };
          row.append(button);
        }
        roster.append(row);
      }
    } catch {message.textContent='無法完成操作，請回到帳號重新檢查狀態。';}
    finally {working=false;form.querySelector('button').disabled=false;}
  }
  form.onsubmit=e=>{
    e.preventDefault();
    if(codes.value && !confirm('已保存上一批邀請碼了嗎？新的一批會取代畫面上的清單。')) return;
    update('mint',{count:form.elements.count.valueAsNumber});
  };
  update();
}
