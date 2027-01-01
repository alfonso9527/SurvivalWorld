import { keyboardBoard, keyboardLegend } from './keyboard-layout.js';
import { deviceProfile, exchangeKey, gameKey, mappedKey, useKeyMap } from './action-keys.js';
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
export function actionDeck(device,{hero,available,configurable,menu,showPause,act,page,close,clear,play,refreshPosition}){
  const {profile,write}=device;
  const root=document.getElementById('pocketBar'),modal=document.getElementById('modal'),settings=document.getElementById('deckEditor');
  let pick=0,listen='',panel='keys',last='',stamp=0,drag=null;
  const put=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
  function legends(){
    for(const k of document.querySelectorAll('#bar kbd,#pickGear kbd,#quickMenu kbd,.keyMap kbd,.loadout kbd,.artCard summary kbd,.artBind button')){
      if(!k.dataset.defaultKey)k.dataset.defaultKey=k.textContent.trim();
      const tag=k.dataset.defaultKey;
      if(/^[A-Z]( [A-Z])+$/.test(tag)){
        put(k,tag.split(' ').map(v=>mappedKey(stem(v))).join(' '));continue;
      }
      if(/^[0-9A-Z]$/.test(tag)||tag==='Space'||tag==='空白'){
        const key=mappedKey(tag==='空白'?'Space':stem(tag));
        put(k,key);
        if(k.matches('.artBind button')){
          k.dataset.originalLabel??=k.getAttribute('aria-label');
          k.setAttribute('aria-label',k.dataset.originalLabel.slice(0,-1)+key);
        }
      }
    }
    for(const hint of document.querySelectorAll('#trialBar.swordBar > span,.bladeRoutes > div > b,.bladeRoutes > div > span')){
      hint.dataset.originalKeys??=hint.textContent;
      put(hint,hint.dataset.originalKeys.replace(/\b[A-Z]\b/g,k=>mappedKey(stem(k))));
    }
    for(const [key,word] of [['Digit1','獻血'],['Digit2','回流']]){
      const b=document.querySelector('#bloodTransfer [data-key="'+(key==='Digit1'?'giveBlood':'takeBlood')+'"]');
      if(b)put(b,mappedKey(key)+' '+word);
    }
    for(const btn of document.querySelectorAll('#pactRideBar [data-necro=royal],#necroBar [data-necro=royal]')){
      btn.title='上下坐騎或御座 ('+mappedKey('Digit5')+')';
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
  const body=settings.querySelector('.deckBody'),status=settings.querySelector('output');
  const undo=settings.querySelector('[data-undo-key]'),cancel=settings.querySelector('[data-cancel-key]');
  const history=[];
  let direct=false,dragKey='',hover=null;
  const locate=code=>body.querySelector('[data-code="'+code+'"]');
  settings.querySelector('.boardLegend').innerHTML=keyboardLegend();
  function keyDetails(){
    const details={},p=hero();
    const job=p.legion?['呼喊','出戰','撤回','換武','御座']:p.pack?['','','','','騎乘']:p.blood?['獻血','回流']:p.divine?['','','','','','扮演','化神','成神','送神']:[];
    for(let i=1;i<=9;i++)details['Digit'+i]={label:job[i-1]||'職業',idle:!job[i-1]};
    if(p.legion)details.KeyH={label:'亡靈殿'};
    else details.KeyH={label:'暫停'};
    // 使用戰鬥列當前狀態，換招和套裝覆蓋後仍可直接認圖。
    document.querySelectorAll('#bar .combatKeys button').forEach((btn,i)=>{
      const title=btn.querySelector('span')?.textContent;
      if(title && !btn.hidden)details[topKeys[i]]={label:title,icon:btn.querySelector('svg')?.outerHTML||''};
    });
    beltKeys().forEach((id,i)=>{details['F'+(i+1)]={label:id==='kits'?'藥包':beltNames[id].split('／')[0],icon:beltIcon(id)};});
    return details;
  }
  const hintText='點功能鍵再選新鍵，或直接拖曳交換。';
  function selectKey(id='',message=''){
    listen=id;
    cancel.hidden=!id;
    body.querySelector('.keyCap[aria-pressed=true]')?.setAttribute('aria-pressed','false');
    if(id){
      const current=locate(profile.keys[id]);
      current?.setAttribute('aria-pressed','true');
      status.textContent=message || current.title+'　→　點新位置或按實體鍵';
    }else status.textContent=message||hintText;
  }
  function edit(msg=''){
    const scroll=body.scrollTop,left=body.scrollLeft;
    const list=beltKeys();
    settings.dataset.layout=panel;
    undo.hidden=panel!=='keys';undo.disabled=!history.length;
    cancel.hidden=true;
    settings.querySelectorAll('[data-section]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.section===panel)));
    if(panel==='effects'){
      const prefs=profile.effects;
      status.textContent=msg||'調整技能特效強度，危險範圍與敵人預警保持清楚。';
      body.innerHTML='<div class="fxOptions">'+[['self','自己的技能'],['others','其他玩家的技能']].map(([id,label])=>
        '<label>'+uiGlyph(id==='self'?'arts':'pair')+label+'<input type="range" data-opacity="'+id+'" min="0" max="100" value="'+prefs[id]+'"><b>'+prefs[id]+'%</b></label>').join('')+
        '<button data-impact aria-pressed="'+prefs.impact+'">命中頓感　'+(prefs.impact?'開':'關')+'</button></div>';
      return;
    }
    status.textContent=msg || (panel==='items'?'先選快捷格，再選道具或功能。':hintText);
    body.innerHTML=panel==='items'?'<nav class="deckTabs">'+[0,1,2].map(t=>'<button data-belt-page="'+t+'" aria-pressed="'+(t===profile.tab)+'">第 '+(t+1)+' 列</button>').join('')+'</nav>'+
      '<div class="beltPick">'+list.map((id,i)=>'<button data-pick-slot="'+i+'" aria-pressed="'+(pick===i)+'"><kbd>'+mappedKey('F'+(i+1))+'</kbd>'+beltIcon(id)+beltNames[id]+'</button>').join('')+'</div>'+
      '<div class="beltChoices">'+Object.entries(beltNames).map(([id,n])=>'<button data-pocket-id="'+id+'" aria-pressed="'+(list[pick]===id)+'">'+beltIcon(id)+n+'</button>').join('')+'</div>':
      keyboardBoard(profile.keys,keyDetails());
    drawBelt(body);body.scrollTop=scroll;body.scrollLeft=left;
  }
  function commit(message='已套用'){
    useKeyMap(profile.keys);render();
    edit(write()?message:'無法寫入瀏覽器，僅本次有效');
  }
  function rememberKeys(){
    history.push({...profile.keys});
    if(history.length>24)history.shift();
  }
  function assignKey(id,code){
    if(!id)return;
    const old=locate(profile.keys[id]),target=locate(code);
    if(target===old)return selectKey();
    if(!target||target.disabled)return selectKey(id,'這是保留鍵，請換一個位置。');
    const message=old.title+(target.dataset.remap?'　⇄　':'　→　')+target.title;
    rememberKeys();
    if(!exchangeKey(profile.keys,id,code)){history.pop();return selectKey(id,'無法配置這個按鍵');}
    listen='';clear();commit(message);play('chooseUI');
    const btn=locate(code);
    btn.focus({preventScroll:true});btn.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function open(){
    if(settings.open||!configurable())return;
    direct=!page();
    if(direct)showPause();
    if(!modal.open)return;
    clear();listen='';history.length=0;panel='keys';
    settings.showModal();edit();body.scrollTop=body.scrollLeft=0;play('openUI');
  }
  function finish(){
    const back=direct && page()==='pause';
    direct=false;listen='';settings.close();
    if(back)close();
  }
  settings.addEventListener('cancel',e=>{e.preventDefault();if(listen)selectKey();else finish();});
  settings.addEventListener('close',()=>{listen='';dragKey='';clear();play('closeUI');});
  modal.addEventListener('close',()=>{if(settings.open&&!modal.open)settings.close();});
  settings.addEventListener('input',e=>{
    const id=e.target.dataset.opacity;
    if(!['self','others'].includes(id))return;
    const value=Number(e.target.value);
    profile.effects[id]=value;e.target.nextElementSibling.textContent=value+'%';
    if(!write())status.textContent='設定只在本次有效';
  });
  settings.onclick=e=>{
    const b=e.target.closest('button');
    if(!b||b.disabled)return;
    const d=b.dataset;
    if(d.exitDeck!==undefined)return finish();
    if(d.cancelKey!==undefined)return selectKey();
    if(d.locate){
      const target=locate(d.locate);
      if(target)body.scrollLeft=body.scrollLeft+target.getBoundingClientRect().left-body.getBoundingClientRect().left-(body.clientWidth-target.offsetWidth)/2;
      return;
    }
    if(d.code){
      if(listen)return assignKey(listen,d.code);
      return d.remap?selectKey(d.remap):selectKey('','空鍵 · 先選要移動的功能，再點這裡。');
    }
    listen='';
    if(d.section){panel=d.section;body.scrollTop=body.scrollLeft=0;}
    if(d.beltPage!==undefined){profile.tab=Number(d.beltPage);pick=0;return commit();}
    if(d.pickSlot!==undefined)pick=Number(d.pickSlot);
    if(d.pocketId){profile.belt[profile.tab*4+pick]=d.pocketId;return commit();}
    if(d.undoKey!==undefined && history.length){profile.keys=history.pop();return commit('已復原上一步');}
    if(d.impact!==undefined){profile.effects.impact=!profile.effects.impact;return commit();}
    if(d.resetDeck!==undefined){
      if(panel==='effects'){Object.assign(profile.effects,deviceProfile().effects);return commit();}
      if(panel==='items'){profile.belt=deviceProfile().belt;profile.tab=0;}
      else{rememberKeys();profile.keys=deviceProfile().keys;}
      return commit('已還原預設');
    }
    if(d.resetWindows!==undefined){profile.pos={};refreshPosition();return commit();}
    edit();
  };
  body.addEventListener('dragstart',e=>{
    const cap=e.target.closest('[data-remap]');
    if(!cap)return;
    dragKey=cap.dataset.remap;selectKey(dragKey);
    e.dataTransfer.setData('text/plain',dragKey);e.dataTransfer.effectAllowed='move';
  });
  function resetDragKey(){dragKey='';hover?.classList.remove('overKey');hover=null;}
  body.addEventListener('dragover',e=>{
    if(!dragKey)return;
    const cap=e.target.closest('.keyCap:enabled');
    if(hover!==cap){hover?.classList.remove('overKey');hover=cap;hover?.classList.add('overKey');}
    if(cap)e.preventDefault();
  });
  body.addEventListener('drop',e=>{
    if(!dragKey)return;
    e.preventDefault();
    const code=e.target.closest('.keyCap:enabled')?.dataset.code,id=dragKey;
    resetDragKey();if(code)assignKey(id,code);
  });
  body.addEventListener('dragend',()=>{if(dragKey){resetDragKey();selectKey();}});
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
      if(e.isComposing||e.altKey||e.metaKey||e.ctrlKey)return;
      if(e.code==='Escape'){e.preventDefault();if(!e.repeat){if(listen)selectKey();else finish();}return;}
      if(panel!=='keys'||e.code==='Tab')return;
      if(listen){
        e.preventDefault();
        if(!e.repeat && e.code==='Enter' && e.target.matches('.keyCap:enabled'))assignKey(listen,e.target.dataset.code);
        else if(!e.repeat)assignKey(listen,e.code);
        return;
      }
      const cap=locate(e.code);
      if(cap && !cap.disabled && !(e.code==='Space' && e.target.matches('button:focus-visible'))){
        e.preventDefault();
        if(!e.repeat){
          cap.classList.add('testKey');status.textContent=cap.title;
          setTimeout(()=>{cap.classList.remove('testKey');if(!listen&&status.textContent===cap.title)status.textContent=hintText;},430);
        }
      }
      return;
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
  function bindItem(index,id){
    if(!available()||!Number.isInteger(index)||index<0||index>3||!beltStock(id))return false;
    profile.belt[profile.tab*4+index]=id;write();render();play('chooseUI');return true;
  }
  return {tick,legends,open,bindItem};
}
