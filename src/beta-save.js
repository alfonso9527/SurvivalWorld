import { gameSaveKey, storage } from './save.js';

// 本分頁只緩存尚未確認的進度。帳號、單機版、教學試演的儲存空間互不共用。
export const betaDraftKey=uid=>'sw-beta:pending:'+uid;
export function betaStore(uid,remote,cache,send,notice) {
  const key=betaDraftKey(uid);
  if(remote.result!=='ok' || !Number.isSafeInteger(remote.revision) || remote.revision<0 ||
     !(remote.revision===0?remote.data===null:typeof remote.data==='string' && remote.data.length>0))
    throw Error('invalid');
  let current=remote.data,rev=remote.revision,last=remote.savedAt;
  let unsent=null,busy=null,halt='',dirty=false;
  const draft=JSON.parse(cache.getItem(key)||'null');
  if(draft) {
    // 上次關閉前最後一筆可能已寫入，但來不及收到回覆。
    const accepted=draft.operation && draft.operation===remote.operation && draft.revision+1===rev;
    if(!accepted && (draft.revision!==rev || draft.generation!==remote.generation)) throw Error('conflict');
    if(typeof draft.data!=='string' || !draft.data) throw Error('invalid');
    current=draft.data;
    dirty=current!==remote.data;
    if(!dirty) cache.removeItem(key);
  }
  // 無法驗證的遠端快照絕不當成新帳號，也不以新角色覆蓋它。
  const valid=value=>value===null || storage(()=>({getItem:()=>value}),()=>{}).read();
  if(!valid(current) || (current!==remote.data && !valid(remote.data))) throw Error('invalid');
  const report=msg=>notice(msg,last);
  const journal=()=>{
    if(dirty) cache.setItem(key,JSON.stringify({data:current,revision:rev,generation:remote.generation,operation:unsent?.operation??null}));
    else cache.removeItem(key);
  };
  const store={
    getItem:k=>k===gameSaveKey?current:null,
    setItem(k,value){
      if(k!==gameSaveKey || current===value) return;
      if(halt) throw Error(halt);
      const old=current;
      current=value;dirty=true;
      try {journal();} catch(e){current=old;halt='storage';report(halt);throw e;}
      if(!busy) report('pending');
    }
  };
  async function saveOne(){
    unsent??={uid,revision:rev,operation:crypto.randomUUID(),data:current};
    journal();
    report('saving');
    const r=await send('save',unsent);
    if(r.result!=='ok' || r.revision!==rev+1){
      halt=['denied','conflict','replaced'].includes(r.result)?r.result:'invalid';
      report(halt);return false;
    }
    dirty=current!==unsent.data;
    unsent=null;rev=r.revision;last=r.savedAt;
    journal();report('saved');
    if(dirty) report('pending');
    return true;
  }
  async function flush(drain=false){
    if(halt) return false;
    // 若換樓時前一批仍在路上，至少等到涵蓋此次換樓的下一批，避免漏存。
    const through=rev+(unsent && unsent.data!==current?2:1);
    while(dirty){
      // 超時不換批次編號，重試同一請求也只會升一次版。
      busy??=saveOne().catch(()=>{report('offline');return false;}).finally(()=>{busy=null;});
      if(!await busy) return false;
      if(!drain && rev>=through) break;
    }
    return !dirty;
  }
  // 領信已由伺服器原子寫入。同步本機序號，期間若有其他變化則留在下一次存檔。
  function acceptMail(receipt,expected){
    if(halt || busy || unsent || receipt.revision!==rev+1)throw Error('conflict');
    rev=receipt.revision;last=receipt.savedAt;dirty=current!==expected;
    journal();report(dirty?'pending':'saved');
  }
  function mailConflict(){halt='conflict';report(halt);}
  return {store,flush,acceptMail,mailConflict,get halted(){return halt;},get pending(){return dirty;},get revision(){return rev;}};
}

// 完成抵達後才擷取進度。普通移動、同樓戰鬥和畫面重繪只更新分頁草稿。
export function betaCheckpoints(state,save){
  let stamp=state.home.marketStamp??0,cards=state.hero.reviveCards??0,floor=state.floor.n,hero=state.hero.id,dead=!!state.dead,talent=state.hero.career.stage==='talent';
  return s=>{
    const choosing=s.hero.career.stage==='talent';
    if(stamp===(s.home.marketStamp??0) && cards===(s.hero.reviveCards??0) && s.floor.n===floor && s.hero.id===hero && !!s.dead===dead && choosing===talent) return;
    stamp=s.home.marketStamp??0;cards=s.hero.reviveCards??0;floor=s.floor.n;hero=s.hero.id;dead=!!s.dead;talent=choosing;
    save();
  };
}
