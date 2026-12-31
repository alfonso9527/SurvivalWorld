import { drawWarehouseItem } from '../assets/warehouse-icons.js';
import { revivalSeconds } from './revival-data.js';

export function revivalClock(s) {
  const clock=document.getElementById('reviveClock');
  if(!clock)return;
  const left=Math.min(revivalSeconds,Math.max(0,(s.reviveAt-Date.now())/1000));
  const label=String(Math.ceil(left));
  if(clock.textContent!==label)clock.textContent=label;
  document.getElementById('reviveTime').value=left;
}
export function revivalPanel(s) {
  const get=id=>document.getElementById(id);
  get('modal').dataset.page='dead';
  get('heading').textContent='復活卡已啟動';
  get('featureTip').hidden=get('confirm').hidden=get('clearAccount').hidden=get('secondary').hidden=true;
  get('feedback').textContent='已使用 1 張復活卡 · 隨身剩餘 '+s.hero.reviveCards+' 張';
  get('content').innerHTML='<section class="revivePanel"><canvas width="32" height="32" aria-hidden="true"></canvas>'+
    '<div role="timer"><strong id="reviveClock"></strong> 秒後在電梯復活</div>'+
    '<progress id="reviveTime" aria-label="復活倒數" max="'+revivalSeconds+'"></progress>'+
    '<span>原角色、裝備與背包全數保留</span></section>';
  drawWarehouseItem(get('content').querySelector('canvas'),'reviveCards');
  revivalClock(s);
}
