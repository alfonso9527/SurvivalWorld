import { mailDialog, mailNode, mailDate, mailAttachments, mailIcon } from './mail-ui.js';

const mailNotes={
  new:'請先建立角色再領取。',draft:'請先同步本機進度再領取。',
  full:'附件已擁有、空間不足或職業不符。未領的物品會保留在信中。',
  busy:'請等角色存活且結束換樓或副本後再領取。',offline:'請先完成雲端同步後再領取。',
  conflict:'進度已變動，請重新載入最新存檔。',taken:'此信已領取，請重新整理。',
  invalid:'存檔驗證未通過，未領取。請先進入遊戲同步最新版本。',
  uncertain:'連線中斷，請重新載入確認領取結果。',denied:'請重新登入後查看信件。'
};
function openInbox(api,receive,counts){
  const {d,view,get,say,lock}=mailDialog('收件夾');
  const detail=mailNode('small','','mailCounts');
  get('h1').append(detail);
  let filter='all',pages=[],before=null;
  async function open(letter){
    say('');lock(true);
    try{
      if(!letter.read){
        const r=await api.rpc('mail_read',{id:letter.id});
        if(r.result!=='ok')throw Error();
        letter.read=true;counts(r);
      }
      view.innerHTML='<button class="mailReturn">‹ 所有信件</button><article class="mailPaper">'+
        '<small></small><h2></h2><div class="mailBody"></div><div class="mailCargo"></div></article><button class="betaGo mailTake"></button>';
      get('.mailReturn').onclick=list;get('.mailReturn').textContent=filter==='all'?'‹ 所有信件':'‹ 待領取';
      get('small').textContent='電梯管理處　·　'+mailDate(letter.sentAt);
      get('h2').textContent=letter.title;get('.mailBody').textContent=letter.body;
      const take=get('.mailTake');
      function draw(){
        mailAttachments(get('.mailCargo'),letter.gifts,letter.pending);
        const n=Object.keys(letter.pending).length;
        take.hidden=!Object.keys(letter.gifts).length;take.disabled=!n;
        take.textContent=n?'領取附件（'+n+'）':'已全部領取';
      }
      draw();d.scrollTop=0;
      take.onclick=async()=>{
        if(take.disabled)return;
        lock(true);say('正在確認存檔與附件…');
        try{
          const r=await receive(letter.id);
          if(r.result!=='ok'){
            say(mailNotes[r.result]??'無法領取，請更新收件夾後再試。');return;
          }
          letter.pending=r.pending;draw();
          say(Object.keys(r.pending).length?'可領的禮物已入帳。重複、容量不足或職業不符的附件仍在信中。':'禮物已領取，雲端進度已同步。');
          void counts();
        }catch{say('連線中斷，請重新整理收件夾。');}
        finally{lock(false);d.scrollTop=d.scrollHeight;}
      };
    }catch{say('無法讀取信件，請重新整理。');}
    finally{lock(false);}
  }
  async function list(){
    view.innerHTML='<nav><button data-box="all">所有信件</button><button data-box="waiting">待領取</button><button class="mailReload">重新整理</button></nav>'+
      '<div class="mailRows"></div><div class="mailPages"></div>';
    get('[data-box="'+filter+'"]').setAttribute('aria-current','page');
    for(const b of view.querySelectorAll('[data-box]'))b.onclick=()=>{filter=b.dataset.box;pages=[];before=null;void list();};
    get('.mailReload').onclick=()=>{pages=[];before=null;void list();};
    lock(true);say('正在收信…');
    try{
      const r=await api.rpc('mail_list',{filter,before});
      if(r.result!=='ok')throw Error();
      counts(r);say('');
      const rows=get('.mailRows');
      if(!r.letters.length)rows.append(mailNode('p',filter==='all'?'目前沒有來信':'目前沒有待領禮物','mailEmpty'));
      for(const l of r.letters.slice(0,20)){
        const b=mailNode('button','',l.read?'':'mailNew');
        const label=Object.keys(l.pending).length?'待領取':Object.keys(l.gifts).length?'已領取':l.read?'已讀':'新信';
        b.append(mailNode('strong',l.title),mailNode('small',mailDate(l.sentAt)),mailNode('span',label));
        b.onclick=()=>open(l);rows.append(b);
      }
      const prev=mailNode('button','上一頁'),next=mailNode('button','下一頁');
      if(pages.length){prev.onclick=()=>{before=pages.pop();void list();};get('.mailPages').append(prev);}
      if(r.letters.length>20){next.onclick=()=>{pages.push(before);before=r.letters[19].id;void list();};get('.mailPages').append(next);}
      d.scrollTop=0;
    }catch{say('無法收信，請確認網路後重新整理。');}
    finally{lock(false);}
  }
  void list();
  return d;
}

export function mailIndicator({unread=0,waiting=0}){
  const detail=[unread?'未讀 '+unread:'',waiting?'待領 '+waiting:''].filter(Boolean).join(' · ');
  return {detail,badge:unread?(unread>99?'99+':String(unread)):waiting?'領':''};
}

export function mailboxControl(api,receive,ready){
  const button=mailNode('button','','mailEntry');
  button.innerHTML=mailIcon+'<span>收件夾</span><b aria-hidden="true"></b>';
  button.type='button';button.setAttribute('aria-haspopup','dialog');
  button.title='收件夾';button.setAttribute('aria-label',button.title);
  let serial=0,dialog;
  const badge=button.querySelector('b');
  async function counts(value){
    const stamp=++serial;
    try{
      const r=value??await api.rpc('mail_status');
      if(stamp!==serial || r.result!=='ok')return;
      const {detail,badge:text}=mailIndicator(r);
      badge.textContent=text;
      badge.classList.toggle('mailPending',!r.unread && !!r.waiting);
      button.title=detail?'收件夾 · '+detail:'收件夾';
      button.setAttribute('aria-label',button.title);
      if(dialog?.open)dialog.querySelector('.mailCounts').textContent=detail;
    }catch{/* 計數暫時失敗時仍可手動開啟。 */}
  }
  button.onclick=()=>{
    if(!ready() || dialog)return;
    dialog=openInbox(api,receive,counts);
    dialog.addEventListener('close',()=>{dialog=null;},{once:true});
  };
  api.onMail(()=>{if(button.isConnected)void counts();});
  void counts();
  return {button,get open(){return !!dialog?.open;}};
}
