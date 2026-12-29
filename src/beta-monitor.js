// 免費方案的參考線採十進位 MB、GB。官方帳期與用量以 Supabase Usage 為準。
const betaLimits={databaseBytes:500000000,monthBytes:5000000000};
const betaDigits=n=>n.toLocaleString('zh-TW');
const betaDay=value=>/^\d{4}-\d{2}-\d{2}$/.test(value) && typeof value==='string';

export function betaBytes(n){
  if(n===null) return '—';
  const scale=n>=1e9?3:n>=1e6?2:n>=1000?1:0;
  const unit=['B','KB','MB','GB'][scale];
  return (n/1000**scale).toLocaleString('zh-TW',{maximumFractionDigits:2})+' '+unit;
}
export function betaGauge(key,bytes){
  const limit=betaLimits[key];
  const percent=bytes/limit*100;
  const level=bytes>=limit?'over':bytes>=limit*.8?'warn':'';
  const label=bytes>0 && percent<.1?'<0.1%':(Math.floor(percent*10)/10)+'%';
  return {level,label,width:Math.min(100,percent),limit};
}
export function betaMonitorData(r){
  const count=n=>Number.isSafeInteger(n) && n>=0;
  if(!r || !Number.isFinite(Date.parse(r.checkedAt)) || !betaDay(r.started) ||
    ![r.online,r.onlineManagers,r.players,r.managers,r.saved,r.databaseBytes,r.monthBytes].every(count) ||
    (r.saved?!count(r.averageBytes):r.averageBytes!==null) || r.onlineManagers>r.online ||
    r.onlineManagers>r.managers || r.online-r.onlineManagers>r.players ||
    !Array.isArray(r.week) || r.week.length!==7 ||
    !r.week.every(d=>betaDay(d?.day) && (d.writes===null || count(d.writes))) ||
    !count(r.week.at(-1).writes)) return null;
  return r;
}

export function betaMonitorWarning(r){
  if(!r) return '';
  return [['databaseBytes','資料庫容量'],['monthBytes','本月回傳估算']].map(([key,name])=>{
    const gauge=betaGauge(key,r[key]);
    if(!gauge.level) return '';
    return name+'已達免費額度的 '+gauge.label;
  }).filter(Boolean).join('，');
}

function betaMeter(r,key,title){
  const g=betaGauge(key,r[key]);
  const note=g.level==='over'?'達到參考上限':g.level?'達到 80% 警戒線':'';
  return `<div class="betaMeter ${g.level}">
    <div><b>${title}</b><strong>${g.label}</strong></div>
    <div class="betaTrack" aria-hidden="true"><i style="width:${g.width}%"></i></div>
    <small>${betaBytes(r[key])} / ${betaBytes(g.limit)}${note?'　'+note:''}</small>
  </div>`;
}
export function drawBetaMonitor(panel,r){
  if(!r){
    panel.innerHTML='<p>暫時無法讀取監控資料，請按「重新整理」再試。</p>';
    return;
  }
  const time=new Date(r.checkedAt).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',
    month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const peak=Math.max(1,...r.week.map(d=>d.writes??0));
  const week=r.week.map(({day,writes})=>{
    const height=writes?Math.max(5,writes/peak*100):0;
    return `<li><b>${writes===null?'—':betaDigits(writes)}</b>
      <div><i style="height:${height}%"></i></div>
      <small>${day.slice(5).replace('-','/')}</small></li>`;
  }).join('');
  const start=r.started.slice(0,7)===r.week.at(-1).day.slice(0,7)?r.started.slice(5).replace('-','/'):'本月 1 日';
  panel.innerHTML=`<div class="betaWatchTitle"><h2>伺服器監控</h2><small>台灣時間 ${time}</small></div>
    <div class="betaNumbers">
      <div><span>目前在線</span><strong>${betaDigits(r.online)}</strong><small>含管理員 ${betaDigits(r.onlineManagers)} 人</small></div>
      <div><span>註冊玩家</span><strong>${betaDigits(r.players)}</strong><small>另有 ${betaDigits(r.managers)} 位管理員</small></div>
      <div><span>平均存檔大小</span><strong>${betaBytes(r.averageBytes)}</strong><small>${r.saved?betaDigits(r.saved)+' 份雲端存檔':'尚無雲端存檔'}</small></div>
      <div><span>今日存檔</span><strong>${betaDigits(r.week.at(-1).writes)}</strong><small>成功寫入次數</small></div>
    </div>
    <div class="betaMeters">${betaMeter(r,'databaseBytes','資料庫使用量')}${betaMeter(r,'monthBytes','本月對外流量估算')}</div>
    <div class="betaWeek"><div class="betaWatchTitle"><b>近七日存檔次數</b><small>— 尚未統計</small></div>
      <ol aria-label="每日成功寫入次數">${week}</ol>
    </div>
    <small>在線人數依最近 150 秒有回應的有效登入估算。此頁每分鐘更新，存檔統計含管理員。</small>
    <small>流量自 ${start} 起按遊戲回傳資料估算，含星港名單、位置及聊天，未含登入驗證、即時通知、連線檢查及監控查詢。每月 1 日歸零，與官方帳期及用量可能不同。</small>
    <a class="betaUsageLink" target="_blank" rel="noopener noreferrer">查看 Supabase 官方用量 ↗</a>`;
  // 僅在線上的內測後台提供官方帳務連結。
  panel.querySelector('.betaUsageLink').href='https://supabase.com/dashboard/org/_/usage';
}
