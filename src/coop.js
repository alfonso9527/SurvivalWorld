import { gameKey } from './action-keys.js';
import { coopEdits, applyCoopEdit, refreshCoopHero } from './coop-profile.js';
import { coopClock } from './coop-clock.js';
import { coopDeath } from './game.js';
import { STEP } from './data.js';
import { canTeleport } from './friend-visit.js';
import { coopWorld, coopRights } from './coop-world.js';
import { coopPicture, coopEncoder, coopDecode, coopKeys, heldCoop } from './coop-net.js';
import { receiveCoop } from './coop-credit.js';
import { coopPanel } from './coop-ui.js';
import { validMailSave } from './save.js';

const coopStorage='survivalworld:coop:1';
export function setupCoop(s,api,controls,save,emit,onExit,suspended=()=>false,blocked=()=>false){
  if(!api?.wire)return null;
  const panel=coopPanel(s,command,controls.clear);
  let background=null,session=null,w=null,guest=null,opening=false,inflight=false,leaving=false,clock=0,beat=0,paint=0,lastSave=0;
  let message='',until=0,timer,online=0,delay=0,remoteAt=0,order=0,meta,dirty=false,quit=0;
  const say=(text,ms=2300)=>{message=text;until=performance.now()+ms;emit('note',text);};
  const request=(op,args)=>api.request('coop_'+op,args);
  function remember(){
    try{
      if(session)sessionStorage.setItem(coopStorage,JSON.stringify({ticket:session.ticket,avatar:s.hero.id}));
      else sessionStorage.removeItem(coopStorage);
    }catch{}
  }
  function syncHero(){
    if(!guest || guest.edits.next || !meta?.scene || meta.scene.duel || meta.down)return;
    refreshCoopHero(s,meta.scene.hero);guest.edits.reset(s.hero);
  }
  function stop(text){
    clearInterval(timer);background?.close();background=null;
    if(w && s.coopDown){
      if(s.coopDown.id===s.hero.id && s.coopDown.until<=Date.now() && !s.dead)coopDeath(s,'共闖倒地後未獲救援',emit);
      delete s.coopDown;
    }
    for(const a of w?.team??[])a.pipe?.close();
    guest?.pipe.close();guest=null;session=null;meta=null;w=null;opening=leaving=inflight=false;
    message='';delay=order=clock=paint=beat=remoteAt=quit=0;remember();panel.hide();controls.clear();
    save.write(s);onExit();if(text)emit('note',text);
  }
  function command(id){
    if(!session || leaving)return;
    if(id==='panel')return panel.toggle();
    if(id==='exit'){
      if(guest && meta && !quit && !meta.down){
        guest.cmd='quit';quit=performance.now()+5000;return say('正在結算物資…',5000);
      }
      if(meta?.down || w?.team[0]?.down)return say('倒地中，等待救援');
      leaving=true;void pulse();return;
    }
    if(w){
      const [op,num,key]=id.split(':'),a=w.team.find(o=>o.id===Number(num));
      if(op==='allow' && a?.guest && Object.hasOwn(coopRights,key)){
        a.rights[key]=!a.rights[key];(s.coopRights??={})[a.id]={...a.rights};
        a.options=true;dirty=true;return;
      }
      if(op==='kick' && a?.guest){a.end=true;void pulse();return;}
      w.call(w.team[0],id);
    }else guest.cmd=id;
  }
  function linkPlayer(info){
    const notes=[];
    const a=w.add(info,(kind,text,x,y,cue,num)=>{
      if(['inspect','contract','promotion','portTrade','metroGate'].includes(kind)){
        a.action={id:(a.eventId=(a.eventId??0)+1),kind,value:text};return;
      }
      if(text)notes.push(String(text).slice(0,150));
      if(num && ['hit','critical','hurt'].includes(kind))a.fx=[kind,x,y,Math.round(num.amount)];
    });
    if(!a)return;
    a.notes=notes;a.encode=coopEncoder();a.keys={};a.reset=true;a.lag=performance.now();
    a.pipe=api.wire(a.ticket,true,m=>{
      if(!w || a.end || !m || !Number.isSafeInteger(m.serial))return;
      if(a.serial>=m.serial && a.instance===m.instance)return;
      // 計時器被節流時，先用舊方向結算到按鍵改變的瞬間。
      background?.pump();
      if(!w || a.end || leaving)return;
      if(a.instance!==m.instance){a.editSeq=0;a.rejected=0;}
      a.serial=m.serial;a.instance=m.instance;
      if(m.edit && !w.raid && !a.down && m.edit.seq>a.editSeq && Number.isSafeInteger(m.edit.seq)){
        if(!applyCoopEdit(a,m.edit)){a.rejected=m.edit.seq;a.editSeq=m.edit.seq;}
      }
      if(!a.ready && w.raid)return;
      a.away=!!m.away;
      if(a.away){a.keys={};a.held={};a.reset=true;return;}
      a.ready=true;a.lag=performance.now();a.options=!!m.panel;
      a.reset||=!!m.reset;
      a.held=heldCoop(coopKeys(m.keys));
      a.keys={...a.keys,...coopKeys(m.keys)};
      if(typeof m.cmd==='string' && m.cmd.length<75 && m.cmd!=='kick')a.cmd=m.cmd;
    });
  }
  function clientView(r){
    const local={edits:coopEdits(s.hero),retry:0,reset:true,keys:{},serial:0,instance:crypto.randomUUID(),last:0};
    local.pipe=api.wire(r.ticket,false,m=>{
      if(guest!==local || !m)return;
      try{
        if(local.pos && meta)Object.assign(meta.scene.hero,local.pos);
        const next=coopDecode(meta,m,order);
        if(!next?.scene?.hero || !next.roster){local.reset=true;return;}
        const fresh=next.scene.hero,prev=local.pos;
        if(prev && Math.abs(prev.x-fresh.x)<140 && Math.abs(prev.y-fresh.y)<95)local.blend={...prev,start:performance.now()};
        else local.blend=null;
        local.pos={x:fresh.x,y:fresh.y};
        meta=next;order=m.seq;local.reset=false;remoteAt=performance.now();
        if(m.ack?.instance===local.instance && local.edits.next && m.ack.seq>=local.edits.next.seq){
          if(m.ack.rejected===local.edits.next.seq)say('個人設定已儲存，請重新加入以套用到共闖角色');
          local.edits.accept(m.ack.seq);local.retry=0;
        }
        if(m.action && m.action.id!==local.action){
          local.action=m.action.id;
          if(['inspect','contract','promotion','portTrade','metroGate'].includes(m.action.kind))emit(m.action.kind,m.action.value);
        }
        if(m.note)emit('note',String(m.note).slice(0,150));
        if(m.fx)emit(m.fx[0],'',m.fx[1],m.fx[2],null,{amount:m.fx[3],source:'hero'});
      }catch{local.reset=true;}
    });
    return local;
  }
  function sync(r){
    online=performance.now();delay=r.delay??0;
    if(!w){
      if(r.receipt){
        const stale=guest.edits.seq && (r.receipt.instance!==guest.instance || (r.receipt.edits??0)<guest.edits.seq);
        const receipt=stale?{...r.receipt,hp:undefined,needs:undefined}:r.receipt;
        if(!receiveCoop(s,session.ticket,receipt,save.write))say('同步未完成，正在重試');
        guest.edits.reset(s.hero);
        if(!stale)syncHero();
      }
      if(r.receipt?.death || s.dead)leaving=true;
    }
    if(r.result!=='ok')return stop('共闖已結束 · 已返回自己電梯');
    if(w){
      for(const a of w.team.slice(1))if(!r.roster.some(b=>b.ticket===a.ticket)){
        a.pipe.close();w.remove(a);
      }
      for(const row of r.roster)if(row.init && !w.team.some(a=>a.ticket===row.ticket))linkPlayer(row);
    }
  }
  async function pulse(){
    if(!session || inflight)return;
    const current=session;inflight=true;beat=performance.now();
    const args={ticket:session.ticket};
    if(w){
      args.known=w.team.slice(1).map(a=>a.ticket);
      args.reports=w.team.slice(1).filter(a=>a.ready || a.end).flatMap(a=>{
        const r=w.report(a),hash=JSON.stringify({...r,seq:0});
        if(hash===a.published && !leaving)return [];
        a.pendingHash=hash;
        return [r];
      });
    }
    const end=leaving;
    try{
      const result=await request(end?'leave':'tick',args);
      if(current===session){
        if(w && result.result==='ok')for(const a of w.team)if(a.pendingHash){a.published=a.pendingHash;a.pendingHash=null;}
        sync(result);
      }
    }catch{
      if(session===current && performance.now()-online>=60000)stop('連線逾時 · 已離開共闖');
    }finally{
      if(session===current){
        inflight=false;
        if(!end && leaving)void pulse();
      }
    }
  }
  async function open(op,args={}){
    if(opening || session)return '已在共闖中';
    if(s.dead || s.travel || s.hero.career.stage!=='play' || op!=='resume' && !canTeleport(s))return '請先空手返回自己的電梯，處理造反後再連線';
    opening=true;
    try{
      if(api.save && await api.save()===false)return '請先完成雲端同步';
      const r=await request(op,args);
      if(r.result!=='ok'){
        if(op==='resume' && r.result==='closed' && r.receipt)receiveCoop(s,args.ticket,r.receipt,save.write);
        return ({closed:'主人未開放共闖或已離線',full:'這座電梯已滿 4 人',busy:'請先回電梯，或等待上一場連線逾時'})[r.result]??'暫時無法加入';
      }
      session={ticket:r.ticket,me:r.me,host:r.host};remoteAt=performance.now();remember();controls.clear();
      if(r.me===r.host)w=coopWorld(s,r,emit,save.write);
      else guest=clientView(r);
      sync(r);
      beat=performance.now();
      background=coopClock(w?advanceHidden:null,hidden=>{
        controls.clear();
        if(!guest)return;
        guest.keys={};guest.reset=true;guest.last=-Infinity;
        if(hidden)guest.pipe.send({instance:guest.instance,serial:++guest.serial,keys:{},away:true});
        else remoteAt=performance.now();
      });
      timer=setInterval(()=>{
        if(session && !suspended() && (!w || !document.hidden || leaving))void pulse();
      },1900);
      say(w?'共闖已開放 · 等待好友加入':'正在前往好友的世界');
      return '';
    }catch(e){if(session)stop();return '連線中斷，請重試';}
    finally{opening=false;}
  }
  function drawGuest(now){
    if(!meta)return s;
    const scene=meta.scene;
    if(guest.blend){
      const t=Math.min(1,(now-guest.blend.start)/110);
      for(const k of ['x','y'])scene.hero[k]=guest.blend[k]+(guest.pos[k]-guest.blend[k])*t;
    }
    return {...scene,home:{...s.home,...scene.home},calendarStart:s.calendarStart};
  }
  function sendKeys(now){
    const idle=panel.open || blocked();
    const k=idle?{axis:0,attack:false,down:false,jumpHeld:false,heldArts:0}:controls.poll(),sig=JSON.stringify(heldCoop(k));
    if(idle)guest.keys={};
    const edit=now>=guest.retry?guest.edits.next:undefined;
    Object.assign(guest.keys,k);
    const edge=sig!==guest.sig || guest.panel!==panel.open || Object.keys(guest.keys).some(key=>!Object.hasOwn(heldCoop({}),key));
    // 按下及放開都走快速通道。持續相同輸入沿用心跳，不逐幀傳送。
    if(now<guest.last+(guest.reset?350:edge?20:55) || !edit && !guest.cmd && !guest.reset && now<guest.last+700 && !edge)return;
    if(guest.pipe.send({instance:guest.instance,serial:++guest.serial,edit,keys:guest.keys,reset:guest.reset,cmd:guest.cmd,panel:panel.open})){
      if(edit)guest.retry=now+450;
      guest.cmd='';guest.keys={};guest.sig=sig;guest.last=now;guest.panel=panel.open;
    }
  }
  function advanceHidden(dt,now){
    if(!session || !w || suspended())return;
    try{
      frame(dt,now,true);
      if(session && now-beat>=1900)void pulse();
    }catch(e){console.error(e);leaving=true;void pulse();}
  }
  function frame(dt,now,hidden=false){
    if(!session)return;
    const age=Math.max((now-online)/1000,delay+(now-online)/1000);
    if(age>60)return stop('主人斷線逾時 · 已返回自己電梯');
    if(w){
      if(!leaving && age<7){
        clock+=dt;
        while(clock>=STEP && !w.done){
          for(const a of w.team.slice(1)){
            if(a.cmd){w.call(a,a.cmd);a.cmd='';}
          }
          w.run(a=>{
            if(!a.guest)return hidden || panel.open || blocked()?{}:controls.poll();
            if(a.away || now-a.lag>1300){a.keys={};return {};}
            const keys={...a.held,...a.keys};a.keys={};return keys;
          });
          clock-=STEP;
        }
      }
      if(now>=paint && !leaving){
        paint=now+120;
        for(const a of w.team.slice(1)){
          if(!a.ready || a.away || a.end || now-a.lag>5000)continue;
          const packet=a.encode(coopPicture(w,a,a.options),a.reset);
          packet.note=a.notes.at(-1);packet.fx=a.fx;
          if(a.editSeq)packet.ack={instance:a.instance,seq:a.editSeq,rejected:a.rejected};
          packet.action=a.action;
          if(a.pipe.send(packet)){a.reset=false;a.notes.length=0;a.fx=null;a.action=null;}
          else a.reset=true;
        }
      }
      if(!leaving && (w.done || s.dead)){leaving=true;void pulse();}
      if(!leaving && (dirty || now-lastSave>=1200)){
        if(validMailSave({version:25,state:s}))save.write(s);
        else say('目前無法存檔，請先返回電梯');
        dirty=false;lastSave=now;
      }
      if(hidden)return;
      meta=coopPicture(w,w.team[0],panel.open);
    }else if(!leaving){
      if(quit && now>quit || now-remoteAt>60000){leaving=true;void pulse();}
      if(now-remoteAt>2300)guest.reset=true;
      sendKeys(now);
    }
    const status=leaving?'正在結算…':age>=7?'連線中斷 · 保留 '+Math.ceil(60-age)+' 秒':now<until?message:
      guest && now-remoteAt>4000?'等候主人同步…':'';
    panel.sync(meta,w,session.me,status);
    return {scene:w?w.raid?.scene??s:drawGuest(now),allies:meta?.allies??[],roster:meta?.roster??[]};
  }
  window.addEventListener('keydown',e=>{
    if(!session || blocked() || !w?.raid && !meta?.scene?.duel || e.repeat || e.isComposing || e.ctrlKey || e.altKey || e.metaKey)return;
    const p=w?.team[0]?.battle?.hero??(w?s.hero:meta?.scene?.hero);
    if(!p)return;
    const k=(p.divine?{Digit6:'form-1',Digit7:'form-2',Digit8:'form-3',Digit9:'form-0'}:p.legion?{Digit2:'send',Digit3:'back',Digit5:'royal'}:p.pack?{Digit5:'saddle'}:{})[gameKey(e)];
    if(k){e.preventDefault();e.stopImmediatePropagation();command(k);}
  },true);
  function resume(){
    let previous;
    try{previous=JSON.parse(sessionStorage.getItem(coopStorage));}catch{}
    if(!previous || previous.avatar!==s.hero.id || s.dead)return false;
    void open('resume',{ticket:previous.ticket}).then(msg=>{if(msg){remember();emit('note',msg);onExit();}});
    return true;
  }
  return {open,frame,command,resume,syncHero,
    changed(next){if(guest && next.hero.id===s.hero.id && !next.dead)guest.edits.changed(next.hero);},
    get scene(){return guest && meta?.scene?{...meta.scene,host:session.host}:null;},
    get guest(){return !!guest;},
    get panelOpen(){return panel.open;},
    get raid(){return !!(w?.raid || meta?.scene?.duel?.raid);},
    get down(){return !!(w?.team[0]?.down || meta?.down);},
    get busy(){return !!session || opening;},get active(){return !!session;}};
}
