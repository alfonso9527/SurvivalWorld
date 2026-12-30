import { starPose, starTracks } from './starport-actors.js';

// 私人通知只要求提早刷新，收不到通知時仍能自行補收。
export function starDelay(together,connected,count,moving){
  if(!together)return connected?8000:1800;
  return moving?(count>6?420:255):620;
}
export function starLink(cloud,roster,line,problem){
  let room='',visit='',frame='',since=0,me=0,tracks=new Map(),people=[];
  let due=0,busy=false,joined=false,notice=false,saving=false,failures=0,pending=null;
  let shared=false,look='',checkAt=0,online=true,lastMove=0,resting=true;
  const appearance=p=>JSON.stringify([p.id,p.rank,p.career.job,p.color,p.look,p.wear,p.raidGear?.wear]);
  function wake(){notice=true;}
  cloud.signal(wake);
  function clear(){
    const prev=visit;
    room='';visit='';frame='';joined=false;resting=true;pending=null;people=[];tracks.clear();me=0;since=0;failures=0;
    roster('離線',[],0);
    if(prev)void cloud.request('port_leave',{visit:prev}).catch(()=>{});
  }
  function disconnected(){online=false;if(room)clear();}
  function reconnect(){online=true;due=0;wake();}
  window.addEventListener('offline',disconnected);
  window.addEventListener('online',reconnect);
  window.addEventListener('pagehide',clear);
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)reconnect();
    else if(!shared)clear();
  });
  function send(text){
    if(!joined || !me || pending)return false;
    pending={messageId:crypto.randomUUID(),text};
    wake();return true;
  }
  // 每次只允許一個請求在途，延遲回覆不得把上一房的人物或對話帶進新場景。
  async function collect(p,token,now){
    busy=true;notice=false;
    const enter=!joined,mail=enter?null:pending;
    try{
      if(enter && saving){
        const ok=await cloud.save();
        if(visit!==token)return;
        if(ok===false)throw Error();
        saving=false;
      }
      const args={visit:token,since,frame,pose:room==='port'?starPose(p):null,...mail};
      const r=await cloud.request(enter?'port_join':'port_sync',args);
      if(visit!==token){
        if(enter && r.result==='ok')void cloud.request('port_leave',{visit:token}).catch(()=>{});
        return;
      }
      if(r.result==='expired' || r.result==='locked'){
        if(mail)problem('連線已過期，重新連線後請核對訊息。',mail.text);
        joined=false;tracks.clear();me=0;pending=null;saving=r.result==='locked';
        roster('重新連線',[],0);due=performance.now()+1300;return;
      }
      if(r.result==='slow' || r.result==='invalid'){
        if(mail){pending=null;problem(r.result==='slow'?'請間隔一秒再發言。':'請檢查訊息內容。',mail.text);}
        due=performance.now()+900;return;
      }
      if(r.result!=='ok' || (!Array.isArray(r.people) && (!frame || r.frame!==frame)))throw Error();
      failures=0;joined=true;me=r.me;since=r.since;frame=r.frame;
      if(mail)pending=null;
      if(r.people){
        people=r.people;
        tracks=starTracks(tracks,people,me,performance.now());
        roster('連線',people,me);
        lastMove=now;
      }
      for(const [,author,body,nickname] of r.lines)line(author,body,author===me,nickname);
      resting=now-lastMove>950;
      // 背景只保留在線狀態與訊息，讓伺服器在 24 秒期限內收到心跳。
      due=now+(document.hidden?6000:starDelay(tracks.size>0,cloud.connected(),people.length,!resting));
    }catch{
      if(visit!==token)return;
      if(mail && pending){pending=null;problem('無法確認送出結果，請先核對聊天紀錄。',mail.text);}
      frame='';me=0;tracks.clear();roster('重新連線',[],0);
      due=performance.now()+Math.min(8000,1000*2**failures++);
    }finally{busy=false;}
  }
  function tick(next,p,inWorld=next==='port'){
    shared=inWorld;
    if(!online || document.hidden && !shared)next='';
    if(next!==room){
      if(room)clear();
      if(!next)return;
      room=next;visit=crypto.randomUUID();saving=room==='port' || look!==appearance(p);
      due=0;checkAt=0;look=appearance(p);
      roster('連線中',[],0);
    }
    if(!room || busy)return;
    const now=performance.now();
    if(now>=checkAt){
      checkAt=now+1500;
      const style=appearance(p);
      if(style!==look && !pending){
        look=style;joined=false;saving=true;due=0;
      }
    }
    if(notice || now>=due || resting && tracks.size && (Math.abs(p.vx)>1 || !p.grounded))void collect(p,visit,now);
  }
  return {tick,send,get tracks(){return tracks;}};
}
