import { validNickname } from '../shared/nickname.js';
import { betaAccountAllowed, betaNewPasswordAllowed } from '../shared/credentials.js';

// 只有持有效邀請碼者才能申請帳號。瀏覽器不接觸管理金鑰或預留的 UID。
const site='https://alfonso9527.github.io';
const headers={'Access-Control-Allow-Origin':site,'Access-Control-Allow-Headers':'apikey,content-type',
  'Access-Control-Allow-Methods':'POST,OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
const reply=(result,status=200)=>Response.json({result},{headers,status});
export async function registerRequest(req,env,send){
  if(req.headers.has('origin') && req.headers.get('origin')!==site) return reply('denied',403);
  if(req.method==='OPTIONS') return new Response(null,{status:204,headers});
  if(req.method!=='POST') return reply('invalid',405);
  if(!req.headers.get('content-type')?.startsWith('application/json') ||
     Number(req.headers.get('content-length'))>2048) return reply('invalid',400);
  const body=await req.json().catch(()=>null);
  if(!body || typeof body.account!=='string' || typeof body.password!=='string' ||
    typeof body.code!=='string' || body.code.length>48) return reply('invalid',400);
  const nickname=body.nickname??'';
  if(nickname!=='' && !validNickname(nickname)) return reply('nickname',400);
  const account=body.account.trim().toLowerCase(),password=body.password,code=body.code.toUpperCase().replace(/[- ]/g,'');
  if(!betaAccountAllowed(account) || !betaNewPasswordAllowed(password) || !/^SW[0-9A-F]{20}$/.test(code))
    return reply('invalid',400);
  try {
    const url=env('SUPABASE_URL');
    const key=JSON.parse(env('SUPABASE_SECRET_KEYS')||'{}').default || env('SUPABASE_SERVICE_ROLE_KEY');
    if(!url || !key) return reply('offline',503);
    const post=(path,value)=>send(url+path,{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(9000),
      headers:{'Content-Type':'application/json',apikey:key,...(key.startsWith('sb_secret_')?{}:{Authorization:'Bearer '+key})},
      body:JSON.stringify(value)
    });
    const source=(req.headers.get('x-forwarded-for')||'').split(',')[0].trim().slice(0,64);
    const reservation=await post('/rest/v1/rpc/sw_reserve',{code,source});
    if(!reservation.ok) return reply('offline',503);
    const id=await reservation.json();
    if(!id) return reply('unavailable',403);
    // .invalid 是保留網域，僅作 Auth 內部識別，不收集玩家信箱或寄信。
    const user={id,email:account+'@sw-beta.invalid',password,email_confirm:true};
    if(nickname) user.user_metadata={sw_nickname:nickname};
    const created=await post('/auth/v1/admin/users',user);
    if(!created.ok) {
      const problem=await created.json().catch(()=>({}));
      const reason=problem.error_code??problem.code;
      if(['email_exists','user_already_exists'].includes(reason) || /already (registered|been registered|exists)/i.test(problem.msg??problem.message??'')) return reply('taken',409);
      if(reason==='weak_password') return reply('weak',400);
      return reply('unavailable',409);
    }
    return reply('ok',201);
  } catch {return reply('offline',503);}
}
