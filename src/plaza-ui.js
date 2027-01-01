import { starChat } from './starport-ui.js';
import { inside } from './physics.js';
import { metroZone } from './metro.js';
import { atPort, portBots, portDistricts } from './plaza-data.js';
import { portReady, portName } from './plaza-trade.js';
import { portConversation } from './plaza-chat.js';
import { setupDeal } from './plaza-deal.js';

// 已解鎖的內測角色在所有單人場景只接收頻道，不公開座標或切換戰鬥規則。
export function chatLocation(s,connected) {
  const p=s.hero;
  if(atPort(p) && portReady(s))return 'port';
  if(!s.elevator.guildChat || s.dead || p.career.stage!=='play')return '';
  if(connected)return 'radio';
  // 獨立單機沿用原本能與人機對話的位置。
  return !s.travel && !p.guild && (metroZone(s.floor) || s.floor.room===-1 && inside(p))?'radio':'';
}

export function setupPlaza(s,write,stop,blocked,note,cloud=null,location=()=>s) {
  const box=document.createElement('aside');
  box.id='portChat';box.hidden=true;
  box.setAttribute('aria-label','星港聊天大廳');
  box.innerHTML='<div class="portHead"><strong>聊天大廳</strong><button title="人機名單"></button>'+
    '<button aria-label="展開聊天紀錄">↗</button><button aria-label="收起聊天">−</button></div>'+
    '<div class="portLog" role="log" aria-live="polite"></div><div class="portList" hidden></div>'+
    '<form><input maxlength="80" aria-label="輸入聊天訊息" placeholder="收木材 2、賣晶石 1…" autocomplete="off" enterkeyhint="send"><button>送出</button></form>';
  document.getElementById('game').append(box);
  const [,people,expand,fold]=box.firstChild.children;
  const [,log,list,form]=box.children,input=form.firstChild;
  const deal=setupDeal(s,write,message=>{view();post({text:message});note(message);},stop);
  let conversation,clock=0,wait=0,answer,mode='chat',place='',bulletin='';
  const social=cloud?starChat(box,cloud,view,note):null;
  function view(next='chat') {
    const mini=next==='mini',roster=next==='list',large=next==='large';
    box.dataset.mode=mode=next;
    people.hidden=expand.hidden=mini;
    people.textContent=roster?'回聊天':portBots.length+' 人機';
    expand.textContent=large?'↙':'↗';
    expand.setAttribute('aria-label',large?'縮小聊天紀錄':'展開聊天紀錄');
    fold.textContent=mini?'＋':'−';fold.setAttribute('aria-label',mini?'開啟聊天':'收起聊天');
    list.hidden=!roster;log.hidden=mini || roster;form.hidden=mini || roster;
    social?.show(mode);
    if(!log.hidden) log.scrollTop=log.scrollHeight;
  }
  people.onclick=()=>view(mode==='list'?'chat':'list');
  expand.onclick=()=>view(mode==='large'?'chat':'large');
  fold.onclick=()=>view(mode==='mini'?'chat':'mini');
  function trade(id,source,action,count) {
    s=location();deal.locate(s);
    if(!blocked() && portReady(s)) deal.open(id,source,action,count);
  }
  function post({who,text,op,qty,self}) {
    const pinned=log.scrollHeight-log.clientHeight-log.scrollTop<12;
    const row=document.createElement('div'),msg=document.createElement('span'),tag=document.createElement('b');
    tag.textContent=who?who.name:self?'我':'星港';
    tag.style.color=who?.color??(self?'#fbfaf0':'#ffd68a');
    msg.append(tag,' '+text);row.append(msg);
    if(who && portReady(s)) {
      const b=document.createElement('button');
      b.textContent='交易';b.title='與'+who.name+'交易';
      b.onclick=()=>trade(who.id,'chat',op,qty);
      row.append(b);
    }
    log.append(row);
    if(log.childElementCount>60) log.firstChild.remove();
    if(pinned || self || mode!=='large') log.scrollTop=log.scrollHeight;
  }
  for(const o of portBots) {
    const b=document.createElement('button');
    b.textContent=o.name+' · '+o.job+'　'+portDistricts[o.district].name+'　'+portName(o.goods)+' ›';
    b.onclick=()=>trade(o.id,'chat');list.append(b);
  }
  input.onfocus=stop;
  form.onsubmit=e=>{
    e.preventDefault();
    const text=input.value.trim().slice(0,80);
    if(!text || box.hidden || !conversation || blocked() || deal.busy()) return;
    if(social?.submit(text))return;
    if(answer) post(answer);
    post({text,self:true});input.value='';
    answer=conversation.reply(text);wait=.38;clock=0;
    input.blur();document.getElementById('screen').focus();
  };
  // 聊天輸入與交易視窗攔下遊戲快捷鍵，保留輸入法選字及原生按鈕操作。
  window.addEventListener('keydown',e=>{
    if(deal.busy()) {e.stopImmediatePropagation();return;}
    if(e.target===input) {
      e.stopImmediatePropagation();
      if(box.hidden || e.isComposing || e.keyCode===229) return;
      if(e.key==='Escape') {e.preventDefault();input.blur();}
      if(e.key==='Enter') {e.preventDefault();if(!e.repeat) form.requestSubmit();}
    } else if(e.key==='Enter' && !e.repeat && !box.hidden && !document.getElementById('dock').classList.contains('expanded') &&
        e.target.tagName!=='BUTTON' && !e.target.closest?.('input,textarea,[contenteditable=true]') && !blocked()) {
      e.preventDefault();e.stopImmediatePropagation();view();input.focus();
    }
  },true);
  function presence() {
    const room=chatLocation(s,!!social);
    social?.tick(s.elevator.guildChat?room:'',s.hero);
    return room;
  }
  function sync(dt) {
    s=location();deal.locate(s);
    const room=presence(),hub=room==='port';
    if(!room) {
      if(conversation) {
        deal.close();input.value='';answer=null;box.hidden=true;
        place='';
        if(s.dead) {social?.reset();log.replaceChildren();conversation=null;place='';}
      }
      return;
    }
    box.hidden=!!s.travel || blocked();
    if(box.hidden) {deal.close();return;}
    if(place!==room || !conversation) {
      place=room;clock=0;answer=null;
      if(!conversation) conversation=portConversation(s,Math.floor(s.floor.elapsed/15)%10);
      box.classList.toggle('remote',!hub);
      view(hub?'chat':'mini');
      post({text:hub?'本機人機頻道 · 點交易詢價，確認才成交。':'公會頻道已連線 · 可聊天，交易請回四樓。'});
      post(conversation.ambient());post(conversation.ambient());
      requestAnimationFrame(()=>{log.scrollTop=log.scrollHeight;});
    }
    const news=s.elevator.metropolis?.news.at(-1);
    if(news && news!==bulletin) {bulletin=news;post({text:news});}
    if(deal.busy()) return;
    if(answer && (wait-=dt)<=0) {post(answer);answer=null;}
    if((clock+=dt)>=7) {post(conversation.ambient());clock=0;}
  }
  return {sync,presence,trade,busy:deal.busy,get travelers(){return social?.tracks;}};
}
