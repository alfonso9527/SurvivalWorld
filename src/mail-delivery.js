import { gameSaveKey, validMailSave } from './save.js';
import { betaDraftKey } from './beta-save.js';

// 只合併伺服器核定的物品欄位，保留遊戲正在追蹤的角色、家園與場景物件。
export function applyMailPatch(state,patch){
  for(const [key,changes] of Object.entries(patch)){
    if(!['hero','home','elevator'].includes(key))throw Error('invalid');
    for(const [field,value] of Object.entries(changes)){
      if(['__proto__','constructor','prototype'].includes(field))throw Error('invalid');
      state[key][field]=value;
    }
  }
}
export function mailCandidate(raw,patch){
  const doc=JSON.parse(raw);
  applyMailPatch(doc.state,patch);
  if(!validMailSave(doc))throw Error('invalid');
  return JSON.stringify(doc);
}
export const receiveLetter=async(api,profile,id,game)=>{
  const {uid}=profile;
  let revision,raw;
  if(game){
    if(!game.snapshot() || !await game.queue.flush(true))return {result:'offline'};
    revision=game.queue.revision;raw=game.queue.store.getItem(gameSaveKey);
  }else{
    if(sessionStorage.getItem(betaDraftKey(uid)))return {result:'draft'};
    const remote=await api.rpc('load',{uid});
    if(remote.result!=='ok')return remote;
    revision=remote.revision;raw=remote.data;
  }
  if(!raw)return {result:'new'};
  const preview=await api.rpc('mail_preview',{id,revision});
  if(preview.result!=='ok')return preview;
  let data;
  try{data=mailCandidate(raw,preview.patch);}catch{return {result:'invalid'};}
  const args={id,revision,data,operation:crypto.randomUUID()};
  let receipt;
  // 斷線時使用原操作識別重試。仍無法確認就保留伺服器版本，不讓舊畫面覆蓋。
  try{
    try{receipt=await api.rpc('mail_take',args);}catch{receipt=await api.rpc('mail_take',args);}
    if(receipt.result!=='ok'){
      if(game && ['conflict','taken'].includes(receipt.result))game.queue.mailConflict();
      return receipt;
    }
    if(game){
      applyMailPatch(game.state,preview.patch);
      if(!game.snapshot())throw Error('conflict');
      game.queue.acceptMail(receipt,data);
    }
    profile.revision=receipt.revision;profile.savedAt=receipt.savedAt;
    return receipt;
  }catch{
    game?.queue.mailConflict();
    return {result:'uncertain'};
  }
};
