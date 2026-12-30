import { validNickname, nicknameHint } from '../supabase/functions/shared/nickname.js';

// 登入後及遊戲內共用同一個改名入口。只在雲端確認後更新顯示。
export function nicknameControl(api,profile){
  const row=document.createElement('div');
  row.className='betaNickname';
  row.innerHTML='<div><small>公開暱稱</small><strong></strong></div><button type="button" class="betaChange" aria-haspopup="dialog"></button>';
  const name=row.querySelector('strong'),edit=row.querySelector('button');
  function paint(){
    name.textContent=profile.nickname||'沿用旅人編號';
    edit.textContent=profile.nickname?'更改暱稱':'設定暱稱';
  }
  paint();
  edit.onclick=()=>{
    const dialog=document.createElement('dialog');
    dialog.className='betaSheet betaRename';
    dialog.setAttribute('aria-label',edit.textContent);
    dialog.innerHTML='<form><h1></h1><label>公開暱稱<input name="nickname" autocomplete="off" spellcheck="false" required></label>'+
      '<small></small><p role="status" aria-live="polite"></p><button class="betaGo">儲存暱稱</button>'+
      '<button type="button" class="betaBack">取消</button></form>';
    const form=dialog.querySelector('form'),input=form.elements.nickname,hint=form.querySelector('small');
    const message=form.querySelector('p'),save=form.querySelector('.betaGo'),cancel=form.querySelector('.betaBack');
    form.querySelector('h1').textContent=edit.textContent;
    hint.textContent=nicknameHint+'顯示在聊天、名單與戰報，請避開帳號或個資。改名不影響登入。';
    input.value=profile.nickname||'';
    input.oninput=()=>{message.textContent='';};
    cancel.onclick=()=>dialog.close();
    dialog.onkeydown=e=>e.stopPropagation();
    dialog.oncancel=e=>{if(save.disabled)e.preventDefault();};
    dialog.onclose=()=>dialog.remove();
    form.onsubmit=async e=>{
      e.preventDefault();
      const nickname=input.value.trim();
      if(!validNickname(nickname)){message.textContent=nicknameHint;input.focus();return;}
      if(nickname===profile.nickname){dialog.close();return;}
      save.disabled=cancel.disabled=input.disabled=true;
      message.textContent='正在儲存…';
      try{
        const r=await api.rpc('rename',{nickname});
        if(r.result==='ok' && r.nickname===nickname){
          profile.nickname=nickname;
          paint();api.refreshRoster();dialog.close();return;
        }
        message.textContent=r.result==='invalid'?nicknameHint:'目前登入已失效，請重新登入。';
      }catch{
        message.textContent='連線中斷，請重新送出相同暱稱確認。';
      }finally{save.disabled=cancel.disabled=input.disabled=false;}
    };
    document.body.append(dialog);dialog.showModal();input.select();
  };
  return row;
}
