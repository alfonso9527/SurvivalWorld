import { mailCatalog } from './mail-catalog.js';
import { mailDialog, mailNode, mailDate, mailAttachments } from './mail-ui.js';

export function composeMail(api,profile,chosen){
  const {d,get,view,say,lock}=mailDialog('贈送禮物','mailCompose');
  let roster=[];
  const selected=new Set(chosen?[chosen]:[]),stock=mailCatalog(),gifts={};
  view.innerHTML=`<nav><button class="mailWrite" aria-current="page">寄信</button><button class="mailSent">寄送紀錄</button></nav>
    <section class="mailEdit">
      <div class="mailWho"><div class="mailLine"><b>收件人</b><small></small><button class="mailAll">全選玩家</button><button class="mailNone">清除</button></div>
        <input type="search" aria-label="搜尋帳號" placeholder="搜尋帳號、暱稱或 UID"><div class="mailPeers"></div></div>
      <label>主旨<input maxlength="60" name="subject" value="來自電梯管理處的禮物"></label>
      <label>信件內容<textarea name="note" rows="2" maxlength="1000" placeholder="寫給倖存者的話"></textarea></label>
      <div class="mailStock"><b>選擇附件</b><div class="mailFind"><select aria-label="物品類別"></select>
        <input type="search" placeholder="搜尋物品、階級或名稱" aria-label="搜尋物品"></div>
        <select class="mailChoice" aria-label="選擇禮物"></select>
        <div class="mailLine"><label>每人數量<input type="number" min="1" step="1" value="1" name="amount" inputmode="numeric"></label>
          <button class="mailAdd">＋ 加入附件</button></div>
        <small>可附 20 種物品。限持品每人 1 件，無附件可寄純文字信。</small></div>
      <div class="mailCart"></div><button class="betaGo mailReview">核對收件人與附件</button>
    </section><section class="mailReviewPage" hidden></section><section class="mailHistory" hidden></section>`;
  const edit=get('.mailEdit'),review=get('.mailReviewPage'),history=get('.mailHistory');
  const query=get('.mailWho input'),group=get('.mailFind select'),search=get('.mailFind input'),choice=get('.mailChoice'),amount=get('[name=amount]');
  const write=get('.mailWrite'),sent=get('.mailSent'),nav=get('nav');
  function screen(which){
    for(const part of [edit,review,history])part.hidden=part!==which;
    nav.hidden=which===review;
    for(const b of [write,sent])b.removeAttribute('aria-current');
    (which===edit?write:sent).setAttribute('aria-current','page');
    say('');d.scrollTop=0;
  }
  const account=t=>t.account+(t.uid===profile.uid?'（自己）':t.manager?'（管理員）':'');
  function count(){get('.mailWho small').textContent='已選 '+selected.size+' 位';}
  function names(){
    const target=get('.mailPeers'),key=query.value.trim().toLowerCase();
    target.replaceChildren();
    for(const t of roster){
      if(key && !t.account.toLowerCase().includes(key) && !(t.nickname??'').toLowerCase().includes(key) && !t.uid.includes(key))continue;
      const label=mailNode('label',''),check=document.createElement('input');
      check.type='checkbox';check.checked=selected.has(t.uid);check.value=t.uid;
      check.onchange=()=>{if(check.checked)selected.add(t.uid);else selected.delete(t.uid);count();};
      label.title=t.uid;label.append(check,mailNode('span',account(t)+(t.nickname?' · '+t.nickname:'')));target.append(label);
    }
    if(!target.children.length)target.textContent='找不到符合的帳號';
    count();
  }
  query.oninput=names;
  get('.mailAll').onclick=()=>{for(const t of roster)if(!t.manager)selected.add(t.uid);query.value='';names();};
  get('.mailNone').onclick=()=>{selected.clear();names();};
  lock(true);say('讀取收件名單…');
  api.rpc('mail_people').then(r=>{
    if(r.result!=='ok')throw Error();
    roster=r.people;
    if(chosen && !roster.some(t=>t.uid===chosen))selected.clear();
    names();say('');lock(false);
  }).catch(()=>{lock(false);get('.mailReview').disabled=true;say('無法讀取收件名單，請關閉後再試。');});
  group.add(new Option('全部類別',''));
  for(const g of new Set([...stock.values()].map(o=>o.group)))group.add(new Option(g,g));
  function quantity(){
    const o=stock.get(choice.value);
    amount.max=o?.max??1;amount.disabled=!o || o.max===1;
    amount.value='1';get('.mailAdd').disabled=!o;
  }
  function choices(){
    const words=search.value.trim().toLowerCase().split(/\s+/);
    const options=document.createDocumentFragment();
    for(const o of stock.values()){
      if(group.value && o.group!==group.value)continue;
      const key=(o.group+o.name+o.id).toLowerCase().replaceAll(' ','');
      if(words.every(k=>key.includes(k)))options.append(new Option(o.name,o.id));
    }
    if(!options.childNodes.length)options.append(new Option('找不到符合的物品',''));
    choice.replaceChildren(options);quantity();
  }
  group.onchange=choices;search.oninput=choices;choice.onchange=quantity;choices();
  const cart=()=>mailAttachments(get('.mailCart'),gifts,gifts,id=>{delete gifts[id];cart();});
  function error(text){say(text);d.scrollTop=d.scrollHeight;}
  get('.mailAdd').onclick=()=>{
    const id=choice.value,o=stock.get(id),n=amount.valueAsNumber,total=(gifts[id]??0)+n;
    if(!o || !Number.isSafeInteger(n) || n<=0 || total>o.max)return error('此項每人可附 1～'+o.max+' 件，包含已加入的數量。');
    if(!gifts[id] && Object.keys(gifts).length>=20)return error('一封信最多 20 種附件。');
    gifts[id]=total;cart();say('');
  };
  get('.mailReview').onclick=()=>{
    const title=get('[name=subject]').value.trim(),body=get('[name=note]').value.trim();
    if(!selected.size)return error('請勾選收件人。');
    if(!title || !body && !Object.keys(gifts).length)return error('請填寫主旨，並加入附件或填寫內容。');
    const args={operation:crypto.randomUUID(),title,body,gifts:{...gifts},to:[...selected]};
    screen(review);
    review.innerHTML='<b></b><div class="mailNames"></div><article class="mailPaper"><h2></h2><div class="mailBody"></div><div class="mailCart"></div></article>'+
      '<small>每人各收到一份，寄出後無法撤回。</small><div class="mailLine"><button>返回編輯</button><button class="betaGo mailSend">確認寄出</button></div>';
    review.querySelector('b').textContent='收件人共 '+selected.size+' 位';
    get('.mailNames').textContent=roster.filter(t=>selected.has(t.uid)).map(account).join('、');
    get('h2').textContent=title;get('.mailBody').textContent=body;
    mailAttachments(review.querySelector('.mailCart'),gifts);
    const back=review.querySelector('button'),send=get('.mailSend');
    back.onclick=()=>screen(edit);
    send.onclick=async()=>{
      lock(true);say('正在寄送…');
      try{
        const r=await api.rpc('mail_send',args);
        if(r.result!=='ok'){
          error(r.result==='roster'?'名單已變動，請關閉並重新整理後台。未寄出。':'無法寄出，請核對權限、收件人與附件。');return;
        }
        review.replaceChildren(mailNode('h2','寄送成功'),mailNode('p',r.count+' 位收件人已收到「'+title+'」。'));
        const done=mailNode('button','完成','betaGo');done.onclick=()=>d.close();review.append(done);say('');
      }catch{
        back.disabled=true;send.textContent='重試原批次';
        error('尚未確認寄送結果，重試原批次不會重複發放。');
      }finally{lock(false);}
    };
  };
  write.onclick=()=>screen(edit);
  sent.onclick=async()=>{
    screen(history);lock(true);history.replaceChildren();say('讀取寄送紀錄…');
    try{
      const r=await api.rpc('mail_history');
      if(r.result!=='ok')throw Error();
      say(r.letters.length?'顯示最近 20 批寄送紀錄。':'尚未寄送信件。');
      for(const l of r.letters){
        const row=mailNode('details','','mailPaper'),info=mailNode('summary',l.title),detail=mailNode('div','');
        const status=mailDate(l.sentAt)+'　寄出 '+l.count+' · 已讀 '+l.read+(Object.keys(l.gifts).length?' · 領完 '+l.claimed:'');
        row.append(info,mailNode('small',status),mailNode('div',l.accounts.join('、'),'mailNames'),detail);mailAttachments(detail,l.gifts);history.append(row);
      }
    }catch{say('無法取得寄送紀錄。');}
    finally{lock(false);}
  };
}
