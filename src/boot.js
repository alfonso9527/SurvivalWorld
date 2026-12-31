import { betaEntry } from './beta-entry.js';

// 資源下載完成只回傳尚未啟動的程式。逾時的舊請求即使晚到，也不會再開一份遊戲。
export function bootAsset(spec,again=false,timeout=30000){
  return new Promise((resolve,reject)=>{
    const css=spec.code==='CSS';
    const tag=document.createElement(css?'link':'script');
    const url=spec.url+(again?'&retry='+Date.now():'');
    let done=false;
    const finish=ok=>{
      if(done)return;
      done=true;clearTimeout(timer);
      tag.onload=tag.onerror=null;
      if(ok)resolve(css?true:tag.gameRuntime);
      else {tag.remove();reject(new Error(spec.code));}
    };
    const timer=setTimeout(()=>finish(false),timeout);
    tag.onload=()=>finish(css || typeof tag.gameRuntime?.startAdventure==='function');
    tag.onerror=()=>finish(false);
    tag.integrity=spec.integrity;
    if(css){tag.rel='stylesheet';tag.href=url;}
    else {tag.async=true;tag.src=url;}
    document.head.append(tag);
  });
}
export async function bootDownload(spec,notify,load=bootAsset){
  try{return await load(spec);}
  catch{
    notify(spec.title+'下載中斷，正在重試…');
    return load(spec,true);
  }
}
export function isBetaEntry(location){
  const params=new URLSearchParams(location.search);
  return params.get('beta')==='1' && !params.has('training') && location.protocol!=='file:';
}
export function bootGame(config){
  const panel=document.getElementById('boot');
  const game=document.getElementById('game');
  const status=document.getElementById('bootStatus');
  const text=status.querySelector('span'),meter=status.querySelector('progress');
  const beta=isBetaEntry(location);
  let failed=false;
  const showError=code=>{
    if(failed)return;
    failed=true;
    const reasons={
      AUTH:'登入元件無法使用，請檢查網路與瀏覽器的儲存權限。',
      CSS:'遊戲介面下載失敗，請確認連線後重試。',
      GAME:'遊戲程式未能載入，請重新整理或使用最新版瀏覽器。',
      START:'遊戲啟動失敗，請重新整理。若仍無法進入，請回報下方錯誤碼。'
    };
    document.getElementById('bootNote').textContent=reasons[code]||reasons.START;
    document.getElementById('bootCode').textContent='SW-'+(reasons[code]?code:'START')+' · v'+config.version;
    panel.querySelector('section').append(status);
    status.hidden=true;panel.hidden=false;
    document.getElementById('bootRetry').hidden=false;
    document.getElementById('betaGate')?.setAttribute('inert','');
  };
  const notify=msg=>{if(!failed)text.textContent=msg;};
  const pending=new Set(beta?['介面','遊戲','登入元件']:['介面','遊戲']);
  meter.max=pending.size;
  function mark(name){
    if(name)pending.delete(name);
    meter.value=meter.max-pending.size;
    notify(pending.size?'正在載入'+[...pending].join('、')+'　'+meter.value+' / '+meter.max:'準備完成');
    if(!pending.size)status.hidden=true;
  }
  mark();
  const get=spec=>bootDownload(spec,notify).then(result=>{mark(spec.title);return result;});
  const ready=Promise.all([get(config.css),get(config.game)]).then(([,runtime])=>runtime);
  ready.catch(error=>showError(error.message==='CSS'?'CSS':'GAME'));
  if(beta){
    try{
      const login=betaEntry(config.version,ready,showError,status);
      panel.hidden=true;
      login.then(()=>mark('登入元件'),()=>showError('AUTH'));
    }catch{showError('AUTH');}
  }else{
    ready.then(runtime=>{
      if(failed)return;
      game.hidden=false;
      runtime.startAdventure();
      panel.hidden=true;
    }).catch(()=>showError('START'));
  }
}
