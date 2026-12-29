// 倒數只做提示，是否可以接管一律依伺服器在該次請求的判斷。
export function betaHandoffView(r,format){
  const ready=r.canTakeover===true;
  const saved=r.revision>0;
  const title=!ready?'正在換裝置':r.reason==='offline'?'舊裝置已離線':
    r.reason==='unreachable'?'舊裝置未回應':'同步尚未完成';
  const detail=saved?'上次雲端儲存　'+format(r.savedAt):'尚無雲端存檔。登入後可建立新角色。';
  const confirmText=saved?'確定使用上次雲端進度？舊裝置未上傳的變動將無法帶入。':
    '目前沒有雲端存檔。舊裝置上未同步的角色與進度無法帶入。確定接管帳號嗎？';
  return {ready,saved,title,detail,confirmText,
    button:saved?'使用上次雲端進度':'接管帳號並登入',
    seconds:ready?0:Number.isInteger(r.waitSeconds)?Math.max(0,Math.min(20,r.waitSeconds)):20};
}

// 優先讓舊裝置自動交接。未收到交接成功的回覆前，絕不自動放棄未上傳的進度。
export const awaitBetaLogin=async(api,box,first,format)=>{
  if(first?.result!=='waiting') return first;
  box.innerHTML=`<h1></h1><div class="betaCountdown" role="timer"><b></b><span><i></i></span></div>
    <p role="status"></p><small class="betaLastSave"></small>
    <button type="button" class="betaGo" hidden></button>
    <button type="button" class="betaBack">取消登入</button>`;
  const pick=s=>box.querySelector(s),force=pick('.betaGo'),cancel=pick('.betaBack');
  const countdown=pick('.betaCountdown'),time=pick('.betaCountdown b'),bar=pick('.betaCountdown i');
  let r=first,changed=false,deadline=Infinity;
  while(r.result==='waiting'){
    const view=betaHandoffView(r,format);
    pick('h1').textContent=view.title;
    pick('.betaLastSave').textContent=view.detail;
    pick('.betaLastSave').classList.toggle('empty',!view.saved);
    pick('p').textContent=(changed?'雲端進度或連線狀態已變更，請重新核對。':'')+
      (view.ready?'接管後舊裝置將無法繼續寫入。若仍有未上傳的進度，請先回到舊裝置恢復連線。':
        '請保持舊裝置連線，同步完成後會自動登入。若舊裝置已離線，會提早開放接管。');
    force.textContent=view.button;
    force.hidden=!view.ready;
    countdown.hidden=view.ready;
    deadline=view.ready?Infinity:Math.min(deadline,performance.now()+view.seconds*1000);
    const tick=()=>{
      const left=view.ready?0:Math.max(0,Math.ceil((deadline-performance.now())/1000));
      time.textContent=left?'最長再等 '+left+' 秒可選擇接管':'正在確認連線…';
      bar.style.width=left*5+'%';
    };
    tick();
    const clock=view.ready?null:setInterval(tick,250);
    const action=await new Promise(resolve=>{
      const delay=view.ready?3000:Math.min(1400,Math.max(300,view.seconds*1000));
      const timer=setTimeout(()=>resolve('claim'),delay);
      force.onclick=()=>{
        if(view.ready && confirm(view.confirmText)){clearTimeout(timer);resolve('takeover');}
      };
      cancel.onclick=()=>{clearTimeout(timer);resolve('cancel');};
    });
    force.disabled=cancel.disabled=true;
    try{
      if(action==='cancel'){await api.logout();return null;}
      r=await api.rpc(action,{revision:r.revision});
      changed=action==='takeover' && r.result==='waiting';
    }finally{
      clearInterval(clock);
      force.disabled=cancel.disabled=false;
    }
  }
  return r;
};
