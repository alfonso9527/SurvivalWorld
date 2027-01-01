import { starLink } from './starport-link.js';
import { starName, starRole } from './starport-actors.js';
import { portDistricts, portIndex } from './plaza-data.js';

// 兩個頻道有各自的紀錄與草稿。真人文字只成為文字節點，不會開啟交易或送給人機。
export function starChat(box,cloud,view,note){
  const [head,local,bots,form]=box.children,input=form.firstChild,send=form.lastChild;
  const [tabs,people]=head.children;
  tabs.innerHTML='<button type="button">真人</button><button type="button">人機</button>';
  const [human,ai]=tabs.children,placeholder=input.placeholder;
  const log=document.createElement('div'),list=document.createElement('div');
  log.className='portLog starLog';log.setAttribute('role','log');log.setAttribute('aria-live','polite');
  list.className='portList starList';
  form.before(log,list);
  let live=true,ready=false,mode='chat',who=0,stamp='',count='',alert=false;
  const drafts=['',''];
  function channel(next){
    if(next!==live){
      drafts[Number(live)]=input.value;live=next;input.value=drafts[Number(live)];
    }
    view();
  }
  human.onclick=()=>channel(true);
  ai.onclick=()=>channel(false);
  function caption(){
    if(live){
      people.title='線上玩家名單';
      people.textContent=mode==='list'?'回聊天':count;
      input.placeholder=ready?'傳給所有在線旅人…':count+'…';
    }else{
      people.title='人機名單';input.placeholder=placeholder;
    }
    const retry=live && !ready;
    send.type=retry?'button':'submit';
    send.textContent=retry?'重連':'送出';
    send.title=retry?'立即重試真人聊天連線':'送出訊息';
    human.textContent=alert?'真人 •':'真人';
    human.title='跨世界聊天（Enter）';
  }
  function show(value){
    mode=value;
    human.setAttribute('aria-pressed',String(live));ai.setAttribute('aria-pressed',String(!live));
    log.hidden=!live || mode==='list' || mode==='mini';
    list.hidden=!live || mode!=='list';
    if(live)local.hidden=bots.hidden=true;
    if(!log.hidden){log.scrollTop=log.scrollHeight;alert=false;}
    caption();
  }
  function line(id,body,self,nickname){
    const near=log.scrollHeight-log.scrollTop-log.clientHeight<12;
    const row=document.createElement('div'),text=document.createElement('span'),name=document.createElement('b');
    name.textContent=!id?'星港':starName(id,nickname)+(self?'（我）':'');
    name.style.color=!id?'#ffd68a':self?'#fbfaf0':'#7cf2d1';
    text.append(name,' '+body);row.append(text);log.append(row);
    if(log.childElementCount>60)log.firstChild.remove();
    if(near || self || mode!=='large')log.scrollTop=log.scrollHeight;
    if(id && !self && log.hidden){alert=true;caption();}
  }
  function roster(status,rows,me){
    ready=!!me;count=ready?rows.length+' 在線':status;
    if(me){
      const mine=starName(me,rows.find(row=>row[0]===me)?.[6]);
      if(mine!==who)line(0,(who?'你已改名為':'你是')+mine+'。'+(who?'':'真人頻道共用，請勿透露帳密。交易請切換到人機。'));
      who=mine;
    }
    const entries=rows.map(([id,job,rank,,pose,here,nickname])=>{
      const place=pose?portDistricts[portIndex(pose[0])].name:here?'星港':'遠端聊天';
      return [starName(id,nickname)+(id===me?'（我）':''),starRole(job,rank)+' · '+place,id];
    });
    const key=JSON.stringify([status,entries]);
    if(key===stamp)return;
    stamp=key;list.replaceChildren();
    if(!me)list.textContent=status+'，恢復後自動更新。';
    for(const [name,role,id] of entries){
      const row=document.createElement('div'),tag=document.createElement('b');
      tag.textContent=name;row.append(tag,document.createTextNode(role));
      if(id!==me && cloud.addFriend){
        const b=document.createElement('button');b.textContent='＋ 好友';b.onclick=()=>cloud.addFriend(id);row.append(b);
      }
      list.append(row);
    }
    caption();
  }
  const link=starLink(cloud,roster,line,(why,text)=>{
    if(live && !input.value)input.value=text;
    else if(!live && !drafts[1])drafts[1]=text;
    line(0,why);note(why);
  });
  send.addEventListener('click',e=>{
    if(!live || ready)return;
    e.preventDefault();link.reconnect();
    note('正在重新連線，草稿會保留。');
  });
  function submit(text){
    if(!live)return false;
    if(link.send(text))input.value='';
    else note(ready?'上一則訊息正在送出。':'真人頻道連線中，文字尚未送出。');
    return true;
  }
  function reset(){
    input.value='';drafts.fill('');log.replaceChildren();who=0;alert=false;live=true;
  }
  return {show,submit,reset,tick:link.tick,get tracks(){return link.tracks;}};
}
