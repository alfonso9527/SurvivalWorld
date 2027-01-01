import { deckGroups, deviceProfile, exchangeKey, gameKey, mappedKey, useKeyMap } from './action-keys.js';
import { bindingKeys } from './skill-bar.js';
import { provisions } from './provision-data.js';
import { uiGlyph } from '../assets/interface-icons.js';
import { drawWarehouseItem } from '../assets/warehouse-icons.js';

const beltNames={kits:'隨身藥包',antidotes:'解毒劑',ride:'騎乘／下騎',pickup:'撿裝',moveItem:'搬放',inspect:'查看',door:'互動',gear:'裝備',craft:'工坊',provisions:'飲食',map:'地圖',
 ...Object.fromEntries(Object.entries(provisions).map(([k,o])=>[k,o.name]))};
const beltStock=id=>id==='kits'||id==='antidotes'||Object.hasOwn(provisions,id);
const beltIcon=id=>beltStock(id)?'<canvas width="32" height="32" data-pocket="'+id+'"></canvas>':uiGlyph(({ride:'partners',moveItem:'inventory',door:'home',pickup:'gear',inspect:'help'})[id]||id);
const drawBelt=root=>{for(const c of root.querySelectorAll('[data-pocket]'))drawWarehouseItem(c,c.dataset.pocket);};
const deckStorage='survivalworld:controls:v1';
const topKeys=['KeyJ','KeyK','KeyL','KeyU','KeyI','KeyO'];
const stem=k=>/^\d$/.test(k)?'Digit'+k:/^[A-Z]$/.test(k)?'Key'+k:k;
export function readDevice(trial){
  let data;
  if(!trial)try{data=JSON.parse(localStorage.getItem(deckStorage));}catch{}
  const profile=deviceProfile(data,k=>typeof k==='string'&&Object.hasOwn(beltNames,k));
  useKeyMap(profile.keys);
  function write(){
    if(trial)return true;
    try{localStorage.setItem(deckStorage,JSON.stringify(profile));return true;}catch{return false;}
  }
  return {profile,write};
}
export function actionDeck(device,{available,configurable,menu,showPause,act,page,close,clear,play,refreshPosition}){
  const {profile,write}=device;
  const root=document.getElementById('pocketBar'),modal=document.getElementById('modal'),settings=document.getElementById('deckEditor');
  let pick=0,listen='',panel='items',last='',stamp=0,drag=null;
  const put=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  function legends(){
    for(const k of document.querySelectorAll('#bar kbd,#pickGear kbd,#quickMenu kbd,.keyMap kbd,.loadout kbd,.artCard summary kbd,.artBind button')){
      if(!k.dataset.defaultKey)k.dataset.defaultKey=k.textContent.trim();
      const tag=k.dataset.defaultKey;
      if(/^[0-9A-Z]$/.test(tag)||tag==='Space'||tag==='空白'){
        const key=mappedKey(tag==='空白'?'Space':stem(tag));
        put(k,key);
        if(k.matches('.artBind button')){
          k.dataset.originalLabel??=k.getAttribute('aria-label');
          k.setAttribute('aria-label',k.dataset.originalLabel.slice(0,-1)+key);
        }
      }
    }
    for(const btn of document.querySelectorAll('#dock [data-hot]')){
      btn.dataset.legend??=btn.dataset.hot;btn.dataset.hot=mappedKey(stem(btn.dataset.legend));
    }
  }
  function beltKeys(){return profile.belt.slice(profile.tab*4,profile.tab*4+4);}
  function render(){
    const list=beltKeys();
    root.innerHTML='<button type="button" data-deck-tab title="切換快捷列 ('+mappedKey('Backquote')+')" aria-label="切換快捷列">'+(profile.tab+1)+'<small>／3</small></button>'+
      list.map((id,i)=>'<button type="button" data-belt="'+i+'" title="'+beltNames[id]+'" aria-label="'+beltNames[id]+'">'+beltIcon(id)+'<kbd>'+mappedKey('F'+(i+1))+'</kbd><b></b></button>').join('')+
      '<button type="button" data-open-deck title="快捷鍵與配置 ('+mappedKey('BracketRight')+')" aria-label="快捷鍵與配置">'+uiGlyph('settings')+'<small>配鍵</small></button>';
    drawBelt(root);stamp=0;last='';legends();
  }
  function tick(p,visible,now){
    if(root.hidden===visible)root.hidden=!visible;
    if(!visible||now<stamp)return;
    stamp=now+140;
    const q=beltKeys().map(id=>id==='ride'?p.partners?.riding?'下':'騎':beltStock(id)?id==='antidotes'?p.health?.antidotes??0:p[id]??0:'');
    if(q.join('|')===last)return;
    last=q.join('|');
    root.querySelectorAll('[data-belt]').forEach((b,i)=>{put(b.lastElementChild,String(q[i]));b.classList.toggle('depleted',q[i]===0);});
  }
  function edit(msg=''){
    const body=settings.querySelector('.deckBody'),scroll=body.scrollTop;
    const list=beltKeys();
    settings.querySelectorAll('[data-section]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.section===panel)));
    settings.querySelector('output').textContent=msg || (panel==='items'?'先選快捷格，再選道具或功能。':'點按功能後按新鍵，重複鍵會互換。Esc 取消。');
    body.innerHTML=panel==='items'?'<nav class="deckTabs">'+[0,1,2].map(t=>'<button data-belt-page="'+t+'" aria-pressed="'+(t===profile.tab)+'">第 '+(t+1)+' 列</button>').join('')+'</nav>'+
      '<div class="beltPick">'+list.map((id,i)=>'<button data-pick-slot="'+i+'" aria-pressed="'+(pick===i)+'"><kbd>'+mappedKey('F'+(i+1))+'</kbd>'+beltIcon(id)+beltNames[id]+'</button>').join('')+'</div>'+
      '<div class="beltChoices">'+Object.entries(beltNames).map(([id,n])=>'<button data-pocket-id="'+id+'" aria-pressed="'+(list[pick]===id)+'">'+beltIcon(id)+n+'</button>').join('')+'</div>':
      deckGroups.map(([name,group])=>'<h3>'+name+'</h3><div class="configureKeys">'+Object.entries(group).map(([k,n])=>'<button type="button" data-remap="'+k+'" aria-pressed="'+(listen===k)+'">'+n+'<kbd>'+(listen===k?'…':mappedKey(k))+'</kbd></button>').join('')+'</div>').join('');
    drawBelt(body);body.scrollTop=scroll;
  }
  function commit(){
    useKeyMap(profile.keys);render();
    edit(write()?'已套用':'無法寫入瀏覽器，僅本次有效');
  }
  function open(){
    if(settings.open||!configurable())return;
    if(!page())showPause();
    if(!modal.open)return;
    clear();listen='';settings.showModal();edit();play('openUI');
  }
  settings.addEventListener('close',()=>{listen='';clear();play('closeUI');});
  modal.addEventListener('close',()=>{if(settings.open&&!modal.open)settings.close();});
  settings.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const d=b.dataset;
    listen='';
    if(d.exitDeck!==undefined)return settings.close();
    if(d.section){panel=d.section;settings.querySelector('.deckBody').scrollTop=0;}
    if(d.beltPage!==undefined){profile.tab=Number(d.beltPage);pick=0;return commit();}
    if(d.pickSlot!==undefined)pick=Number(d.pickSlot);
    if(d.pocketId){profile.belt[profile.tab*4+pick]=d.pocketId;return commit();}
    if(d.remap)listen=d.remap;
    if(d.resetDeck!==undefined){
      if(panel==='items'){profile.belt=deviceProfile().belt;profile.tab=0;}
      else profile.keys=deviceProfile().keys;
      return commit();
    }
    if(d.resetWindows!==undefined){profile.pos={};refreshPosition();return commit();}
    edit(listen?'請按新鍵，按 Esc 取消。':'');
    if(listen)settings.querySelector('[data-remap="'+listen+'"]').focus({preventScroll:true});
  };
  function next(){profile.tab=(profile.tab+1)%3;write();render();play('chooseUI');}
  function trigger(i){if(available())act(beltKeys()[i]);}
  root.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-deck-tab'))next();
    else if(b.hasAttribute('data-open-deck'))open();
    else trigger(Number(b.dataset.belt));
  };
  modal.addEventListener('click',e=>{if(e.target.closest('[data-open-deck]'))open();});
  modal.addEventListener('toggle',e=>{
    if(page()!=='arts'||!e.target.matches('.artCard[open]'))return;
    for(const d of modal.querySelectorAll('.artCard[open]'))if(d!==e.target)d.open=false;
    if(!drag)e.target.scrollIntoView({block:'nearest'});
  },true);
  const equip=(card,slot)=>{
    const b=card?.querySelector('[data-act^="equip-'+slot+'-"]');
    if(!b||b.disabled)return;
    // 已收起的 details 內仍有同一組正式命令，沿用配招合法性檢查。
    b.click();
  };
  modal.addEventListener('dragstart',e=>{
    const card=e.target.closest('.artCard:not(.pendingArt)');
    if(!card||page()!=='arts')return;
    drag=card;e.dataTransfer.setData('text/plain',card.dataset.skillFold);
    modal.classList.add('artDrag');e.dataTransfer.effectAllowed='move';
  });
  function endDrag(){drag=null;modal.classList.remove('artDrag');}
  for(const name of ['dragover','drop'])modal.addEventListener(name,e=>{
    if(!drag || !drag.isConnected || page()!=='arts')return;
    const target=e.target.closest('.loadout button');
    if(!target)return;
    e.preventDefault();
    if(name==='drop'){
      const card=drag;endDrag();
      equip(card,[5,0,1,2,3,4][[...target.parentNode.children].indexOf(target)]);
    }
  });
  modal.addEventListener('dragend',endDrag);modal.addEventListener('close',endDrag);
  const lights=new Map();
  // 只在真正的遊戲焦點處理快捷操作，聊天、改名及輸入法候選鍵保持原樣。
  window.addEventListener('keydown',e=>{
    if(settings.open){
      e.stopImmediatePropagation();
      if(e.code==='Escape'){e.preventDefault();if(listen){listen='';edit();}else settings.close();return;}
      if(!listen || e.repeat || e.isComposing||e.altKey||e.metaKey||e.ctrlKey)return;
      e.preventDefault();
      if(!exchangeKey(profile.keys,listen,e.code))return edit('請用英數、方向鍵、空白鍵、F1～F4 或標點鍵。');
      listen='';clear();commit();return;
    }
    if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing||e.target.closest?.('dialog:not(#modal)'))return;
    if(page()==='inventory' && e.target.id==='bagFilter' && e.code==='Escape'){
      e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){e.target.blur();close();}return;
    }
    if(e.target.closest?.('textarea,input,select,[contenteditable=true]'))return;
    const code=gameKey(e);
    const take=fn=>{e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)fn();};
    if(code==='BracketRight' && configurable())return take(open);
    if(page()==='arts' && topKeys.includes(code)){
      const card=modal.querySelector('.artCard[open]');
      if(card)return take(()=>equip(card,bindingKeys.indexOf(code.slice(3))));
    }
    if(!page() && available()){
      if(code==='Backquote')return take(next);
      if(/^F[1-4]$/.test(code))return take(()=>trigger(Number(code[1])-1));
      if(topKeys.includes(code)&&!e.repeat){
        const b=document.querySelectorAll('#bar .combatKeys button')[topKeys.indexOf(code)];
        if(b){b.classList.add('pressNow');clearTimeout(lights.get(b));lights.set(b,setTimeout(()=>b.classList.remove('pressNow'),120));}
      }
    }
    if(!configurable())return;
    if(code==='Minus'||e.shiftKey&&code==='KeyB')return take(()=>menu('gear'));
    if(code==='Equal'||e.shiftKey&&code==='KeyT')return take(()=>menu('craft'));
  },true);
  render();
  return {tick,legends,open};
}
