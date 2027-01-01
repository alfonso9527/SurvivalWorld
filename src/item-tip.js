import { drawWarehouseItem } from '../assets/warehouse-icons.js';
import { lockerItem } from './locker.js';
import { ingredients, perishable } from './pantry.js';
import { provisions } from './provision-data.js';
import { stackLimit } from './warehouse.js';

const materialUse={gear:'擴建、維修與製作設備。',wood:'製作家具、擴倉或為壁爐添柴。',herb:'製作藥包、調製解毒劑或緩解感冒。',gem:'製作發電機、信標和飾品。'};
export function itemDetails(k){
  if(!Object.hasOwn(provisions,k))return materialUse[k]??lockerItem(k)[1]??'';
  const food=provisions[k];
  return [['飽足',food.full],['水分',food.drink],['心情',food.mood]].filter(([,n])=>n).map(([label,n])=>label+' +'+n).join('　')+(k==='food'?'　可補血':'');
}
export function expiryTip(bag,k){
  const batch=bag.dated?.[k]??bag.cargo?.[k]??bag.pantry?.[k];
  if(!batch || Object.hasOwn(ingredients,k) && !perishable(k))return '';
  const first=batch.findIndex(n=>n>0);
  return first<0?'':'最早到期批次還有 '+(first+1)+' 格保鮮度';
}

// 對話框內的提示層避開視窗邊緣。觸控先顯示用途，再由明確的操作鍵送出。
export function bindItemTips(modal,extraAction){
  const tip=document.createElement('aside');
  tip.id='itemTip';tip.hidden=true;modal.append(tip);
  let current=null,touch=null;
  function close(){
    current?.removeAttribute('aria-describedby');
    current=null;tip.hidden=true;tip.replaceChildren();
  }
  function show(el,interactive=false){
    close();
    current=el;
    const d=el.dataset;
    const line=(tag,str)=>{
      if(!str)return;
      const part=document.createElement(tag);
      part.textContent=str;tip.append(part);
    };
    const item=d.item;
    if(item){
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=32;drawWarehouseItem(canvas,item);tip.append(canvas);
    }
    line('strong',d.tip);
    line('small',d.total?d.qty+' / '+stackLimit+(d.qty===d.total?'':'　共 '+d.total+' 件'):null);
    line('p',d.info);
    line('p',d.expiry);
    const blocked=!d.act;
    const op=d.op;
    let label=op;
    if(d.movable!==undefined){
      const size=modal.querySelector('[data-size][aria-pressed=true]')?.dataset.size;
      const n=size==='half'?Math.ceil(d.qty/2):size==='all'?Number(d.qty):1;
      label+=' × '+Math.min(n,Number(d.limit));
    }
    if(!interactive || blocked)line('b',label);
    if(interactive){
      const btn=document.createElement('button');
      btn.type='button';btn.textContent=blocked?'關閉':label;
      btn.onclick=e=>{
        e.stopPropagation();
        close();
        if(!blocked && el.isConnected)el.click();
      };
      tip.append(btn);
      const extra=extraAction?.(el);
      if(extra){
        const alt=document.createElement('button');
        alt.type='button';alt.textContent=extra.label;alt.className='quickUse';
        alt.onclick=e=>{
          e.stopPropagation();close();
          if(el.isConnected)extra.run();
        };
        tip.append(alt);
      }
    }
    tip.classList.toggle('touchCard',interactive);
    tip.setAttribute('role',interactive?'group':'tooltip');
    tip.hidden=false;el.setAttribute('aria-describedby',tip.id);
    const r=el.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
    const x=r.right+w+16<=innerWidth?r.right+9:r.left>w+16?r.left-w-9:r.left+(r.width-w)/2;
    const y=x>=r.right || x+w<=r.left?r.top:r.top>=h+14?r.top-h-8:r.bottom+8;
    tip.style.left=Math.max(6,Math.min(innerWidth-w-6,x))+'px';
    tip.style.top=Math.max(6,Math.min(innerHeight-h-6,y))+'px';
  }
  modal.addEventListener('contextmenu',e=>{
    const slot=e.target.closest('.bagSlot');
    if(slot){e.preventDefault();show(slot,true);}
  });
  modal.addEventListener('pointerdown',e=>{
    if(tip.contains(e.target))return;
    touch=e.pointerType==='touch'?e.target.closest('.bagSlot'):null;
    close();
  },true);
  modal.addEventListener('click',e=>{
    if(!touch || !e.detail || !touch.contains(e.target))return;
    e.stopPropagation();e.preventDefault();
    show(touch,true);touch=null;
  },true);
  modal.addEventListener('pointerover',e=>{
    const el=e.target.closest('[data-tip]');
    if(e.pointerType==='mouse' && !e.buttons && el && el!==current)show(el);
  });
  modal.addEventListener('pointerout',e=>{
    if(current && !tip.classList.contains('touchCard') && current.contains(e.target) && !current.contains(e.relatedTarget))close();
  });
  modal.addEventListener('focusin',e=>{
    if(!touch && e.target.matches('[data-tip]:focus-visible'))show(e.target);
  });
  modal.addEventListener('focusout',e=>{if(e.target===current && !tip.classList.contains('touchCard'))close();});
  modal.addEventListener('cancel',e=>{if(!tip.hidden && tip.classList.contains('touchCard')){e.preventDefault();close();}});
  modal.addEventListener('scroll',e=>{if(e.target!==tip)close();},true);
  modal.addEventListener('close',close);
  window.addEventListener('resize',close);
  window.addEventListener('blur',close);
  return close;
}
