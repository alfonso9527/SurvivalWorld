import { supplies, shopSections } from './shop-data.js';
import { supplyQuote, buySupply } from './shop.js';
import { capacity, stored } from './workshop.js';
import { drawSupply } from '../assets/shop.js';

export function shopTabs(page) {
  return Object.entries(shopSections).map(([id,name])=>
    '<button data-act="shop-tab-'+id+'" aria-pressed="'+(page===id)+'">'+name+'</button>').join('');
}

export function supplyShelf(s,page,review='',note='') {
  const h=s.home;
  const cards=Object.keys(supplies).map(id=>{
    const item=supplyQuote(s,page,id);
    if(!item) return '';
    const {color,name,count,price,tip,destination,reason}=item;
    const checking=review===id && !reason;
    const action=checking?
      '<button data-act="shop-cancel-'+id+'">取消</button><button data-act="shop-pay-'+id+
      '" aria-label="確認購買'+name+'，花費 '+price+' 零件">確認購買</button>':
      '<button data-act="shop-buy-'+id+'" aria-label="購買'+name+'，花費 '+price+' 零件 '+reason+'"'+
      (reason?' disabled':'')+'>'+(reason||'購買')+'</button>';
    return '<article class="supplyCard'+(checking?' checking':'')+'" style="--tint:'+color+'">'+
      '<canvas width="32" height="32" aria-hidden="true" data-supply="'+id+'"></canvas>'+
      '<div class="supplyText"><strong>'+name+'</strong><span>'+destination+' · 已有 '+count+'</span>'+
      '<p>'+(checking?'買 1 份送到'+destination+'，餘下 '+(h.gear-price)+' 零件。':tip)+'</p></div>'+
      '<div class="supplyPrice">'+price+' 零件</div><div class="supplyActions">'+action+'</div></article>';
  }).join('');
  return '<div class="shopBalance"><b>倉庫零件 × '+h.gear+'</b><span>'+
    (page==='materials'?'材料倉 '+stored(h)+' / '+capacity(h)+'　·　':'')+'試玩單價</span></div>'+
    '<div class="supplyShelf">'+cards+'</div><div class="shopNotice" role="status">'+
    (note || (review?'確認後才會扣除倉庫零件。':'把撿到的零件帶回電梯入庫，就能在這裡消費。'))+'</div>';
}

// 確認狀態只屬於當前分頁，離開、切頁或取消都不會保留待付款操作。
export function setupSupplyShop(s,page,root,write,onSuccess) {
  let review='';
  function render(note='',focus='') {
    const y=root.scrollTop;
    root.innerHTML=supplyShelf(s,page,review,note);
    for(const canvas of root.querySelectorAll('[data-supply]')) drawSupply(canvas,canvas.dataset.supply);
    root.scrollTop=y;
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
    if(!buySupply(s,page,id,write)) return render(item.reason || '儲存失敗，未扣除零件。');
    onSuccess();
    render(item.name+' × 1 已送到'+item.destination+'。','buy-'+id);
  };
}
