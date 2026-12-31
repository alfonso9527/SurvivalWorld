import { coinBalance, coinRewards } from './coins.js';
import { supplies, shopSections } from './shop-data.js';
import { supplyQuote, buySupply } from './shop.js';
import { bindOrders, orderControls, orderAmount } from './order-ui.js';
import { drawSupply } from '../assets/shop.js';

export function shopTabs(page) {
  return Object.entries(shopSections).map(([id,name])=>
    '<button data-act="shop-tab-'+id+'" aria-pressed="'+(page===id)+'">'+name+'</button>').join('');
}

export function supplyShelf(s,page,review='',note='') {
  const h=s.home,coins=coinBalance(h);
  const cards=Object.keys(supplies).map(id=>{
    const item=supplyQuote(s,page,id);
    if(!item) return '';
    const {color,name,count,price,tip,destination,reason}=item;
    const checking=review===id && !reason;
    const action=checking?
      '<button data-act="shop-cancel-'+id+'">取消</button><button data-act="shop-pay-'+id+
      '" aria-label="確認購買'+name+'，花費 '+price+' 電梯幣">確認購買</button>':
      '<button data-act="shop-buy-'+id+'" aria-label="購買'+name+'，花費 '+price+' 電梯幣 '+reason+'"'+
      (reason?' disabled':'')+'>'+(reason||'購買')+'</button>';
    const info=checking?'':' data-tip="'+name+'" data-info="'+tip+'"';
    return '<article tabindex="0" class="supplyCard'+(checking?' checking':'')+'"'+info+' style="--tint:'+color+'">'+
      '<canvas width="32" height="32" aria-hidden="true" data-supply="'+id+'"></canvas>'+
      '<div class="supplyText"><strong>'+name+'</strong><span>'+destination+' · 已有 '+count+'</span>'+
      (checking?'':'<p class="supplyHelp">'+tip+'</p>')+'</div>'+
      '<div class="supplyPrice">'+price+' 幣／份</div>'+
      (checking?orderControls('shop-pay-'+id,name+'購買數量',item):'')+
      '<div class="supplyActions">'+action+'</div></article>';
  }).join('');
  return '<div class="shopBalance"><b>電梯幣 × '+coins+'</b><span>試玩單價</span></div>'+
    '<div class="supplyShelf">'+cards+'</div><div class="shopNotice" role="status">'+
    (note || (review?'確認後才會扣除電梯幣。':'擊倒一般怪 +'+coinRewards.enemy+'、晶冠守衛或首領 +'+coinRewards.king+' 電梯幣。陣亡也會保留。'))+'</div>';
}

// 確認狀態只屬於當前分頁，離開、切頁或取消都不會保留待付款操作。
export function setupSupplyShop(s,page,root,write,onSuccess) {
  let review='';
  function render(note='',focus='') {
    const y=root.scrollTop;
    root.innerHTML=supplyShelf(s,page,review,note);
    for(const canvas of root.querySelectorAll('[data-supply]')) drawSupply(canvas,canvas.dataset.supply);
    bindOrders(root,(cmd,n)=>supplyQuote(s,page,cmd.slice(9),n));
    root.scrollTop=y;
    const input=root.querySelector('.checking input');
    if(input) {
      input.closest('.supplyCard').scrollIntoView({block:'nearest'});
      if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
      return;
    }
    if(focus) root.querySelector('[data-act="shop-'+focus+'"]')?.focus({preventScroll:true});
  }
  render();
  return cmd=>{
    const match=/^shop-(buy|cancel|pay)-([a-z]+)$/.exec(cmd);
    if(!match) return;
    const [,op,id]=match;
    const item=supplyQuote(s,page,id);
    if(!item) return;
    if(op==='buy' && !item.reason) {
      review=id;
      return render('','cancel-'+id);
    }
    if(review!==id || (op!=='pay' && op!=='cancel')) return;
    review='';
    if(op==='cancel') return render('','buy-'+id);
    const n=orderAmount(root,cmd),q=supplyQuote(s,page,id,n);
    if(q.reason || !buySupply(s,page,id,write,n))return render(q.reason || '儲存失敗，未扣除電梯幣。');
    onSuccess();
    render(item.name+' × '+n+' 已送到'+item.destination+'。','buy-'+id);
  };
}
