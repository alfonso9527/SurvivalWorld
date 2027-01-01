import { gameKey } from './action-keys.js';
import { bindingKeys, bindingInputs } from './skill-bar.js';
import { equippedArt, prayerSlot } from './careers.js';
import { godTraits } from './divine-traits.js';
import { masks, godForms } from './divine-data.js';
import { VERSION } from './data.js';
import { adamSessions, metroRoute, metroZone, metroNames, metroBoss, metroClock, metroRanking, metroRecall } from './metro.js';
import { adamHP, adamId, adamMoves, adamPhase, adamForms, adamFury, adamWaitMinutes, adamTargetHint, adamExperienceHint, adamPactHint, adamRate, adamRateText, autoPact, practicePact, trialLoan } from './adam-data.js';
import { metroSelection, metroJobs, metroDemos } from './metro-trial.js';
import { atPort } from './plaza-data.js';

const metroNum=n=>Math.ceil(n).toLocaleString('zh-TW');
const metroPut=(el,text)=>{if(el.textContent!==text) el.textContent=text;};
export function adamCountdown(until,now=Date.now()) {
  const seconds=Math.max(0,Math.ceil((until-now)/1000));
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}
export function setupMetro(s,params,demo,write,blocked,stop,note,visit=null) {
  const bar=document.createElement('aside'),modal=document.createElement('dialog');
  const {mode,job,march}=metroSelection(params);
  const shared=adamSessions.get(s);
  const leftUntil=b=>adamCountdown(b.until,shared?.now()??Date.now());
  let countdown=null,updateBoard=null;
  let waiting=demo && ['boss','last','army'].includes(mode),nextNews='',refreshAt=0;
  bar.id='metroBar';bar.hidden=true;
  bar.innerHTML='<button id="metroSetup">試玩設定</button><button id="metroStatus"><span></span><b></b><i></i></button>'+
    '<button id="metroStart">開始討伐</button><button id="metroCall"></button><button id="metroExit"></button>';
  modal.id='metroDialog';modal.setAttribute('aria-label','末日都市');
  document.body.append(bar,modal);
  const [setup,status,start,order,exit]=bar.children;
  const [title,line,meter]=status.children;
  setup.hidden=!demo;
  function close() {
    if(modal.open) {modal.close();stop();document.getElementById('screen').focus();}
  }
  function show(title) {
    if(blocked()) return false;
    countdown=null;updateBoard=null;
    stop();modal.replaceChildren();
    const header=document.createElement('div');
    header.className='metroTitle';
    const label=document.createElement('strong');
    label.textContent=title;
    header.append(label,button('✕',close));modal.append(header);
    modal.showModal();
    return true;
  }
  function button(name,action) {
    const el=document.createElement('button');el.textContent=name;el.onclick=action;return el;
  }
  function para(text,k='') {
    const el=document.createElement('p');el.textContent=text;el.className=k;modal.append(el);
    return el;
  }
  function choose(text,options,value) {
    const label=document.createElement('label'),select=document.createElement('select');
    for(const [id,name] of Object.entries(options)) select.add(new Option(name,id));
    select.value=value;label.append(text,select);modal.append(label);return select;
  }
  function options(suggest=mode) {
    if(!show('末日都市 · 獨立試玩')) return;
    para('試玩進度與一般遊戲分開。套用時會重開本次試玩。','metroTip');
    const pick=choose('試玩項目',metroDemos,suggest),role=choose('職業',metroJobs,job);
    const phase=choose('起始生命',{'100':'100% · 人形獵殺','79':'79% · 肢體異變','59':'59% · 感染母巢','39':'39% · 巨體崩毀','19':'19% · 病毒原點','9':'9% · 極危狂暴'},params.get('phase')||'100');
    const rate=choose('呼喊機率',{sure:'練習 · 必定回應',normal:'一般 · 依有效傷害比例'},params.get('chance')==='normal'?'normal':'sure');
    const army=choose('亡靈軍團',{full:'十王滿編 · 30,900 槽',small:'原有小隊 · 待命'},march);
    const selected=masks.find(g=>g.id===params.get('god'));
    const deity=choose('起始神格',{normal:'原有配置',...Object.fromEntries(masks.map(g=>[g.id,g.name]))},selected?.id??'normal');
    const realm=choose('起始境界',godForms,selected?String(s.hero.divine?.form??3):'3');
    const detail=para('','metroTip'),help=para('');
    function update() {
      role.disabled=['call','army'].includes(pick.value);
      if(role.disabled) role.value='reaper';
      deity.parentNode.hidden=role.value!=='medium' || pick.value!=='boss';
      realm.parentNode.hidden=deity.parentNode.hidden || deity.value==='normal';
      phase.parentNode.hidden=!['boss','army','call'].includes(pick.value);
      phase.parentNode.firstChild.data=pick.value==='army'?'亡靈生命':pick.value==='call'?'個人傷害占比':'亞當生命';
      rate.parentNode.hidden=!['last','call'].includes(pick.value) || role.value!=='reaper';
      army.parentNode.hidden=role.value!=='reaper';
      detail.hidden=role.value!=='reaper' || army.value!=='full';
      detail.textContent='0～9 階副本王全數出征。'+(pick.value==='army'?'亞當已在隊中，普通亡靈補滿剩餘槽位。':'亞當締約成功才由試玩戰豬讓位，保留十王。');
      help.textContent=({boss:'七職業自由挑戰。每次預警都能閃避。討伐中有三位人機參戰，注意誰拿到尾刀。',last:'亞當只剩 1 HP。開戰後按 J 或讓軍團完成尾刀。',call:'從親手擊殺後開始，按 1 呼喊、2 出征、H 查看亡靈。',army:'帶著已收服的亞當挑戰本體。可指定亡靈起始生命，試看每次異變與狂暴。',city:'從倖存者營地出發，走到右端按 E 往深處探索。',gate:'四樓外界之門已記錄座標。按 E 開啟地圖。'})[pick.value];
      if(!realm.parentNode.hidden) {
        const t=godTraits[deity.value];
        help.textContent=realm.value==='0'?'凡人可借神兵與前四招，按 6、7、8 切換境界。':
          (t?t.keys:'按 I 定海一棒，或按 O 大鬧天宮。')+'　可直接按招式開戰。';
      }
    }
    realm.onchange=deity.onchange=army.onchange=role.onchange=pick.onchange=update;update();
    const go=button('套用並重新試玩',()=>{
      const url=new URL(location.href);
      url.search=new URLSearchParams({training:'adam',mode:pick.value,job:role.value,
        phase:phase.value||'100',chance:rate.value,march:army.value,v:VERSION});
      if(!realm.parentNode.hidden) {
        url.searchParams.set('god',deity.value);url.searchParams.set('form',realm.value);
      }
      location.assign(url);
    });
    go.className='metroGo';modal.append(go);
  }
  function gate() {
    if(!atPort(visit?.hero()??s.hero) || !show('外界之門 · 末日都市')) return;
    const b=s.elevator.metropolis;
    if(!b) {
      para('尚未記錄座標','metroTip');
      para('先搭電梯抵達「殭屍都市」，開門後親自踏出艙門。解鎖後新角色也能從營地開始。');
      return;
    }
    metroClock(b,Date.now());
    para('座標已記錄 · 角色永久死亡','metroTip');
    if(shared){
      shared.refresh();
      const banner=para('','metroTip');
      updateBoard=()=>metroPut(banner,shared.status || (b.until?'全服亞當 · 距重生 '+leftUntil(b):'全服亞當 · '+metroNum(b.hp)+' HP'));
      updateBoard();
    }else if(b.until) showCountdown(b);
    if(visit?.active())para(visit.message(),'metroTip');
    para('選擇本角色去過的街區。往右深入，往左撤離。回程信標引導 3～8 秒，受傷中斷。');
    const grid=document.createElement('div');grid.className='metroGrid';
    metroNames.forEach((name,i)=>{
      const open=i<=(s.hero.metroChart??0);
      const target=button((i===0?'安全':i===10?'核心':i+' 環')+'　'+(open?name:'未探索'),()=>{
        if(visit?.active()){if(visit.enter(i))close();return;}
        const copy=structuredClone(s);
        if(!metroRoute(copy,i)) return;
        if(!write(copy)) {para('儲存失敗，仍在公會。');return;}
        if(demo) practicePact(copy.elevator,autoPact(s.elevator),trialLoan(s.elevator));
        Object.assign(s,copy);close();note('末日都市 · '+name);
      });
      target.disabled=!open;grid.append(target);
    });
    modal.append(grid);
  }
  function showCountdown(b) {
    countdown=para('','metroTip');
    updateCountdown(b);
  }
  function updateCountdown(b) {
    const left=leftUntil(b);
    metroPut(countdown,left==='0:00'?'亞當重生時間已到 · 關閉視窗繼續':'亞當已倒下 · 距重生 '+left+'　｜　第 '+b.cycle+' 次');
  }
  function report() {
    const b=s.elevator.metropolis;
    if(!b || !show('病毒原點 · 共同討伐')) return;
    if(metroZone(s.floor)?.sector!==10) metroClock(b,Date.now());
    if(shared){
      shared.refresh();
      const head=para('','metroTip'),detail=para(''),board=para('');
      board.style.whiteSpace='pre-line';
      updateBoard=()=>{
        metroPut(head,shared.status || '全服亞當 · 第 '+b.cycle+' 輪 · '+(b.until?'距重生 '+leftUntil(b):metroNum(b.hp)+' HP'));
        metroPut(detail,(shared.me?'你是'+shared.name(shared.me)+'　':'')+(shared.tracks?'核心 '+(shared.tracks.size+1)+' 人':'')+
          (b.first?'　首殺 '+b.first:'')+(b.lastHit?'　尾刀 '+b.lastHit:'')+(s.hero.metroMvp?'　首席獵手':'')+(s.hero.godSlayer?'　弒神者':''));
        const rows=metroRanking(b).map((o,i)=>(i+1)+'　'+shared.name(o.id.slice(1))+(o.id==='p'+shared.me?'（你）':'')+'　'+metroNum(o.damage));
        metroPut(board,['傷害貢獻',...(rows.length?rows:['尚未交戰']),...b.news.slice(-3)].join('\n'));
      };
      updateBoard();
      para('病毒原點切換分頁、開啟選單或查看戰報時仍會受傷。暫離前請先用回程信標撤離。','metroTip');
      para('全服共用一隻。有效傷害可領討伐寶箱，最後一擊另有獎勵。'+adamTargetHint+adamExperienceHint+'脫戰一分鐘後每分鐘回復 0.1%，擊殺後 '+adamWaitMinutes+' 分鐘重生，離線也計時。');
      para(adamPactHint);
      return;
    }
    if(b.until) showCountdown(b);
    else para('亞當　'+metroNum(b.hp)+' / '+metroNum(adamHP)+'　｜　第 '+b.cycle+' 次','metroTip');
    para('進入核心後與三位本機人機共用血量。'+adamExperienceHint+'脫戰一分鐘後每分鐘回復 0.1%，擊殺後現實時間 '+adamWaitMinutes+' 分鐘重生，離線也計時。');
    para(adamPactHint);
    if(demo && trialLoan(s.elevator)) para('十王滿編試玩 · 成功收服亞當才由試玩戰豬讓位，十王全部保留。','metroTip');
    if(b.first) para('首次擊殺 · '+b.first+(b.lastHit?'　最後一擊 · '+b.lastHit:''));
    const p=s.hero;
    if(p.metroMvp || p.godSlayer) para('稱號　'+(p.metroMvp?'首席獵手　':'')+(p.godSlayer?'弒神者':''),'metroTip');
    para('傷害貢獻','metroTip');
    const ranking=metroRanking(b);
    if(!ranking.length) para('尚未交戰');
    ranking.forEach((o,i)=>para((i+1)+'　'+o.name+'　'+metroNum(o.damage)));
    for(const text of b.news.slice(-4)) para('◆ '+text);
  }
  window.addEventListener('keydown',e=>{
    if(modal.open || e.target.tagName==='SELECT' && bar.contains(e.target)) e.stopImmediatePropagation();
  },true);
  modal.addEventListener('cancel',stop);
  setup.onclick=()=>options();
  status.onclick=()=>atPort(s.hero)?gate():report();
  // 神格試打可直接按招式開戰。先手鍵交給原本的鍵盤或觸控處理，只解除試演等待。
  // 試打從零箭意與零留矢起跑，開戰前按缺資源的招式不讓首領先動。
  const opener=slot=>slot>=0 && !prayerSlot(s.hero,slot) && (!s.hero.bow || !['recallArrows','sunShot','heartVolley','bowLimit'].includes(equippedArt(s.hero,slot)));
  const quickStart=()=>waiting && mode==='boss' && (s.hero.swordplay || s.hero.bow || s.hero.divine && (s.hero.divine.form>0 || params.get('god')===s.hero.divine.god)) && !modal.open && !blocked();
  if(demo && (job==='medium' || job==='blade' || job==='archer')) {
    window.addEventListener('keydown',e=>{
      if(quickStart() && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && gameKey(e).startsWith('Key') &&
        opener(bindingKeys.indexOf(gameKey(e).slice(3)))) start.onclick();
    },true);
    window.addEventListener('pointerdown',e=>{
      const key=e.target.closest?.('[data-key]:enabled')?.dataset.key;
      if(quickStart() && opener(bindingInputs.indexOf(key))) start.onclick();
    },true);
  }
  start.onclick=()=>{
    stop();waiting=false;
    const z=metroZone(s.floor);
    if(z) {z.active=true;s.elevator.metropolis.last=Date.now();}
    document.getElementById('screen').focus();
  };
  exit.onclick=()=>{if(atPort(visit?.hero()??s.hero)) gate();else if(!blocked()) metroRecall(s);};
  const sync=()=>{
    const z=metroZone(s.floor),port=atPort(visit?.hero()??s.hero),p=s.hero,b=s.elevator.metropolis;
    const hidden=blocked() || s.dead || (!z && !port && !demo);
    if(bar.hidden!==!!hidden) {bar.hidden=!!hidden;document.body.classList.toggle('metroActive',!hidden);}
    if(hidden) {if(modal.open) close();return;}
    const core=z?.sector===10,m=metroBoss(z);
    const soul=p.legion?.souls.find(v=>v.d.id===adamId),row=p.legion?.rows.find(r=>!r.bound && r.d.id===adamId)??p.legion?.rows.find(r=>r.bound==='core' && r.d.id===adamId);
    const action=soul?'call:'+soul.id:row && !row.out && row.hp?'send:'+row.id:null;
    start.hidden=!waiting;
    const duel=demo && core && !m && row?.out && ['call','last','boss'].includes(mode);
    order.hidden=!(action || duel) || waiting;
    if(duel) {
      delete order.dataset.necro;
      metroPut(order,'亡靈試戰');
      order.onclick=()=>options('army');
    } else order.onclick=null;
    if(action) {
      order.dataset.necro=action;
      metroPut(order,soul?'呼喊 ×'+(3-soul.tries):'亞當出征');
    }
    exit.hidden=!port && !z || waiting;
    metroPut(exit,port?'外界之門':z?.signal?'中斷 '+z.signal.toFixed(1):'回程信標');
    if(performance.now()<refreshAt && nextNews===b?.news.at(-1)) return;
    nextNews=b?.news.at(-1);refreshAt=performance.now()+90;
    if(modal.open && countdown) updateCountdown(b);
    if(modal.open && updateBoard)updateBoard();
    if(shared && core && (!shared.ready(z) || shared.status)){
      meter.hidden=true;order.hidden=true;status.classList.remove('warning');
      metroPut(title,shared.status || '同步全服戰況中');metroPut(line,'可用信標撤回');return;
    }
    meter.hidden=!core || !m;
    if(core && m) {
      meter.style.width=100*b.hp/adamHP+'%';
      const stage=adamForms[adamPhase(b.hp)];
      metroPut(title,(shared?'全服亞當 · ':'亞當 · ')+ (adamFury(b.hp)?'狂暴':stage)+'　'+metroNum(b.hp));
      const move=m.cast && adamMoves[m.cast.index];
      metroPut(line,waiting?(quickStart()?(s.hero.bow?'K 全場掛箭 · O 射日':s.hero.swordplay?'按 K 召影或 O 終焉開戰':s.hero.divine.god==='wukong' && s.hero.divine.form?'可直接按 I 或 O 開戰':'按 J 或招式開戰'):mode==='last'?'尾刀 · 開戰後按 J':mode==='army'?'我方亞當 · '+(adamFury(row?.hp)?'狂暴':adamForms[adamPhase(row?.hp)]):p.legion && march==='full'?'十王滿編 · 30,900 槽':'HP 3 億 · 原初感染者'):
        move?move.name+' · '+move.hint+' '+Math.max(0,m.cast.left).toFixed(1)+'s':shared?'共鬥 '+(shared.tracks.size+1)+' 人 · 查看貢獻':z.active?'人機 '+b.bots.filter(Boolean).length+'/3 · 點此查看貢獻':'往右靠近或攻擊');
      status.classList.toggle('warning',!!move);return;
    }
    status.classList.remove('warning');
    metroPut(title,b?.until && (core || port)?'亞當重生 '+leftUntil(b):port?'星港 · 末日都市':core?'討伐結束':z?z.name:'外界通訊');
    metroPut(line,port?b?'座標已記錄':'未解鎖 · 查看條件':soul?(autoPact(s.elevator)?'練習 · 必定回應':'每次 '+adamRateText(adamRate(soul))+' · 原地呼喊'):core?row?row.out?'契約成功 · 已出征':'契約成功 · 待命':b.lastHit?'尾刀 · '+b.lastHit+'　查看戰報':'查看戰報':z?'街道兩端按 E · 點此查看討伐':'已回到電梯 · 查看討伐');
  };
  return {sync,gate,busy:()=>modal.open||waiting,modal:()=>modal.open};
}
