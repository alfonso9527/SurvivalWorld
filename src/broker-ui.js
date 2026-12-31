import { brokerSite, saleList, saleQuote, settleSale } from './recycling.js';
import { changePartner } from './partners.js';
import { coinBalance } from './coins.js';
import { lockerItem } from './locker.js';
import { drawWarehouseItem } from '../assets/warehouse-icons.js';

const tradeText=(q,parts)=>q.count+' 件 · '+(parts?'零件 +'+q.gear+'　晶石 +'+q.gem:'電梯幣 +'+q.gold);
export function setupBroker(s,root,write,notify){
  let page='all',parts=false,order=null;
  const quantities=new Map();
  function basket(){
    return [...quantities].map(([key,n])=>({key,n}));
  }
  function refresh(){
    const q=saleQuote(s,basket(),parts?'parts':'sell');
    root.querySelector('[data-total]').textContent=q?tradeText(q,parts):quantities.size?'請檢查數量':'請選擇物品';
    root.querySelector('[data-act="trade-review"]').disabled=!q;
  }
  function draw(){
    order=null;
    const rows=saleList(s).filter(r=>(!parts || r.gear) && (page==='all' || (page==='gear')===r.gear));
    const controls='<nav class="palNav">'+(parts?'':[['all','全部'],['gear','裝備'],['goods','物資']].map(([k,v])=>
      '<button data-act="trade-type-'+k+'" aria-pressed="'+(page===k)+'">'+v+'</button>').join(''))+
      '<button data-act="trade-all">全選本頁</button><button data-act="trade-reset">清空</button>'+
      (brokerSite(s)==='bench'?'<button data-act="trade-parts" aria-pressed="'+parts+'">'+(parts?'切回出售':'切換拆解')+'</button>':'')+'</nav>';
    root.innerHTML='<div class="partnerWrap">'+controls+
      '<div class="palHead"><b data-total></b><button class="do" data-act="trade-review">預覽'+(parts?'拆解':'出售')+'</button></div>'+
      '<small>餘額 '+coinBalance(s.home)+' 幣　穿戴中不列入，鎖定保護同款裝備。</small>'+
      (rows.map(r=>{
        const n=quantities.get(r.key)??0,d=r.locked?' disabled':'';
        return '<div class="tradeRow"><input type="checkbox" aria-label="選取'+r.name+'" data-pick="'+r.key+'"'+(n?' checked':'')+d+'>'+
          '<canvas width="32" height="32" data-ware="'+r.id+'" aria-hidden="true"></canvas><div title="'+(lockerItem(r.id)[1]||r.name)+'"><b>'+r.name+'</b><small>'+
          (r.source==='bag'?'背包':'倉庫')+' × '+r.count+(parts?'':'　'+r.price+' 幣／件')+'</small></div>'+
          '<input type="number" inputmode="numeric" aria-label="'+r.name+'數量" min="0" max="'+r.count+'" value="'+n+'" data-qty="'+r.key+'"'+d+'>'+
          (r.gear?'<button data-act="trade-lock-'+r.id+'" aria-pressed="'+r.locked+'">'+(r.locked?'解鎖':'鎖定')+'</button>':
            '<button data-act="trade-max-'+r.key+'">最多</button>')+'</div>';
      }).join('')||'<p>目前沒有符合的物品</p>')+'</div>';
    for(const canvas of root.querySelectorAll('[data-ware]'))drawWarehouseItem(canvas,canvas.dataset.ware);
    for(const box of root.querySelectorAll('[data-qty]')){
      const check=root.querySelector('[data-pick="'+box.dataset.qty+'"]');
      box.oninput=()=>{
        const n=box.valueAsNumber;
        if(n===0 || box.value==='')quantities.delete(box.dataset.qty);
        else quantities.set(box.dataset.qty,n);
        check.checked=quantities.has(box.dataset.qty);refresh();
      };
      box.onfocus=()=>box.select();
      check.onchange=()=>{box.value=check.checked?1:0;box.oninput();};
    }
    refresh();
  }
  draw();
  return cmd=>{
    const key=cmd.slice(10),op=parts?'parts':'sell';
    if(cmd==='trade-review'){
      const q=saleQuote(s,basket(),op);
      if(!q)return notify('庫存已變動，請重新選取');
      order=basket();
      root.innerHTML='<div class="partnerWrap"><div class="palHead"><b>'+tradeText(q,parts)+'</b><button data-act="trade-back">返回</button></div>'+
        q.rows.map(r=>'<p>'+(r.source==='box'?'倉庫':'背包')+' · '+r.name+' × '+r.n+(parts?'':'　+'+r.n*r.price+' 幣')+'</p>').join('')+
        '<button class="do" data-act="trade-pay">確認'+(parts?'拆解':'出售')+' '+q.count+' 件</button></div>';
      root.scrollTop=0;return;
    }
    if(cmd==='trade-pay'){
      if(!order)return;
      const q=saleQuote(s,order,op);
      notify(q && settleSale(s,order,op,write)?'已完成 '+tradeText(q,parts):'交易失敗，整批保留');
      quantities.clear();
    }else if(cmd.startsWith('trade-type-'))page=cmd.slice(11);
    else if(cmd.startsWith('trade-lock-')){
      for(const src of ['bag','box'])quantities.delete(src+'-'+cmd.slice(11));
      notify(changePartner(s,'lock',cmd.slice(11),write)||'無法儲存');
    }else if(cmd==='trade-reset')quantities.clear();
    else if(cmd==='trade-parts'){parts=!parts;page='all';quantities.clear();}
    else if(cmd==='trade-all' || cmd.startsWith('trade-max-')){
      for(const field of root.querySelectorAll('[data-qty]:enabled'))
        if(cmd==='trade-all' || key===field.dataset.qty)quantities.set(field.dataset.qty,Number(field.max));
    }
    draw();
  };
}
