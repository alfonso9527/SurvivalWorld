import { betaAccountAllowed, betaNewPasswordAllowed, betaExistingPasswordAllowed } from '../shared/credentials.js';

const site='https://alfonso9527.github.io';
const cors={'Access-Control-Allow-Origin':site,'Access-Control-Allow-Headers':'apikey,content-type,authorization',
  'Access-Control-Allow-Methods':'POST,OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
const reply=(result,status=200)=>Response.json({result},{headers:cors,status});
const invalid=()=>reply('invalid',400);
const offline=()=>reply('offline',503);

// 變更以本人有效的遊戲工作階段及原密碼驗證。忘記密碼以獨立的一次性重設碼驗證。
export async function passwordRequest(req,env,send){
  if(req.headers.has('origin') && req.headers.get('origin')!==site) return reply('denied',403);
  if(req.method==='OPTIONS') return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST') return reply('invalid',405);
  if(!req.headers.get('content-type')?.startsWith('application/json') ||
     Number(req.headers.get('content-length'))>2048) return invalid();
  const b=await req.json().catch(()=>null);
  if(!b || typeof b.account!=='string' || !betaNewPasswordAllowed(b.password)) return invalid();
  const account=b.account.trim().toLowerCase(),mode=b.mode;
  if(!betaAccountAllowed(account) || !['change','reset'].includes(mode)) return invalid();
  const bearer=req.headers.get('authorization');
  const code=typeof b.code==='string'?b.code.toUpperCase().replace(/[- ]/g,''):'';
  if(mode==='reset' && !/^RP[0-9A-F]{32}$/.test(code)) return invalid();
  if(mode==='change' && (!bearer?.startsWith('Bearer ') || !betaExistingPasswordAllowed(b.current) || b.current===b.password)) return invalid();
  try{
    const url=env('SUPABASE_URL');
    const secret=JSON.parse(env('SUPABASE_SECRET_KEYS')||'{}').default || env('SUPABASE_SERVICE_ROLE_KEY');
    const pub=JSON.parse(env('SUPABASE_PUBLISHABLE_KEYS')||'{}').default || env('SUPABASE_ANON_KEY');
    if(!url || !secret || !pub) return offline();
    const request=(path,body,key=secret,auth=null,method='POST')=>{
      const headers={'Content-Type':'application/json',apikey:key};
      if(auth) headers.Authorization=auth;
      else if(!key.startsWith('sb_')) headers.Authorization='Bearer '+key;
      return send(url+path,{method,redirect:'error',signal:AbortSignal.timeout(8500),headers,body:JSON.stringify(body)});
    };
    const permit=async(action,params)=>{
      const r=await request('/rest/v1/rpc/sw_password_authorize',{mode:action,params});
      if(!r.ok) throw Error('許可檢查失敗');
      return r.json();
    };
    let job;
    if(mode==='change'){
      const profile=await request('/rest/v1/rpc/sw_beta',{action:'password_context',args:{}},pub,bearer);
      if(!profile.ok) return reply('session',403);
      const p=await profile.json();
      if(p.result==='limited') return reply('limited',429);
      if(p.result!=='ok' || p.account!==account || !p.uid || !p.sid || !p.generation) return reply('session',403);
      // 由 Auth 驗證原密碼，不依賴專案是否強制檢查 current_password。驗證用的短暫登入不接管遊戲。
      const check=await request('/auth/v1/token?grant_type=password',
        {email:p.account+'@sw-beta.invalid',password:b.current},pub);
      if(check.status===429) return reply('limited',429);
      if(!check.ok) return check.status>=500?offline():reply('current',400);
      const proof=await check.json();
      if(!proof.access_token) return offline();
      const out=await request('/auth/v1/logout?scope=local',{},pub,'Bearer '+proof.access_token);
      if(!out.ok || proof.user?.id!==p.uid) return offline();
      job=await permit('change',{account,uid:p.uid,sid:p.sid,generation:p.generation,revision:p.revision});
    }else{
      const source=(req.headers.get('x-forwarded-for')||'').split(',')[0].trim().slice(0,64);
      job=await permit('reset',{account,code,source});
    }
    if(job?.result!=='ok' || !job.uid || !job.job) return mode==='reset'?invalid():reply('session',409);
    // 僅使用資料庫核准的 UID，不能由請求指定操作帳號。Auth 負責密碼儲存及登出所有工作階段。
    const updated=await request('/auth/v1/admin/users/'+encodeURIComponent(job.uid),
      {password:b.password,app_metadata:{sw_password_event:job.job}},secret,null,'PUT');
    if(!updated.ok){
      await permit('cancel',{uid:job.uid,job:job.job});
      const error=await updated.json().catch(()=>({}));
      if(error.error_code==='weak_password' || error.error_code==='same_password') return reply('weak',400);
      return offline();
    }
    return reply('ok');
  }catch{return offline();}
}
