import { paintPartner } from '../assets/partner-art.js';
import { GOODS } from './data.js';
import { orderControls, bindOrders, orderAmount } from './order-ui.js';
import { area } from './regions.js';
import { coinBalance, purchaseQuote } from './coins.js';
import { partnersById, partnerGroups, mountCardPrice, gearDisposal, gearUnlock, petSwitches, petOf, mountOf, warpNames, mountVitality } from './partner-data.js';
import { changePartner, newPartners, partnerFilters, partnerAvailable } from './partners.js';
import { beastStrikePower } from './mount-battle.js';
import { warpSpan, warpMount, warpBlock } from './mount-travel.js';
import { metroNames } from './metro.js';
import { freightChoices, sendFurniture } from './pet-work.js';

const palButton=(cmd,label,on=false,off=false)=>'<button type="button" data-act="pal-'+cmd+'" aria-pressed="'+on+'"'+(off?' disabled':'')+'>'+label+'</button>';
function petTools(s,pet){
  const p=s.hero,b=p.partners,g=pet.group,keys=[['get','open','search','break','rooms'],['equipment','fresh'],['transport']][g];
  const switches=keys.map((k,i)=>palButton('switch-'+k,petSwitches[k],!b.off.includes(k),g===0 && i<4 && i>pet.i)).join('');
  const modes=['全收','白名單','黑名單'].map((text,n)=>palButton('mode-'+n,text,b.mode[g]===n)).join('');
  const filters=Object.entries(partnerFilters[g]).map(([k,v])=>palButton('filter-'+k,v,b.filters[g].includes(k))).join('');
  const deliveries=g===2?freightChoices(s):[];
  let other='';
  if(g===2)other=palButton('manual',b.manual?'指定搬運':'自動搬運',!b.manual)+
    '<small>運送中 '+b.freight.length+' 件 · '+(pet.i<4?'限有電梯的世界':'可跨世界運送')+'</small>'+
    deliveries.map(({o},i)=>palButton('send-'+i,GOODS[o.type].name+' · '+Math.round(o.x))).join('');
  if(g===1 && pet.i>=2)other='<details><summary>重複裝備處理</summary><small>關閉「只撿未收藏」後套用。鎖定品留在地上。</small>'+
    Array.from({length:11},(_,j)=>{
      const tier=j===0?10:j-1;
      return '<div class="palRule"><b>'+(tier===10?'全階':tier+' 階')+'</b>'+gearDisposal.map((v,i)=>
        palButton('action-'+tier+'-'+i,v,tier===10?b.actions.every(a=>a===i):b.actions[tier]===i,pet.i<gearUnlock[i])).join('')+'</div>';
    }).join('')+'</details>';
  return {html:'<section class="palTools"><b>'+pet.name+' · 工作設定</b><div class="palNav">'+switches+'</div>'+other+
    (g!==1 || pet.i?'<details><summary>篩選 · '+['全收','白名單','黑名單'][b.mode[g]]+'</summary><div class="palNav">'+modes+'</div><div class="palChoices">'+filters+'</div></details>':'')+'</section>',deliveries};
}
function portalTools(s,m){
  const [lo,hi]=warpSpan(s),left=Math.max(0,Math.ceil((s.hero.partners.warp-Date.now())/1000));
  const marker=(x,color)=>x>=lo && x<=hi?'<i style="left:'+100*(x-lo)/Math.max(1,hi-lo)+'%;background:'+color+'"></i>':'';
  const z=area(s.floor);
  const strip='<span class="warpStrip">'+z.blocks.filter(o=>o.hp>0).map(o=>marker(o.x,'#8494aa')).join('')+
    z.enemies.filter(o=>o.hp>0).map(o=>marker(o.x,'#ff896a')).join('')+marker(s.hero.x,'#68f4bc')+'</span>';
  return '<section class="palTools"><b>'+m.name+' · <span data-wait>'+(left?'冷卻 '+left+' 秒':'傳送就緒')+'</span></b>'+
    (m.ports.includes('point')?'<label>地圖位置 <output data-coord></output>'+strip+'<input aria-label="地圖位置" type="range" min="'+lo+'" max="'+Math.max(lo,hi)+'" value="'+Math.round((lo+hi)/2)+'" data-point></label><small>'+lo+'　← 點選位置 →　'+hi+'　綠色為自己，橘色為敵人</small>':'')+
    (m.ports.includes('world')?'<select aria-label="末日都市已探索區域" data-world>'+metroNames.slice(0,(s.hero.metroChart??0)+1).map((v,i)=>'<option value="'+i+'">末日都市 · '+v+'</option>').join('')+'</select>':'')+
    '<div class="palNav">'+m.ports.map(k=>palButton('warp-'+k,warpNames[k],false,false)).join('')+'</div>'+
    (m.ports.includes('world')?'<small>跨世界需先搭電梯發現都市。原樓層崩塌倒數持續。</small>':'')+'</section>';
}
function partnerDetail(p,o){
  if(o.group<2)return o.tip+' · '+(o.group?'掉裝率提升與追加':'加倍、追加與稀有加成')+' '+Math.round(o.rate*100)+'%';
  if(o.group===2)return o.tip+' · 載量 '+(o.load===Infinity?'無限':o.load);
  const speed='移速 '+o.speed+'%';
  if(o.ports)return speed+' · 冷卻 '+o.cool+' 秒<br>'+o.tip;
  return speed+' · 生命 '+mountVitality(p,o)+' · 攻擊 '+beastStrikePower(p,o)+' · 防禦 '+o.guard+'%<br>'+o.tip+
    '<details><summary>招式 '+o.skills.length+' · 被動 '+o.traits.length+'</summary>自動施放　'+o.skills.join('、')+'<br>被動　'+o.traits.join('、')+'</details>';
}
export function setupPartners(s,root,write,notify,leave,initial=0,location=()=>s,warp=null){
  let group=initial,confirm='',targets=[];
  function draw(){
    const p=s.hero,b=p.partners??newPartners(),money=coinBalance(s.home),pet=petOf(p,group),active=mountOf(p);
    const tools=pet?petTools(s,pet):null;
    targets=tools?.deliveries??[];
    const catalog=Object.values(partnersById).filter(o=>o.group===group).sort((a,c)=>
      Number(c.id===b.active || b.slots.includes(c.id))-Number(a.id===b.active || b.slots.includes(a.id)));
    const cards=catalog.map(o=>{
      const id=o.id,v=b.mounts[id],owned=v || b.pets.includes(id),on=b.slots.includes(id) || id===b.active;
      const status=v?' · '+(v.hp?Math.ceil(v.hp*100)+'% HP':'已陣亡'):'';
      const buttons=confirm===id?palButton(owned?'release-'+id:'buy-'+id,owned?'確認放棄':'確認扣款',true)+palButton('cancel','取消'):
        !owned?palButton('ask-'+id,'購買',false,money<o.price || !partnerAvailable(s)):
        v && !v.hp?palButton('revive-'+id,'復活',true,!b.cards)+palButton('ask-'+id,'放棄'):
        palButton('equip-'+id,on?'收回':'裝備',on)+(on && v?palButton('ride-'+id,b.riding?'下騎':'騎乘'):'');
      return '<article class="palCard'+(on?' palOn':'')+'"><button type="button" class="palPortrait" data-act="pal-look-'+id+'" aria-label="放大'+o.name+'外觀" aria-expanded="false" title="點圖放大，再點收合">'+
        '<canvas width="304" height="216" data-pal="'+id+'" aria-hidden="true"></canvas></button><div><b>'+o.name+'</b> <em>'+
        (on?'已裝備':owned?'已擁有':o.price+' 幣')+status+'</em><small>'+partnerDetail(p,o)+'</small></div><aside>'+buttons+'</aside></article>';
    }).join('');
    root.innerHTML='<div class="partnerWrap"><div class="palHead"><b>電梯幣 '+money.toLocaleString('zh-TW')+'</b><span>寵物 '+b.slots.filter(Boolean).length+'/3　坐騎 '+(active?.name??'未裝備')+'</span></div>'+
      '<nav class="palNav primary">'+partnerGroups.map((v,g)=>palButton('group-'+g,v+(g<3?'寵物':'坐騎'),g===group)).join('')+'</nav>'+
      '<small>'+(group<3?'每類各帶一隻':'所有坐騎都能騎，限帶一隻')+' · 試玩價 · 角色永久死亡會失去所有夥伴</small>'+
      (tools?.html??(group===4 && active?.ports?portalTools(location(),active):''))+
      (group>=3?'<div class="palCard palRevive"><b>坐騎復活卡 × '+b.cards+'</b><small>'+mountCardPrice+' 幣／張</small><aside>'+
      (confirm==='card'?palButton('buy-card','確認扣款',true)+palButton('cancel','取消'):palButton('ask-card','購買',false,money<mountCardPrice))+'</aside>'+
      (confirm==='card'?orderControls('pal-buy-card','坐騎復活卡數量',purchaseQuote(s.home,b.cards,mountCardPrice)):'')+'</div>':'')+
      cards+'</div>';
    if(confirm==='card')bindOrders(root,(_,n)=>purchaseQuote(s.home,b.cards,mountCardPrice,n));
    for(const canvas of root.querySelectorAll('[data-pal]'))paintPartner(canvas,partnersById[canvas.dataset.pal]);
    const slider=root.querySelector('[data-point]');
    if(slider){
      slider.oninput=()=>root.querySelector('[data-coord]').textContent=slider.value;
      slider.oninput();
    }
    const label=root.querySelector('[data-wait]');
    if(label){
      const countdown=()=>{
        if(!label.isConnected)return;
        const left=Math.ceil((b.warp-Date.now())/1000);
        label.textContent=left>0?'冷卻 '+left+' 秒':'傳送就緒';
        if(left>0)setTimeout(countdown,500);
      };
      countdown();
    }
  }
  draw();
  return cmd=>{
    const [,op,key,n]=cmd.split('-'),pending=confirm,scroll=root.scrollTop;
    if(op==='look'){
      const target=root.querySelector('[data-act="pal-look-'+key+'"]');
      if(!target)return;
      const open=target.getAttribute('aria-expanded')!=='true';
      for(const el of root.querySelectorAll('.palPortrait')){
        const expanded=open && el===target,name=partnersById[el.querySelector('canvas').dataset.pal].name;
        el.setAttribute('aria-expanded',String(expanded));
        el.setAttribute('aria-label',(expanded?'收合':'放大')+name+'外觀');
        el.closest('.palCard').classList.toggle('palShow',expanded);
      }
      target.scrollIntoView({block:'nearest'});
      return;
    }
    const folds=[...root.querySelectorAll('details')].map(d=>d.open);
    confirm='';
    if(op==='group' && /^[0-4]$/.test(key))group=Number(key);
    else if(op==='ask')confirm=key;
    else if(op==='warp'){
      const val=Number(root.querySelector(key==='world'?'[data-world]':'[data-point]')?.value??0);
      const reason=warpBlock(location(),key,val);
      if(reason)return notify(reason);
      if(warp)return warp(key,val);
      if(warpMount(s,key,val,write))return leave();
      return notify('傳送失敗，未計冷卻');
    }else if(op==='send'){
      notify(sendFurniture(s,targets[Number(key)]?.o,write)?'已交付搬運':'家具已移動或倉庫空間不足');
    }else if(op!=='cancel'){
      if(['buy','release'].includes(op) && pending!==key)return;
      const id=op==='mode'?group:op==='action'?Number(key):key;
      const amount=key==='card'?orderAmount(root,'pal-buy-card'):op==='mode'?Number(key):op==='filter'?group:op==='action'?Number(n):1;
      const result=changePartner(s,op,id,write,amount);
      notify(result||'尚未選職、餘額不足或狀態已變更');
    }
    draw();
    if(!['group','equip','release'].includes(op)){
      root.querySelectorAll('details').forEach((d,j)=>d.open=!!folds[j]);
      root.scrollTop=scroll;
      root.querySelector('[data-act="pal-'+(op==='ask'?'buy-':'equip-')+key+'"]')?.scrollIntoView({block:'nearest'});
    }else root.scrollTop=0;
  };
}
