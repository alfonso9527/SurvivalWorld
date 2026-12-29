// 網頁只持有公開金鑰。管理權限、邀請碼驗證與帳號建立都在伺服器。
const betaUrl='https://vhydrzmocwljtzqhxkwe.supabase.co';
const betaKey='sb_publishable_5F7_n9drgfUcSQBYkm3ZDA_6QTg4dpa';
export const cleanAccount=name=>name.trim().toLowerCase();
export const cleanInvitation=value=>value.trim().toUpperCase().replace(/[- ]/g,'');
export function betaCredentials(name,password,invite=null) {
  if(!/^[a-z][a-z0-9_]{3,19}$/.test(cleanAccount(name))) return '帳號限 4～20 位，以英文字母開頭，可加數字與底線。';
  if(!password.trim() || password.length<10 || new TextEncoder().encode(password).length>72) return '密碼至少 10 個字元，最多 72 位元組。';
  if(invite!==null && !/^SW[0-9A-F]{20}$/.test(cleanInvitation(invite))) return '請輸入完整的 SW 邀請碼。';
  return '';
}
function betaSdk() {
  return new Promise((resolve,reject)=>{
    const tag=document.createElement('script');
    tag.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js';
    tag.crossOrigin='anonymous';
    tag.integrity='sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p';
    tag.onload=()=>resolve(window.supabase);
    tag.onerror=()=>reject(new Error('無法載入登入元件'));
    document.head.append(tag);
  });
}
export const connectBeta=async()=>{
  const sdk=await betaSdk();
  const client=sdk.createClient(betaUrl,betaKey,{auth:{
    storage:window.sessionStorage,storageKey:'sw-beta-auth-v1',detectSessionInUrl:false,
    autoRefreshToken:true,persistSession:true
  }});
  let replaced=()=>{};
  const rpc=async(action,args={})=>{
    const {data,error}=await client.rpc('sw_beta',{action,args}).abortSignal(AbortSignal.timeout(16000));
    if(error || !data) throw Error('連線中斷，請重試。');
    if(data.result==='replaced') replaced();
    return data;
  };
  return {
    rpc,
    onReplaced(fn){replaced=fn;},
    listen(uid,check,ready){
      const channel=client.channel('sw-login:'+uid,{config:{private:true}});
      channel.on('broadcast',{event:'check'},check);
      client.realtime.setAuth().then(()=>channel.subscribe(status=>ready(status==='SUBSCRIBED')))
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
    async register(account,password,code){
      const response=await fetch(betaUrl+'/functions/v1/sw-register',{method:'POST',redirect:'error',
        headers:{'Content-Type':'application/json',apikey:betaKey},signal:AbortSignal.timeout(25000),
        body:JSON.stringify({account:cleanAccount(account),password,code:cleanInvitation(code)})});
      const {result}=await response.json();
      if(response.ok && result==='ok') return '';
      if(result==='taken') return '這個帳號已被使用。請另取帳號，邀請碼仍然有效。';
      if(result==='weak') return '密碼強度不足，請更換密碼。';
      if(response.status===409) return '帳號可能已被使用，請換個帳號或重新確認邀請碼。';
      if(result==='unavailable') return '邀請碼無效、已用過或已撤銷。若多次輸入錯誤，請稍後再試。';
      return '註冊未完成，請檢查輸入並稍後重試。';
    },
    forget(){sessionStorage.removeItem('sw-beta-auth-v1');},
    async logout(){
      const {error}=await client.auth.signOut({scope:'local'});
      if(error) throw Error('無法登出');
    }
  };
};
