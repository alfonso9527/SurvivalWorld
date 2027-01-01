import { gameKey } from './action-keys.js';
import { starName, starPose } from './starport-actors.js';
import { canTeleport, friendRoom, walkFriendRoom, friendTracks } from './friend-visit.js';
import { paintFriendRoom } from '../assets/friend-visit.js';

const friendErrors={missing:'找不到旅人或好友關係已變動。',exists:'已有邀請或已是好友。',denied:'請檢查登入與好友狀態。',closed:'好友已關閉來訪。',busy:'尚未同步電梯。',slow:'操作太快，請稍候。',full:'名單已滿或電梯太大。',invalid:'請檢查旅人編號或訊息。'};
export function setupFriends(s,api,blocked,stop,note,coop){
  if(!api)return null;
  const key=document.createElement('button'),d=document.createElement('dialog');
  key.id='friendKey';key.className='mailEntry';key.title='好友與私聊';key.setAttribute('aria-label','好友與私聊');
  key.innerHTML='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="7" r="4"/><circle cx="18" cy="9" r="3"/><path d="M1 21v-3a8 6 0 0 1 16 0v3zm17 0v-3q0-3-2-5 7 0 7 6v2z"/></svg><span>好友</span><b></b>';
  document.getElementById('guideBook').before(key);
  d.id='friendDialog';d.setAttribute('aria-label','好友與私聊');
  d.innerHTML='<div class="frTop"><button data-f="back">‹ 好友</button><strong>好友</strong><button data-f="close" aria-label="關閉">✕</button></div>'+
    '<section class="frList"><form class="frAdd"><input inputmode="numeric" maxlength="16" placeholder="輸入旅人編號" aria-label="旅人編號"><button>＋ 加好友</button></form>'+
    '<div class="frBar"><button data-f="allow"></button><button data-f="reload">↻ 更新</button></div><small>成為好友即可私聊。開放來訪時，好友可進入上次同步的電梯。</small><div class="frPeople"></div></section>'+
    '<section class="frRoom" hidden><canvas width="640" height="244"></canvas><div class="frBar"><button data-f="down">▼</button><strong></strong><button data-f="up">▲</button><button data-f="return">回自己電梯</button></div><small>點地面走動 · A / D 移動 · W / S 換層</small></section>'+
    '<section class="frChat" hidden><div class="frLines" role="log"></div><form><input maxlength="160" aria-label="私聊訊息" placeholder="只傳給這位好友" autocomplete="off"><button>送出</button></form><small>保留最近 100 則。解除好友會清除雙方紀錄。</small></section><div class="frNote" role="status"></div>';
  document.body.append(d);
  if(coop)d.querySelector('.frBar').insertAdjacentHTML('afterend','<div class="frCoop"><button data-f="host">開放共闖</button><small>最多 4 人 · 共享掉落 · 倒地 30 秒後死亡。切換分頁不暫停，主人須保持遊戲開啟。加入後由主人模擬角色戰鬥，限信任的好友。</small></div>');
  const q=k=>d.querySelector(k),say=text=>q('.frNote').textContent=text;
  const list=q('.frList'),room=q('.frRoom'),chat=q('.frChat'),canvas=q('canvas'),lines=q('.frLines'),add=q('.frAdd input'),input=q('.frChat input');
  let book,peer,walk,tracks=new Map(),retry,confirm,epoch=0,writing=false,last=0,next=0,pending=false,lastList=0,refreshAt=0;
  const badge=key.querySelector('b');
  const params=p=>({id:p.id,pair:p.pair});
  const call=async(op,args={})=>{
    const r=await api.request('friends_'+op,args);
    if(r.result!=='ok')throw Error(friendErrors[r.result]??'暫時無法連線。');
    return r;
  };
  const label=p=>starName(p.id,p.name);
  function rowButton(row,op,title,id,off=false){
    const b=document.createElement('button');b.type='button';b.textContent=title;
    b.dataset.f=op;b.dataset.id=id;b.disabled=off;row.append(b);
  }
  function roster(){
    if(!book)return;
    badge.textContent=String(book.people.reduce((sum,p)=>sum+(p.status==='incoming'?1:p.unread),0)||'');
    if(!d.open || peer)return;
    q('.frTop strong').textContent='好友 · 我的編號 #'+book.me;
    if(coop){q('.frCoop').hidden=coop.busy;q('[data-f=host]').disabled=coop.busy || !book.allow;}
    q('[data-f=allow]').textContent=book.allow?'● 已開放好友來訪':'○ 不開放來訪';
    q('[data-f=allow]').setAttribute('aria-pressed',String(book.allow));
    const root=q('.frPeople');root.replaceChildren();
    if(!book.people.length)root.textContent='還沒有好友。可從星港真人名單選擇旅人。';
    for(const status of ['incoming','friend','sent']){
      for(const p of book.people.filter(p=>p.status===status)){
        const row=document.createElement('article'),tag=document.createElement('strong');
        const friend=status==='friend',incoming=status==='incoming';
        row.dataset.online=!!p.online;
        tag.textContent=label(p)+'　'+(incoming?'想加你好友':friend?(p.online?'● 在線':'離線'):'等待回覆');row.append(tag);
        if(confirm===p.pair){
          tag.textContent='解除 '+label(p)+' 並清除雙方私聊？';
          rowButton(row,'cancel','保留',p.id);rowButton(row,'remove','確認解除',p.id);
        }else{
          if(friend){
            rowButton(row,'chat','私聊'+(p.unread?' · '+p.unread:''),p.id);
            if(coop && !coop.busy && book.worlds?.includes(p.id))rowButton(row,'join','一起闖關',p.id);
            if(!coop?.busy)rowButton(row,'visit',p.open?'傳送':'未開放',p.id,!p.open);
          }else if(incoming)rowButton(row,'accept','接受',p.id);
          rowButton(row,friend?'confirm':'remove',friend?'解除':incoming?'婉拒':'取消邀請',p.id);
        }
        root.append(row);
      }
    }
  }
  function display(target=null,guest=null){
    epoch++;peer=target;walk=guest;confirm=null;retry=null;
    list.hidden=!!peer;chat.hidden=!peer;room.hidden=!walk;d.classList.toggle('isGuest',!!walk);
    q('[data-f=back]').hidden=!peer;
    lines.replaceChildren();input.value='';say('');
    if(peer)q('.frTop strong').textContent=(walk?'傳送至 ':'私聊 · ')+label(peer)+(walk?' 的電梯':'');
    else roster();
    next=0;refreshAt=0;
  }
  function messages(data){
    if(!peer || !d.open || data.unchanged)return;
    const end=String(data.lines.at(-1)?.[0]??0);
    if(lines.lastElementChild?.dataset.seq===end)return;
    const bottom=!lines.childNodes.length || lines.scrollHeight-lines.scrollTop-lines.clientHeight<22;
    lines.replaceChildren();
    if(!data.lines.length)lines.textContent='只有你和 '+label(peer)+' 能看見這段私聊。';
    for(const [seq,mine,text,at] of data.lines){
      const row=document.createElement('div'),time=document.createElement('small');
      row.dataset.seq=seq;row.className=mine?'frMine':'frOther';
      time.textContent=(mine?'我':label(peer))+' · '+new Date(at).toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit'});
      row.append(time,document.createTextNode(text));lines.append(row);
    }
    if(bottom || data.lines.at(-1)?.[1])lines.scrollTop=lines.scrollHeight;
    peer.unread=0;roster();
  }
  async function refresh(){
    if(pending || writing || document.hidden || !d.open && blocked())return;
    pending=true;const version=epoch;
    try{
      if(!peer){
        const r=await call('list',{pose:canTeleport(s)?starPose(s.hero):null});
        if(epoch!==version)return;
        if(coop && !coop.active && d.open){
          const state=await api.request('coop_list',{});
          if(epoch!==version)return;
          r.worlds=state.worlds??[];
        }
        tracks=friendTracks(tracks,r.visitors,performance.now());lastList=performance.now();
        if(JSON.stringify(r.people)!==JSON.stringify(book?.people) || book?.allow!==r.allow || String(r.worlds)!==String(book?.worlds)){book=r;roster();}
        else if(d.open && !q('.frPeople').childNodes.length)roster();
      }else{
        if(walk){
          const r=await call('pulse',{...params(peer),pose:starPose(walk)});
          if(epoch!==version)return;
          walk.tracks=friendTracks(walk.tracks,r.host?[r.host]:[],performance.now());
        }
        if(performance.now()>=refreshAt && !document.hidden){
          const r=await call('thread',{...params(peer),after:lines.lastElementChild?.dataset.seq});
          if(epoch===version && !writing){messages(r);refreshAt=performance.now()+2300;}
        }
      }
    }catch(e){
      if(epoch===version){
        tracks.clear();
        if(walk || peer && [friendErrors.missing,friendErrors.denied].includes(e.message))display();
        if(d.open)say(e.message);
      }
    }finally{pending=false;}
  }
  async function act(op,extra={},target=null){
    if(writing)return;
    writing=true;const version=++epoch;say('');input.readOnly=true;
    try{
      const r=await call(op,extra);
      if(version!==epoch)return;
      if(op==='visit'){display(target,friendRoom(r.room));walk.tracks=friendTracks(new Map(),r.host?[r.host]:[],performance.now());}
      else if(op==='send'){input.value='';retry=null;messages(r);refreshAt=performance.now()+1800;input.focus();}
      else{
        if(op==='request')add.value='';
        confirm=null;book=null;next=0;q('.frPeople').replaceChildren();
        say(({request:'已送出邀請。',accept:'已成為好友。',remove:'已更新名單。',welcome:'已更新來訪設定。'})[op]);
      }
    }catch(e){if(version===epoch)say(e.message);}
    finally{writing=false;input.readOnly=false;}
  }
  function open(id){
    if(blocked() || d.open)return;
    stop();d.showModal();display();add.value=id?String(id):'';
    if(id)add.focus();
  }
  key.onclick=()=>open();
  d.onclose=()=>{display();stop();document.getElementById('screen').focus();};
  q('.frAdd').onsubmit=e=>{
    e.preventDefault();const id=Number(add.value.trim().replace(/^#/,''));
    if(!Number.isSafeInteger(id) || id<=0 || id===book?.me)return say('請輸入其他旅人的編號。');
    void act('request',{id});
  };
  q('.frChat form').onsubmit=e=>{
    e.preventDefault();const text=input.value.trim();
    if(!text || !peer || writing)return;
    if(retry?.text!==text)retry={text,nonce:crypto.randomUUID()};
    void act('send',{...params(peer),...retry});
  };
  function shift(n){if(walk)walkFriendRoom(walk,0,n);}
  d.onclick=e=>{
    const b=e.target.closest('button[data-f]');if(!b)return;
    const op=b.dataset.f;
    if(coop?.busy && ['host','join','visit'].includes(op))return;
    if(op==='close' || op==='return')return d.close();
    if(writing)return;
    if(op==='back')return display();
    if(op==='reload'){next=0;say('');return;}
    if(op==='up' || op==='down')return shift(op==='up'?1:-1);
    if(!book)return;
    if(coop && (op==='host' || op==='join')){
      const p=book.people.find(o=>o.id===Number(b.dataset.id));
      if(op==='join' && !p)return;
      writing=true;say('連線中…');
      void coop.open(p?'join':'open',p?params(p):{}).then(err=>{
        writing=false;if(err)say(err);else d.close();
      });return;
    }
    if(op==='allow')return void act('welcome',{allow:!book.allow});
    const p=book.people.find(o=>o.id===Number(b.dataset.id));if(!p)return;
    if(op==='confirm' || op==='cancel'){confirm=op==='confirm'?p.pair:null;roster();return;}
    if(op==='chat')return display(p);
    if(op==='visit'){
      if(!canTeleport(s))return say('請先空手回到自己的電梯並處理造反。');
      return void act(op,{...params(p),pose:[110,264,-1,1,0]},p);
    }
    if(op==='accept' || op==='remove')void act(op,params(p));
  };
  canvas.onclick=e=>{
    if(walk)walk.goal=walk.cam+(e.clientX-canvas.getBoundingClientRect().left)*canvas.width/canvas.clientWidth;
  };
  d.onkeydown=e=>{
    if(e.target.tagName==='INPUT' || !walk)return;
    if(['KeyA','ArrowLeft','KeyD','ArrowRight'].includes(gameKey(e))){
      e.preventDefault();walk.axis=['KeyA','ArrowLeft'].includes(gameKey(e))?-1:1;
    }
    if(!e.repeat && ['KeyW','KeyS','ArrowUp','ArrowDown'].includes(gameKey(e))){e.preventDefault();shift(['KeyW','ArrowUp'].includes(gameKey(e))?1:-1);}
  };
  d.onkeyup=()=>{if(walk)walk.axis=0;};
  d.onfocusin=()=>{if(walk)walk.axis=0;};
  window.addEventListener('blur',()=>{if(walk)walk.axis=0;});
  function sync(now){
    const show=!s.dead && s.hero.career.stage==='play';
    key.hidden=!show;
    if(!show || d.open && blocked()){
      if(d.open)d.close();
      tracks.clear();return;
    }
    if(walk && !canTeleport(s)){d.close();note('已返回自己的電梯。');return;}
    if(walk){
      walkFriendRoom(walk,Math.min(.08,(now-last)/1000));
      q('.frRoom strong').textContent=(walk.deck+1)+' F';
      q('[data-f=down]').disabled=walk.deck===0;q('[data-f=up]').disabled=walk.deck===walk.cabin.decks.length;
      paintFriendRoom(canvas,walk,s.hero,now/1000);
    }
    last=now;
    if(now>lastList+21000)tracks.clear();
    if(now>=next && !pending && !writing && !document.hidden && (d.open || !blocked())){
      next=now+(walk || tracks.size?1250:d.open?2750:book?.people.length?11500:20000);
      void refresh();
    }
  }
  return {sync,open,get busy(){return d.open;},get visitors(){return canTeleport(s) && !walk?tracks:null;}};
}
