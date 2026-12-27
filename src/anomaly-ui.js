import { currentSignal, radioAboard, signalPoint, signalFood, signalOptions } from './anomaly.js';
import { signalFiles, signalPhases, signalPaths } from './anomaly-data.js';

function signalGuide(s,e) {
  if(!radioAboard(s)) return '訊號來自電梯 · 回到艙內再處理';
  if(s.hero.carry) return '先放下家具，再處理訊號';
  if(e.state==='path') {
    const x=signalPoint(e),distance=x-s.hero.x;
    return (Math.abs(distance)<=17?'落地站定':distance<0?'← 往左走':'往右走 →')+' · 光柱 '+(e.index+1)+' / '+signalPaths[e.id].length;
  }
  if(e.state==='fight') return '清除入侵者 · 剩 '+s.floor.enemies.filter(m=>m.radioAt===e.n && m.hp>0).length+' 名';
  if(e.state==='found'||e.state==='won') return '訊號已接通 · 領取報酬';
  if(e.state==='bond') return '電梯已甦醒 · 決定是否共生';
  return signalFiles[e.id][0];
}
export function signalBadge(el,s,blocked) {
  const e=!blocked && currentSignal(s);
  el.hidden=!e;
  if(!e) return;
  const label=signalGuide(s,e);
  if(el.lastElementChild.textContent!==label) el.lastElementChild.textContent=label;
  el.style.setProperty('--signal',signalFiles[e.id][4]);
}
export function signalPanel(s,trial,escapeText) {
  const a=s.elevator.radio,e=currentSignal(s),last=a?.log[0],id=e?.id??last?.id??'';
  const [title,group,code,line,tint]=signalFiles[id]??['等待訊號','','持續監聽','','#6ce2ff'];
  const picker=trial?'<div class="sigPicker"><label for="signalCase">試演不存檔</label><select id="signalCase">'+
    Object.entries(signalFiles).map(([k,v])=>'<option value="'+k+'"'+(id===k?' selected':'')+'>'+v[0]+'</option>').join('')+
    '</select><button type="button" data-act="signal-retry">重試</button></div>':'';
  const status=e?e.n+'F　/　'+signalPhases[e.phase]+'　/　'+group:'電梯通訊　/　'+(last?'已結案':'待機中');
  const copy=e?e.state==='bond'?'「如果你願意，我可以陪每一位繼承者走下去。」餵食已完成。只有親自確認才會永久改變電梯。':
    e.id==='warning' && s.floor.started?'你開過門了，門軸已經把晶片碾碎。還能回收錄音機。':line:
    last?escapeText(last.text):'第 12 層起，主動換樓可能收到異常訊號。按 Y 或點場景中的訊號查看，空手回艙後可回應。';
  const card='<div class="sigCard"><canvas id="signalArt" width="368" height="100" data-file="'+id+'" aria-hidden="true"></canvas>'+
    '<div class="sigTitle"><small>'+status+'</small><strong>'+title+'</strong><span>▮▮▮　'+code+'</span></div></div>';
  let body='';
  if(e) {
    const options=signalOptions(s,e);
    const lines=options.map(([k,label,desc])=>{
      const poor=signalFood(k) && !s.home.food;
      const danger=['fight','vent','accept'].includes(k);
      return '<button class="sigChoice'+(danger?' hazard':k==='job'?' special':'')+'" type="button" data-act="signal-'+k+'"'+(poor?' disabled':'')+'><b>'+label+'</b><span>'+
        (poor?'電梯箱缺少罐頭':desc)+(k==='fight'?'。可能永久死亡':'')+'</span></button>';
    }).join('');
    body=(lines?'<div class="sigOptions">'+lines+'</div>':'<div class="sigGuide">'+signalGuide(s,e)+'。按下方按鈕回到場景。</div>')+
      '<div class="sigTools"><span>電梯箱罐頭 '+s.home.food+'　·　門耐久 '+Math.ceil(s.elevator.door)+'</span>'+
      (radioAboard(s) && !s.hero.carry && e.state!=='fight'?'<button type="button" data-act="signal-skip">'+(e.state==='bond'?'拒絕共生':'放棄本次事件')+'</button>':'')+'</div>'+
      '<small class="sigNote">離開選單可稍後處理。前往新樓層會結束未完成的事件。</small>';
  }
  if(a?.heart) body+='<div class="sigGuide">♥ 永久共生 · 主動抵達新樓，門耐久 +8，最高 100。</div>';
  if(a?.next) body+='<div class="sigGuide">未完的訊息 · 從 '+a.next.due+'F 起，主動前往新的普通樓層接收。</div>';
  if(a?.log.length) body+='<details class="sigLog"><summary>電梯紀錄　'+a.log.length+' / 8</summary>'+
    a.log.map(l=>'<div><b>'+l.n+'F　'+signalFiles[l.id][0]+'</b>　'+escapeText(l.text)+'</div>').join('')+'</details>';
  return '<section class="sigPanel" style="--signal:'+tint+'">'+picker+card+'<p class="sigCopy">'+copy+'</p>'+body+'</section>';
}
