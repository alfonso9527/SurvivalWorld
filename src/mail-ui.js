import { mailCatalog } from './mail-catalog.js';

export const mailIcon='<svg viewBox="0 0 24 22" width="25" height="23" aria-hidden="true"><path fill="#f5bf64" d="M1 4h22v16H1z"/><path fill="#89552f" d="M1 5l11 9L23 5v3l-11 9L1 8z"/><path fill="#fff1b3" d="M1 4h22L12 13z"/><path fill="#bb4b4e" d="M9 11h6v6H9z"/><path fill="#ffe8ac" d="M11 12h2v3h-2z"/></svg>';
export const mailDate=value=>new Date(value).toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
export function mailNode(tag,text,style=''){
  const el=document.createElement(tag);el.className=style;el.textContent=text;return el;
}
export function mailDialog(title,style=''){
  const d=document.createElement('dialog');
  d.className='betaSheet betaDialog mailWindow '+style;
  d.setAttribute('aria-label',title);
  d.innerHTML='<div class="mailTitle">'+mailIcon+'<h1></h1><button type="button" aria-label="關閉" class="mailClose">×</button></div>'+
    '<div class="mailView"></div><p role="status" aria-live="polite"></p>';
  const get=s=>d.querySelector(s),view=get('.mailView'),message=get('[role=status]');
  get('h1').textContent=title;
  let busy=false;
  const lock=v=>{
    // 換頁或領取會停用原按鈕，焦點留在對話框，避免 Esc 同時打開遊戲選單。
    if(v && d.matches(':modal'))d.focus({preventScroll:true});
    busy=v;d.toggleAttribute('aria-busy',v);get('.mailClose').disabled=v;view.inert=v;
  };
  get('.mailClose').onclick=()=>d.close();
  d.oncancel=e=>{if(busy)e.preventDefault();};d.onkeydown=e=>e.stopPropagation();
  d.onclose=()=>d.remove();
  document.body.append(d);d.showModal();
  return {d,get,view,lock,say:text=>{message.textContent=text;}};
}
export function mailAttachments(root,gifts,left=gifts,remove=null){
  const list=mailNode('div','','mailLoot');
  for(const [id,n] of Object.entries(gifts)){
    const name=mailCatalog().get(id)?.name??'未識別物品';
    const row=mailNode('div',''),done=!Object.hasOwn(left,id);
    row.append(mailNode('span',name),mailNode('b','× '+n.toLocaleString('zh-TW')));
    if(remove){
      const cut=mailNode('button','×');cut.type='button';cut.setAttribute('aria-label','移除'+name);cut.onclick=()=>remove(id);row.append(cut);
    }else if(done){row.className='mailTaken';row.append(mailNode('small','已領'));}
    list.append(row);
  }
  root.replaceChildren(list);
}
