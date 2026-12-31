import { portDistricts } from './plaza-data.js';
import { portMember, portQuote, portSpares, portName, settlePort } from './plaza-trade.js';
import { coinBalance } from './coins.js';
import { stored, capacity } from './workshop.js';

export function setupDeal(s,write,report,stop) {
  const modal=document.createElement('dialog');
  modal.id='portDeal';
  modal.setAttribute('aria-labelledby','portPartner');
  modal.innerHTML='<div class="portHead"><strong id="portPartner"></strong><button aria-label="關閉交易">✕</button></div>'+
    '<div class="portBalance"></div><div class="portModes"></div><div class="portQty">'+
    '<button aria-label="減少數量">−</button><b></b><button aria-label="增加數量">＋</button></div>'+
    '<select aria-label="交換備用裝備"></select><div class="portPair"></div>'+
    '<div class="portReason" role="status"></div><div class="portSubmit"><button>取消</button><button>確認交易</button></div>';
  document.body.append(modal);
  const find=q=>modal.querySelector(q);
  const [cancel,confirm]=find('.portSubmit').children;
  const modes=find('.portModes'),qtyBar=find('.portQty'),choice=find('select'),reason=find('.portReason');
  const [less,total,more]=qtyBar.children;
  const actions={buy:'買入',sell:'賣出',swap:'換物',suit:'換裝'};
  let who,channel,op,qty,order;
  for(const [key,label] of Object.entries(actions)) {
    const b=document.createElement('button');
    b.textContent=label;b.dataset.op=key;
    b.onclick=()=>{op=key;qty=1;refresh();};
    modes.append(b);
  }
  function close() {
    order=null;
    if(!modal.open) return;
    modal.close();
    if(!document.querySelector('dialog[open]')) document.getElementById('screen').focus();
  }
  cancel.onclick=find('.portHead button').onclick=close;
  modal.addEventListener('cancel',()=>{order=null;});
  less.onclick=()=>{qty--;refresh();};
  more.onclick=()=>{qty++;refresh();};
  choice.onchange=refresh;
  function refresh() {
    const gear=op==='suit',h=s.home;
    for(const b of modes.children) b.setAttribute('aria-pressed',String(b.dataset.op===op));
    qtyBar.hidden=gear;choice.hidden=!gear || !choice.length;
    const [from,to]=gear?choice.value.split('/'):['',''];
    order=portQuote(s,who.id,channel,op,qty,from,to);
    const q=order;
    const buying=op==='buy';
    find('.portBalance').textContent='電梯幣 '+coinBalance(h)+'　'+(buying?'隨身背包':'倉庫格 '+stored(h)+' / '+capacity(h))+'　'+
      portName(who.goods)+' '+(buying?s.hero:h)[who.goods];
    less.disabled=qty<=1;more.disabled=qty>=12 || qty>=(q?.limit??0);
    total.textContent='數量　'+qty+'　／　可交易 '+(q?.limit??0);
    const pair=find('.portPair');
    pair.replaceChildren();
    if(q) {
      for(const [label,k,n] of [['你交出',q.give,q.pay],['你獲得',q.take,q.get]]) {
        const block=document.createElement('div'),item=document.createElement('b');
        item.textContent=portName(k)+(gear?'':' ×'+n);
        block.append(label,item);pair.append(block);
      }
    }
    reason.textContent=q?.reason || (gear?(q?'同階同部位，每位對象每座安全層限換一次。':'沒有可交換的備用副本裝備，已穿戴或已集齊的部位無法交換。'):buying?'買入後放進隨身背包。':'由電梯箱收付，確認後立即成交。');
    confirm.disabled=!q || !!q.reason;
  }
  confirm.onclick=()=>{
    if(!modal.open || !order || confirm.disabled) return;
    confirm.disabled=true;
    const result=settlePort(s,order,write);
    if(result.error) {reason.textContent=result.error;order=null;return;}
    close();report(result.message);
  };
  function open(id,source,action='buy',count=1) {
    if(modal.open || !portQuote(s,id,source,'buy')) return;
    stop();who=portMember(id);channel=source;op=action;qty=count;
    find('#portPartner').textContent=(who.ai?'人機':'攤主')+' · '+who.name+'　'+portDistricts[who.district].name+' / '+who.job;
    choice.replaceChildren();
    for(const [a,b] of portSpares(s.hero)) choice.add(new Option(a.name+' → '+b.name,a.id+'/'+b.id));
    refresh();modal.showModal();
  }
  return {open,close,busy:()=>modal.open};
}
