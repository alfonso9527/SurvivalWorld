import { gameSaveKey } from './save.js';
import { mailCandidate } from './mail-delivery.js';
import { horizonBase } from './horizon.js';

// 商會帳本不由客戶端存檔發行。只有拆箱會改動遊戲庫存，與領信共用序號及衝突保護。
export const exchangeCall=async(api,queue,state,snapshot,op,args)=>{
  const needsSave=['open','publish','produce','board'].includes(op);
  if(needsSave){
    if(op==='open' && !state.home.frontier)state.home.frontier=horizonBase();
    if(!snapshot() || !await queue.flush(true))return {result:'offline'};
  }
  const request={...args,revision:queue.revision};
  if(op!=='open')return api.rpc('exchange_'+op,request);
  const frontier=structuredClone(state.home.frontier);
  frontier.goods[args.kind]+=3;
  request.operation=crypto.randomUUID();
  request.data=mailCandidate(queue.store.getItem(gameSaveKey),{home:{frontier}});
  try{
    const r=await api.rpc('exchange_open',request);
    if(r.result==='ok'){
      state.home.frontier=frontier;
      if(!snapshot())throw Error('storage');
      queue.acceptMail(r,request.data);
    }else if(r.result==='conflict')queue.mailConflict();
    return r;
  }catch{
    queue.mailConflict();
    return {result:'uncertain'};
  }
};
