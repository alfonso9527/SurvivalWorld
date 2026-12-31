// 僅接受十進位整數，留空、負數、小數和指數都不能結帳。
export function enteredCount(input) {
  const n=Number(input.value);
  return /^[0-9]+$/.test(input.value) && Number.isSafeInteger(n) && n>0?n:0;
}
export function orderAmount(root,cmd) {
  const input=root.querySelector('[data-order="'+cmd+'"] input');
  return input?enteredCount(input):1;
}
export function orderControls(cmd,label,q) {
  const id=cmd==='haven-raidCard'?' id="cardQuantity"':'';
  return '<div class="orderControls" data-order="'+cmd+'"><div class="cardAmount">'+
    '<button type="button" class="do" data-count="-1" aria-label="減少數量">−</button>'+
    '<input'+id+' aria-label="'+label+'" type="number" inputmode="numeric" min="1" max="'+q.max+'" step="1" value="1">'+
    '<button type="button" class="do" data-count="1" aria-label="增加數量">＋</button>'+
    '<button type="button" class="do" data-count="max">最多</button></div>'+
    '<output aria-live="polite"></output></div>';
}

// 同一櫃檯可有多個互不干擾的數量框。調整數量只重算報價，不會自動付款。
export function bindOrders(root,quote) {
  for(const row of root.querySelectorAll('[data-order]')) {
    const cmd=row.dataset.order,input=row.querySelector('input'),line=row.querySelector('output');
    const buy=root.querySelector('[data-act="'+cmd+'"]');
    const [less,more,all]=row.querySelectorAll('button');
    function update(){
      const n=enteredCount(input),q=quote(cmd,n);
      const max=q?.max??0;
      input.max=max;
      less.disabled=n<=1;
      more.disabled=!max || n>=max;
      all.disabled=!max;
      buy.disabled=!q || !!q.reason;
      input.setAttribute('aria-invalid',String(buy.disabled));
      line.textContent=buy.disabled?(q?.reason || '暫時無法購買'):'合計 '+q.price+' 幣 · 餘額 '+q.remaining+' 幣';
      buy.setAttribute('aria-label',buy.disabled?line.textContent:buy.textContent+' × '+n+'，'+line.textContent);
    }
    input.oninput=update;
    input.onfocus=()=>input.select();
    input.onkeydown=e=>{if(e.key!=='Escape')e.stopPropagation();};
    for(const b of [less,more,all])b.onclick=()=>{
      const max=Number(input.max);
      input.value=b===all?max:Math.max(1,Math.min(max,enteredCount(input)+Number(b.dataset.count)));
      update();
    };
    update();
  }
}
