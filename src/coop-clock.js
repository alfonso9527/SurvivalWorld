// 背景分頁沒有穩定的畫面更新。Worker 只負責喚醒，世界與按鍵一律在主執行緒處理。
export function coopClock(advance,away){
  let worker=null,timer=null,last=0,closed=false,hidden=false;
  function stop(){
    worker?.terminate();worker=null;
    if(timer!==null)clearInterval(timer);
    timer=null;
  }
  function pump(){
    if(closed || !hidden || !document.hidden)return;
    const now=performance.now(),dt=(now-last)/1000;
    if(dt<=0)return;
    last=now;
    // 裝置休眠後不可用最後一個按鍵推演整段離線時間。
    advance(Math.min(1,dt),now);
  }
  function fallback(){
    stop();
    if(!closed && hidden)timer=setInterval(pump,50);
  }
  function start(){
    if(!advance)return;
    let url;
    try{
      url=URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),40)'],{type:'text/javascript'}));
      const source=worker=new Worker(url);
      source.onmessage=()=>{if(source===worker)pump();};
      source.onerror=()=>{if(source===worker)fallback();};
    }catch{fallback();}
    finally{if(url)URL.revokeObjectURL(url);}
  }
  function change(){
    if(closed || hidden===document.hidden)return;
    hidden=document.hidden;
    stop();last=performance.now();
    away(hidden);
    if(hidden)start();
  }
  function close(){
    closed=true;stop();
    document.removeEventListener('visibilitychange',change);
    window.removeEventListener('pagehide',close);
  }
  document.addEventListener('visibilitychange',change);
  window.addEventListener('pagehide',close);
  change();
  return {pump,close};
}
