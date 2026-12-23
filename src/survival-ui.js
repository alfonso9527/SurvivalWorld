import { walkDistance } from './street-distance.js';
import { collapsing } from './world.js';
import { atHaven } from './haven-data.js';
import { inCabin, needsActive, needSeconds } from './survival.js';
import { needRules, provisions, rationRules } from './provision-data.js';
import { packPlan, suggestedMeal, localSupply, needPriority } from './survival-plan.js';

const needNames={full:'飽足',drink:'水分'};
function supplyTime(seconds) {
  const left=Math.max(0,Math.ceil(seconds-1e-9));
  return Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
}
function lossNotice(p) {
  if(p.hp<=1) return '生命保底';
  return '失血倒數 '+Math.max(1,Math.ceil(needRules.damageSeconds-p.needs.exposure-1e-9))+'秒';
}
export function survivalAlert(s) {
  const p=s.hero,n=p.needs;
  if(!needsActive(s) || Math.min(n.full,n.drink)>needRules.low) return '';
  const key=needPriority(n,s);
  return n[key]?needNames[key]+' '+supplyTime(needSeconds(n,s)[key]):lossNotice(p);
}

function findSupplyText(s) {
  if(collapsing(s.floor)) return '世界正在崩塌，優先撤離。';
  const item=localSupply(s);
  if(!item) return s.floor.room>=0?'這裡沒有適合的散裝補給，先找出口回主街。':'附近沒有適合的散裝補給，回艙即可暫停消耗。';
  const side=Math.abs(item.dx)<16?'附近':item.dx<0?'左方':'右方';
  const height=item.dy<-30?'上層':item.dy>30?'下層':'';
  return side+height+' '+walkDistance(0,item.dx)+' 有'+provisions[item.id].name+'，靠近拾取。留意路障和崩塌。';
}
function reserveRow(s,action) {
  const {take,missing}=packPlan(s);
  const preview=take.map(k=>provisions[k].name+' × 1').join('、');
  const deficit=missing.map(k=>k==='full'?'餐食':'飲品').join('、');
  const status=preview?'從電梯箱帶走 '+preview:missing.length?'電梯箱補給不足':'背包已備妥餐食和飲品';
  return '<div><span>'+status+(deficit?'<small>還缺'+deficit+'，可到商店購買或用壁爐料理。</small>':'')+
    '</span>'+(preview?action('meal-pack','一鍵備糧'):'')+'</div>';
}
export function survivalPanel(s,action) {
  if(s.duel || s.floor.arena || s.floor.tutorial) return '';
  const p=s.hero,n=p.needs,t=needSeconds(n,s),cabin=inCabin(s),active=needsActive(s);
  const empty=!n.full || !n.drink,urgent=Math.min(n.full,n.drink)<=needRules.low;
  const heading=atHaven(s.floor)?'安全層 · 暫停消耗':cabin?'艙內整備 · 暫停消耗':active?'艙外探索':'整備中';
  const status=active && empty?lossNotice(p)+' · 回艙可暫停':heading;
  const rec=suggestedMeal(s);
  let tip='';
  if(rec) {
    const {id,after}=rec;
    const gain=['full','drink','mood'].filter(k=>after[k]>n[k])
      .map(k=>(needNames[k]||'心情')+' +'+(after[k]-n[k])).join('　');
    tip='<div><span>建議補給 · '+(p[id]?'隨身':'庫存')+'<small>'+gain+'</small></span>'+
      action('meal-use-'+id,'享用'+provisions[id].name)+'</div>';
  } else if(active && urgent) {
    tip='<div>隨身補給不足 · '+findSupplyText(s)+'</div>';
  }
  return '<section class="supplyPlan'+(urgent?' urgent':'')+'" aria-label="生存狀態"><strong>'+status+'</strong>'+
    '<small>出艙後預計耗盡　飽足 '+supplyTime(t.full)+'　水分 '+supplyTime(t.drink)+'</small>'+
    (cabin?reserveRow(s,action):'')+tip+'</section>';
}

export const rationHint='試玩備糧 · 餐食每份至少補飽足 '+rationRules.full+'，飲品每份至少補水分 '+rationRules.drink+'。各備一份，湯品可兼顧兩項。只提領缺項，不自動吃喝。';
