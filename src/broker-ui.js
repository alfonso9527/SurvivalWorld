import { brokerSite, saleList, furnitureList, spareFurniture, saleQuote, settleSale } from './recycling.js';
import { changePartner } from './partners.js';
import { coinBalance } from './coins.js';
import { lockerItem } from './locker.js';
import { deviceGrades } from './grid.js';
import { drawWarehouseItem } from '../assets/warehouse-icons.js';

const recycled=(v,n=1)=>[v.wood?'木材 +'+v.wood*n:'',v.gear?'零件 +'+v.gear*n:'',v.gem?'晶石 +'+v.gem*n:''].filter(Boolean).join('　');
const tradeText=(q,op)=>q.count+' 件 · '+(op==='sell'?'電梯幣 +'+q.gold:recycled(q));
const itemDetail=r=>[r.made?'製作品':'',r.grade===undefined?'':deviceGrades[r.grade]+' '+(r.life?'耐久 '+r.life:'已損壞')].filter(Boolean).join(' · ');
const itemName=r=>[r.name,itemDetail(r)].filter(Boolean).join(' · ');
const tradeIcon=r=>'<canvas width="36" height="36" data-ware="'+r.id+'" aria-hidden="true"></canvas>';
function paintTrade(root){
  for(const canvas of root.querySelectorAll('[data-ware]'))drawWarehouseItem(canvas,canvas.dataset.ware);
}
export function setupBroker(s,root,write,notify,initial){
  let page='all',op=initial==='furniture'?'furniture':initial==='parts' && brokerSite(s)==='bench'?'parts':'sell',order=null,preview=null;
  const quantities=new Map();
  function basket(){
    return [...quantities].map(([key,n])=>({key,n}));
  }
  function refresh(){
    const q=saleQuote(s,basket(),op);
    root.querySelector('[data-total]').textContent=q?tradeText(q,op):quantities.size?'請檢查數量':'請選擇物品';
    root.querySelector('[data-act="trade-review"]').disabled=!q;
  }
  function draw(message=''){
    order=preview=null;
    const furniture=op==='furniture',sell=op==='sell';
    const rows=furniture?furnitureList(s):saleList(s).filter(r=>(sell || r.gear) && (page==='all' || (page==='gear')===r.gear));
    const modes=brokerSite(s)==='bench'?'<nav class="palNav primary" aria-label="工作台回收">'+
      [['sell','批量出售'],['parts','裝備拆解'],['furniture','家具拆解']].map(([k,v])=>
        '<button data-act="trade-'+k+'" aria-pressed="'+(op===k)+'">'+v+'</button>').join('')+'</nav>':'';
    const controls='<nav class="palNav">'+(sell?[['all','全部'],['gear','裝備'],['goods','物資']].map(([k,v])=>
      '<button data-act="trade-type-'+k+'" aria-pressed="'+(page===k)+'">'+v+'</button>').join(''):'')+
      (furniture?'<button data-act="trade-spares">每種留 1 件</button>':'')+
      '<button data-act="trade-all">全選本頁</button><button data-act="trade-reset">清空</button></nav>';
    root.innerHTML='<div class="partnerWrap">'+modes+controls+
      '<div class="palHead"><b data-total aria-live="polite"></b><button class="do" data-act="trade-review">預覽'+(sell?'出售':'拆解')+'</button></div>'+
      (message?'<strong class="tradeResult" role="status">'+message+'</strong>':'')+
      '<small>'+(furniture?'只拆收納家具，優先保留可用、高品級、高耐久的家具。':'餘額 '+coinBalance(s.home)+' 幣　穿戴中不列入，鎖定保護同款裝備。')+'</small>'+
      (rows.map(r=>{
        const n=quantities.get(r.key)??0,d=r.locked?' disabled':'',name=itemName(r);
        const detail=furniture?'每件 '+recycled(r.materials):(r.source==='bag'?'背包':'倉庫')+(sell?'　'+r.price+' 幣／件':'');
        return '<div class="tradeRow"><input type="checkbox" aria-label="選取'+name+'" data-pick="'+r.key+'"'+(n?' checked':'')+d+'>'+
          tradeIcon(r)+'<div title="'+(furniture?name:lockerItem(r.id)[1]||name)+'"><b>'+r.name+' × '+r.count+'</b>'+
          (itemDetail(r)?'<small class="tradeGrade">'+itemDetail(r)+'</small>':'')+'<small>'+detail+'</small></div>'+
          '<input type="number" inputmode="numeric" aria-label="'+name+'數量" min="0" max="'+r.count+'" value="'+n+'" data-qty="'+r.key+'"'+d+'>'+
          (r.gear?'<button data-act="trade-lock-'+r.id+'" aria-pressed="'+r.locked+'">'+(r.locked?'解鎖':'鎖定')+'</button>':
            '<button data-act="trade-max-'+r.key+'">最多</button>')+'</div>';
      }).join('')||'<p>'+(furniture?'倉庫沒有家具。可按 N 收納已擺放的家具。':'目前沒有符合的物品')+'</p>')+'</div>';
    paintTrade(root);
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
    const key=cmd.slice(10);
    if(cmd==='trade-review'){
      const q=saleQuote(s,basket(),op);
      if(!q)return notify('庫存已變動，請重新選取');
      order=basket();preview=q;
      root.innerHTML='<div class="partnerWrap"><div class="palHead"><b>'+tradeText(q,op)+'</b><button data-act="trade-back">返回</button></div>'+
        (op==='furniture'?'<small>拆解後無法復原。'+(s.home.manualStorage?'材料放入背包。':'材料自動入倉，放不下的留在背包。')+'</small>':'')+
        q.rows.map(r=>'<div class="tradeCheck">'+tradeIcon(r)+'<b>'+(r.materials?'':r.source==='box'?'倉庫 · ':'背包 · ')+itemName(r)+' × '+r.n+'</b>'+
          '<span>'+(r.materials?recycled(r.materials,r.n):op==='sell'?'+'+r.n*r.price+' 幣':'')+'</span></div>').join('')+
        '<button class="do" data-act="trade-pay">確認'+(op==='sell'?'出售':'拆解')+' '+q.count+' 件</button></div>';
      paintTrade(root);root.scrollTop=0;return;
    }
    if(cmd==='trade-pay'){
      if(!order)return;
      const success=settleSale(s,order,op,write,preview);
      const message=success?'已完成 '+tradeText(preview,op):'庫存變動或存檔失敗，整批保留，請重新確認';
      quantities.clear();
      notify(message);return draw(message);
    }else if(cmd.startsWith('trade-type-'))page=cmd.slice(11);
    else if(cmd.startsWith('trade-lock-')){
      for(const src of ['bag','box'])quantities.delete(src+'-'+cmd.slice(11));
      notify(changePartner(s,'lock',cmd.slice(11),write)||'無法儲存');
    }else if(cmd==='trade-reset')quantities.clear();
    else if(['trade-sell','trade-parts','trade-furniture'].includes(cmd)){
      if(op===cmd.slice(6))return;
      op=cmd.slice(6);page='all';quantities.clear();
    }else if(cmd==='trade-spares' && op==='furniture'){
      quantities.clear();
      for(const line of spareFurniture(furnitureList(s)))quantities.set(line.key,line.n);
      if(!quantities.size)return draw('每種家具都只剩 1 件');
    }else if(cmd==='trade-all' || cmd.startsWith('trade-max-')){
      for(const field of root.querySelectorAll('[data-qty]:enabled'))
        if(cmd==='trade-all' || key===field.dataset.qty)quantities.set(field.dataset.qty,Number(field.max));
    }
    draw();
  };
}
