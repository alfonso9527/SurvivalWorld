import { adminBox } from './beta-admin-actions.js';
import { JOBS } from './careers.js';
import { summonLevel } from './summon-data.js';
import { MEDIUM } from './divine-data.js';

export function betaBackupLabel(s){
  if(!s?.savedAt)return '尚未同步存檔';
  const time=new Date(s.savedAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false});
  if(!s.valid)return time+' · 資料格式異常';
  const role=s.job===null?'未選職':JOBS[s.job]?.name??'未知職業';
  const {tier,level}=summonLevel(s.rank);
  return time+' · '+s.floor+' 樓 · '+role+' · '+(s.job===MEDIUM?'固定等級':tier+' 階 '+level+' 級')+(s.dead?' · 已死亡':'');
}
export function betaRestoreArgs(target,current,choice,typed){
  if(!target.account || target.account!==typed || !choice?.valid || choice.same || !choice.id ||
     !(choice.revision<current.revision))return null;
  return {uid:target.uid,id:target.id,account:target.account,confirm:typed,backupId:choice.id,revision:current.revision};
}
export function betaBackups(ticket,api,update,own=false){
  const {account,uid,id}=ticket,target={account,uid,id};
  const d=adminBox('存檔備份 · '+account);
  d.classList.add('betaBackups');
  const message=document.createElement('p'),body=document.createElement('section');
  message.setAttribute('role','status');
  d.append(message,body);
  let busy=false;
  d.oncancel=e=>{if(busy)e.preventDefault();};
  function button(parent,label,fn,style=''){
    const b=document.createElement('button');
    b.type='button';b.textContent=label;b.className=style;
    b.onclick=()=>{if(!busy)fn();};parent.append(b);
    return b;
  }
  function reset(note){
    message.textContent=note;body.replaceChildren();d.scrollTop=0;
  }
  function row(title,s,style=''){
    const card=document.createElement('div'),info=document.createElement('div');
    const name=document.createElement('strong'),line=document.createElement('small');
    name.textContent=title+(s.revision?' · #'+s.revision:'');
    const label=betaBackupLabel(s);
    if(s.savedAt && s.valid){
      const [time,...details]=label.split(' · ');
      line.append(time,Object.assign(document.createElement('span'),{textContent:details.join(' · ')}));
    }else line.textContent=label;
    info.append(name,line);card.className='betaBackupRow '+style;card.append(info);
    body.append(card);return card;
  }
  function footer(){
    const bar=document.createElement('div');bar.className='betaRow';body.append(bar);
    button(bar,'關閉',()=>d.close());
    button(bar,'重新整理',()=>load(),'betaAssist');
  }
  function show(page,note){
    reset(note);
    row(page.online?'目前進度 · 近期在線':'目前進度',page.current,'betaCurrent');
    const tip=document.createElement('small');
    tip.textContent='台灣時間 · 保留最近 5 份自動備份及上次還原前的進度。'+(page.backups.length?'':'目前沒有可選的備份。');
    body.append(tip);
    const kinds={first:'首次同步',floor:'換樓',hero:'更換角色',death:'死亡前已同步',before_restore:'上次還原前'};
    for(const s of page.backups){
      const card=row(kinds[s.kind]||'備份',s,s.kind==='before_restore'?'betaSafety':'');
      const can=betaRestoreArgs(target,page.current,s,account);
      button(card,can?'選擇':s.same?'同目前':'不可用',()=>review(page,s),'betaAssist').disabled=!can;
    }
    footer();
  }
  async function load(note=''){
    busy=true;reset(note||'讀取備份中…');
    try{
      const page=await api.rpc('backup_list',target);
      if(!d.open)return;
      if(page.result==='ok')show(page,note);
      else {reset('帳號或權限已變更，請重新核對名單。');footer();}
    }catch{reset(note+' 無法取得最新備份，請重新整理。');footer();}
    finally{busy=false;}
  }
  function review(page,s){
    reset('僅供異常救援，角色正常死亡仍為永久死亡。');
    row('目前進度',page.current,'betaCurrent');
    row('選定進度',s,'betaSafety');
    const warning=document.createElement('p'),form=document.createElement('form');
    warning.textContent=(page.online?'近期在線，請先確認已同步並停止遊玩。':'')+
      '角色、電梯與家園都會回到選定時間。所有裝置須重新登入，未同步進度無法帶回。此次會保存目前進度，取代上次還原前的副本。';
    form.innerHTML='<label>請輸入完整帳號確認<input name="confirmBackup" required autocomplete="off" autocapitalize="none" spellcheck="false"></label><div class="betaRow"><button type="button">返回</button><button class="betaDanger" disabled>確認還原</button></div>';
    body.append(warning,form);
    const field=form.elements.confirmBackup,submit=form.querySelector('.betaDanger');
    form.querySelector('button').onclick=()=>show(page,'');
    const args=()=>betaRestoreArgs(target,page.current,s,field.value);
    field.oninput=()=>{submit.disabled=!args();};
    form.onsubmit=async e=>{
      e.preventDefault();
      const data=args();
      if(busy||!data)return;
      busy=true;reset('正在保存目前進度並還原…');
      try{
        const r=await api.rpc('backup_restore',data);
        if(r.result!=='ok'){
          reset(r.result==='conflict'?'進度已變動，未還原。請重新整理後核對。':'帳號或備份已變動，未還原。請重新核對。');
          footer();return;
        }
        if(own){
          api.forget();
          sessionStorage.setItem('sw-beta-notice','雲端存檔已還原，請重新登入。');
          location.replace('?beta=1');return;
        }
        void update();
        await load('已還原至 #'+s.revision+'，請玩家重新登入。選擇「上次還原前」可撤回本次還原。');
      }catch{reset('無法確認還原結果，請重新整理並核對目前版本，避免重複操作。');footer();}
      finally{busy=false;}
    };
  }
  d.showModal();void load();
}
