import test from 'node:test';
import assert from 'node:assert/strict';
import { betaContactArgs, betaResetText } from '../src/beta-rescue.js';
import { betaPasswordProblem, syncBeforePassword } from '../src/beta-password.js';
import { betaDraftKey } from '../src/beta-save.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { courseTrial } from '../src/course-trial.js';
import { noteAction } from '../src/quest-notes.js';
import { passwordRequest } from '../supabase/functions/sw-password/password.js';

const b={mode:'change',account:'tester',current:'模擬舊密碼abcdefgh',password:'模擬新密碼abcdefgh'};
const sample='RP'+'A1B2'.repeat(8);
test('變更密碼檢查原密碼、確認、新舊差異及長度',()=>{
  assert.equal(betaPasswordProblem(b,b.password),'');
  assert.ok(betaPasswordProblem(b,b.current));
  assert.ok(betaPasswordProblem({...b,current:''},b.password));
  assert.ok(betaPasswordProblem({...b,current:b.password},b.password));
  for(const password of ['a','字'.repeat(25)])assert.ok(betaPasswordProblem({...b,password},password));
});
test('重設碼與邀請碼不能互換，允許複製的分組格式',()=>{
  const reset={...b,mode:'reset',code:betaResetText(sample).toLowerCase()};
  assert.equal(betaPasswordProblem(reset,b.password),'');
  assert.throws(()=>betaResetText('SW'+'A'.repeat(20)));
  assert.ok(betaPasswordProblem({...reset,code:'SW-1234'},b.password));
});
test('Discord ID 按字串完整保留，兌換、撤銷、管理員票均不可修改',()=>{
  const id='1234567890123456789',ticket={id:'z'};
  assert.equal(betaContactArgs(ticket,id,' 朋友 ').discord,id);
  assert.equal(betaContactArgs(ticket,id,' 朋友 ').note,'朋友');
  for(const t of [{revoked:true},{manager:true},{used:true}])assert.equal(betaContactArgs({...ticket,...t},id,''),null);
  for(const bad of ['123','名稱',id+'1a'])assert.equal(betaContactArgs(ticket,bad,''),null);
  assert.equal(betaContactArgs(ticket,id,'甲'.repeat(61)),null);
});
test('改密前同步失敗時保留草稿，沒有進度時不建立新存檔',async()=>{
  const p={uid:'test'},cache=new Map(),box={getItem:k=>cache.get(k)};
  assert.equal(await syncBeforePassword({},p,null,box),true);
  assert.equal(await syncBeforePassword({},p,{drain:async()=>false},box),false);
  assert.equal(await syncBeforePassword({},p,{drain:async()=>0},box),true);
  cache.set(betaDraftKey(p.uid),'保留本機');
  await assert.rejects(syncBeforePassword({rpc:async()=>{throw Error('斷線');}},p,null,box));
  assert.equal(cache.get(betaDraftKey(p.uid)),'保留本機');
});
test('首層引導與回顧能找到變更密碼和救援方式',()=>{
  assert.match(floorCourses[0].steps[0].text,/變更密碼.*Discord.*重設碼/);
  assert.match(errandStories[1].ask,/變更密碼/);
  assert.match(noteAction(courseTrial(1),floorCourses[0].steps[0]).line,/變更密碼.*Discord/);
});

const env=k=>({SUPABASE_URL:'https://mock.invalid',SUPABASE_SERVICE_ROLE_KEY:'private',SUPABASE_ANON_KEY:'public'})[k];
function run(body,send,token='Bearer test',origin='https://alfonso9527.github.io'){
  return passwordRequest(new Request('https://mock.invalid/',{method:'POST',headers:{
    authorization:token,origin,'content-type':'application/json'},body:JSON.stringify(body)}),env,send).then(r=>r.json());
}
test('拒絕來源不符、缺少工作階段及密碼驗證失敗，不呼叫改密介面',async()=>{
  const calls=[];
  const send=async url=>{
    calls.push(url);
    return url.includes('sw_beta')?Response.json({account:b.account,result:'ok',uid:'u',sid:'s',generation:'g'}):Response.json({},{status:400});
  };
  assert.equal((await run(b,send,'','https://unknown.invalid')).result,'denied');
  assert.equal((await run(b,send,'')).result,'invalid');
  assert.equal(calls.length,0);
  assert.equal((await run(b,send)).result,'current');
  assert.equal(calls.length,2);
});
test('通過驗證後只依伺服器授權的 UID 更新，不回傳敏感資料',async()=>{
  const requests=[];
  const send=async(url,opts)=>{
    const path=new URL(url).pathname,body=JSON.parse(opts.body);
    requests.push({path,body,opts});
    if(path.endsWith('/sw_beta'))return Response.json({account:b.account,result:'ok',uid:'u',sid:'s',generation:'g',revision:2});
    if(path.endsWith('/token'))return Response.json({user:{id:'u'},access_token:'temp'});
    if(path.endsWith('/sw_password_authorize'))return Response.json({result:'ok',uid:'u',job:'event'});
    return Response.json({});
  };
  assert.deepEqual(await run({...b,uid:'other'},send),{result:'ok'});
  assert.ok(requests[2].path.endsWith('/logout'));
  assert.equal(requests[2].opts.headers.Authorization,'Bearer temp');
  assert.equal(requests[3].body.params.uid,'u');
  assert.ok(!JSON.stringify(requests[3]).includes(b.current));
  assert.equal(requests.at(-1).path,'/auth/v1/admin/users/u');
  assert.equal(requests.at(-1).opts.method,'PUT');
  assert.deepEqual(requests.at(-1).body,{password:b.password,app_metadata:{sw_password_event:'event'}});
});
test('忘記密碼只受理有效重設碼，驗證失敗不透露帳號狀態',async()=>{
  const requests=[];
  const send=async(url,opts)=>{requests.push(JSON.parse(opts.body));return Response.json({result:'invalid'});};
  const reset={...b,mode:'reset',uid:'unknown'};
  assert.equal((await run({...reset,code:'SW123'},send,'')).result,'invalid');
  assert.equal(requests.length,0);
  assert.equal((await run({...reset,code:sample},send,'')).result,'invalid');
  assert.deepEqual(requests,[{mode:'reset',params:{account:b.account,code:sample,source:''}}]);
});
test('Auth 拒絕弱密碼時釋放本次許可，保留尚未成功使用的重設碼',async()=>{
  const calls=[];
  const send=async(url,opts)=>{
    const body=JSON.parse(opts.body);calls.push(body);
    if(url.endsWith('/sw_password_authorize'))return Response.json({result:'ok',uid:'u',job:'fixture'});
    return Response.json({error_code:'weak_password'},{status:422});
  };
  assert.equal((await run({...b,mode:'reset',code:sample},send,'')).result,'weak');
  assert.deepEqual(calls.at(-1),{mode:'cancel',params:{uid:'u',job:'fixture'}});
});
test('停用或已被替換的登入無法驗證舊密碼或取得改密許可',async()=>{
  for(const result of ['denied','replaced','limited']){
    const paths=[];
    const r=await run(b,async url=>{paths.push(new URL(url).pathname);return Response.json({result});});
    assert.equal(r.result,result==='limited'?'limited':'session');
    assert.deepEqual(paths,['/rest/v1/rpc/sw_beta']);
  }
});
