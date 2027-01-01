import { coopWire } from './coop-wire.js';
import { betaAccountAllowed, betaNewPasswordAllowed, betaExistingPasswordAllowed } from '../supabase/functions/shared/credentials.js';

// 網頁只持有公開金鑰。管理權限、邀請碼驗證與帳號建立都在伺服器。
const betaUrl='https://vhydrzmocwljtzqhxkwe.supabase.co';
const betaKey='sb_publishable_5F7_n9drgfUcSQBYkm3ZDA_6QTg4dpa';
export const cleanAccount=name=>name.trim().toLowerCase();
export const cleanInvitation=value=>value.trim().toUpperCase().replace(/[- ]/g,'');
const betaAccountProblem='帳號限 3～20 字，以英文字母開頭，可加數字與底線。';
export const betaPasswordHint='密碼限 6～72 字，可用半形英文字母、數字和符號，不含空格。';
export function betaLoginProblem(name,password){
  if(!betaAccountAllowed(cleanAccount(name))) return betaAccountProblem;
  return betaExistingPasswordAllowed(password)?'':'請輸入原密碼，至少 6 個字元。';
}
export function betaCredentials(name,password,invite=null) {
  if(!betaAccountAllowed(cleanAccount(name))) return betaAccountProblem;
  if(!betaNewPasswordAllowed(password)) return betaPasswordHint;
  if(invite!==null && !/^SW[0-9A-F]{20}$/.test(cleanInvitation(invite))) return '請輸入完整的 SW 邀請碼。';
  return '';
}
export const betaSessionKey='sw-beta-auth-v1';
export const betaLibrary='assets/vendor/supabase-2.121.0.js';
export const betaIntegrity='sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p';
function betaSdk(url) {
  return new Promise((resolve,reject)=>{
    const tag=document.createElement('script');
    const fail=()=>{
      clearTimeout(timer);tag.onload=tag.onerror=null;tag.remove?.();
      reject(new Error('無法載入登入元件'));
    };
    const timer=setTimeout(fail,14000);
    tag.src=url;tag.crossOrigin='anonymous';tag.integrity=betaIntegrity;
    tag.onload=()=>{
      if(!window.supabase?.createClient)return fail();
      clearTimeout(timer);resolve(window.supabase);
    };
    tag.onerror=fail;
    document.head.append(tag);
  });
}
export const connectBeta=async(onFallback)=>{
  // 僅重試靜態檔。登入、註冊、接管與遊戲寫入都不在重試範圍。
  const sdk=await betaSdk(betaLibrary).catch(()=>{
    onFallback?.();
    return betaSdk('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js');
  });
  const client=sdk.createClient(betaUrl,betaKey,{auth:{
    storage:window.sessionStorage,storageKey:betaSessionKey,detectSessionInUrl:false,
    autoRefreshToken:true,persistSession:true
  }});
  const pageId=crypto.randomUUID();
  let replaced=()=>{},access='',changing=false,portWake=()=>{},linked=false,mailWake=()=>{};
  // 分頁卸載時不能再等非同步讀取。沿用登入元件目前的權杖，不另存到瀏覽器。
  client.auth.onAuthStateChange((_event,session)=>{access=session?.access_token??'';});
  const rpc=async(action,args={})=>{
    if(action==='claim' || action==='takeover' || action==='rename' || /^(port|adam|mail|exchange|friends|coop)_/.test(action)) args={...args,pageId};
    const exchange=action.startsWith('exchange_'),friends=action.startsWith('friends_'),coop=action.startsWith('coop_');
    const {data,error}=await client.rpc(coop?'sw_coop':friends?'sw_friends':exchange?'sw_exchange':'sw_beta',{action:coop?action.slice(5):friends?action.slice(8):exchange?action.slice(9):action,args}).abortSignal(AbortSignal.timeout(/^(port|adam)_/.test(action)?5500:16000));
    if(error || !data) throw Error('連線中斷，請重試。');
    if(data.result==='replaced' && !changing) replaced(data.reason);
    return data;
  };
  return {
    rpc,
    onMail(fn){mailWake=fn;},
    refreshRoster(){portWake();},
    starport:{request:rpc,wire:(...args)=>coopWire(client,...args),signal(fn){portWake=fn;},connected:()=>linked},
    onReplaced(fn){replaced=fn;},
    leavePage(){
      if(!access) return;
      // 只送出離開訊號。即使瀏覽器來不及送出，也不會登出或清除任何草稿。
      void fetch(betaUrl+'/rest/v1/rpc/sw_beta',{
        method:'POST',keepalive:true,redirect:'error',
        headers:{apikey:betaKey,Authorization:'Bearer '+access,'Content-Type':'application/json'},
        body:JSON.stringify({action:'leave_page',args:{pageId}})
      }).catch(()=>{});
    },
    listen(uid,check,ready){
      const channel=client.channel('sw-login:'+uid,{config:{private:true}});
      channel.on('broadcast',{event:'check'},check);
      channel.on('broadcast',{event:'mail'},()=>mailWake());
      channel.on('broadcast',{event:'port'},()=>portWake());
      client.realtime.setAuth().then(()=>channel.subscribe(status=>{
        linked=status==='SUBSCRIBED';ready(linked);if(linked)portWake();
      }))
        .catch(()=>ready(false));
      return ()=>{void client.removeChannel(channel);};
    },
    async current(){
      const {data,error}=await client.auth.getSession();
      if(error) throw Error('登入逾時');
      return data.session?rpc('claim'):null;
    },
    async login(account,password){
      const {error}=await client.auth.signInWithPassword({email:cleanAccount(account)+'@sw-beta.invalid',password});
      if(error) return error.status===429?'登入次數過多，請稍後再試。':'登入失敗，請確認帳號及密碼。';
      return '';
    },
    async password(body){
      const headers={apikey:betaKey,'Content-Type':'application/json'};
      changing=body.mode==='change';
      try{
        if(changing){
          const {data,error}=await client.auth.getSession();
          if(error || !data.session)return 'session';
          headers.Authorization='Bearer '+data.session.access_token;
        }
        const response=await fetch(betaUrl+'/functions/v1/sw-password',{method:'POST',redirect:'error',
          signal:AbortSignal.timeout(35000),headers,body:JSON.stringify(body)});
        const r=await response.json();
        return response.ok && r.result==='ok'?'ok':r.result==='ok'?'offline':r.result;
      }finally{changing=false;}
    },
    async register(account,password,code,nickname=''){
      const response=await fetch(betaUrl+'/functions/v1/sw-register',{method:'POST',redirect:'error',
        headers:{'Content-Type':'application/json',apikey:betaKey},signal:AbortSignal.timeout(25000),
        body:JSON.stringify({account:cleanAccount(account),password,code:cleanInvitation(code),nickname})});
      const {result}=await response.json();
      if(response.ok && result==='ok') return '';
      if(result==='nickname') return '請檢查公開暱稱的格式。';
      if(result==='taken') return '這個帳號已被使用。請另取帳號，邀請碼仍然有效。';
      if(result==='weak') return '密碼強度不足，請更換密碼。';
      if(response.status===409) return '帳號可能已被使用，請換個帳號或重新確認邀請碼。';
      if(result==='unavailable') return '邀請碼無效、已用過或已撤銷。若多次輸入錯誤，請稍後再試。';
      return '註冊未完成，請檢查輸入並稍後重試。';
    },
    forget(){access='';sessionStorage.removeItem(betaSessionKey);},
    async logout(){
      const {error}=await client.auth.signOut({scope:'local'});
      if(error) throw Error('無法登出');
    }
  };
};
