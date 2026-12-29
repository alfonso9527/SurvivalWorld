import test from 'node:test';
import assert from 'node:assert/strict';
import { betaCredentials, betaLoginProblem } from '../src/beta-client.js';
import { betaPasswordProblem } from '../src/beta-password.js';
import { registerRequest } from '../supabase/functions/sw-register/register.js';
import { passwordRequest } from '../supabase/functions/sw-password/password.js';

const invite='SW'+'A'.repeat(20),reset='RP'+'F'.repeat(32);
const env=name=>({SUPABASE_URL:'https://mock.invalid',SUPABASE_ANON_KEY:'public',SUPABASE_SERVICE_ROLE_KEY:'private'})[name];
const req=data=>new Request('https://mock.invalid/',{method:'POST',headers:{
  'content-type':'application/json',authorization:'Bearer test'},body:JSON.stringify(data)});

test('帳號 3～20 字，延用英文字母開頭及數字底線規則',()=>{
  for(const name of ['A_2','abc','z'.repeat(20)]){
    assert.equal(betaCredentials(name,'123456',invite),'');
    assert.equal(betaLoginProblem(name,'123456'),'');
  }
  for(const name of ['ab',' a ','a'.repeat(21),'3xy','_ab','a b','a-b','a甲1']){
    assert.ok(betaCredentials(name,'abcdef',invite));
    assert.ok(betaLoginProblem(name,'abcdef'));
  }
});

test('新密碼 6～72 字，半形可見字元可自由組合，無需混用',()=>{
  for(let i=33;i<=126;i++)assert.equal(betaCredentials('abc',String.fromCharCode(i).repeat(6)),'');
  for(const value of ['123456','abcdef','!@#%^&','Aa!2_?','T'.repeat(72)]){
    assert.equal(betaCredentials('abc',value,invite),'');
    assert.equal(betaLoginProblem('abc',value),'');
    assert.equal(betaPasswordProblem({mode:'reset',account:'abc',code:reset,password:value},value),'');
  }
});

const denied=['abc12','A'.repeat(73),'123 456',' 123456','123456 ','123456\n','1234\t56','12345\u007f',
  '密碼abc12345','ABC！12','aＢcdef','123456🙂','123\u200b456'];
test('不截斷、去空白或轉換新密碼中的非法字元',()=>{
  for(const value of denied){
    assert.ok(betaCredentials('abc',value,invite));
    assert.ok(betaPasswordProblem({mode:'change',current:'Old123!',account:'abc',password:value},value));
  }
});
test('正常登入與驗證目前密碼可沿用舊版字元，註冊與改密時不允許沿用',()=>{
  const old='原密碼 123456';
  assert.equal(betaLoginProblem('test',old),'');
  assert.ok(betaCredentials('test',old,invite));
  assert.equal(betaPasswordProblem({mode:'change',account:'test',current:old,password:'New!23'},'New!23'),'');
  assert.ok(betaLoginProblem('test','12345'));
});
test('註冊函式接受三字帳號與六字密碼並保留符號及大小寫',async()=>{
  const calls=[];
  const r=await registerRequest(req({account:' A_1 ',password:'aB#1~!',code:invite}),env,async(url,opts)=>{
    calls.push(JSON.parse(opts.body));return Response.json(calls.length===1?'uid':{});
  });
  assert.equal(r.status,201);
  assert.deepEqual(calls[1],{id:'uid',email:'a_1@sw-beta.invalid',password:'aB#1~!',email_confirm:true});
});
test('註冊、改密和重設在取用邀請碼或救援碼之前都會拒絕不合格的輸入',async()=>{
  let calls=0;
  const send=async()=>{calls++;return Response.json({});};
  for(const [account,password] of [['ab','123456'],...denied.map(s=>['abc',s])]){
    assert.equal((await registerRequest(req({account,password,code:invite}),env,send)).status,400);
    for(const mode of ['reset','change']){
      const data={mode,account,password,current:'old!12',code:reset};
      assert.equal((await passwordRequest(req(data),env,send)).status,400);
    }
  }
  assert.equal(calls,0);
});
test('重設函式接受 3 字帳號及 6 字新密碼，保留一次性重設碼核對',async()=>{
  const data={mode:'reset',account:'ABC',password:'1wQ@00',code:reset};
  const requests=[];
  const r=await passwordRequest(req(data),env,async(url,opts)=>{
    const body=JSON.parse(opts.body);requests.push(body);
    return Response.json({result:'ok',uid:'user',job:'verified'});
  });
  assert.equal(r.status,200);
  assert.equal(requests[0].params.account,'abc');
  assert.equal(requests[0].params.code,reset);
  assert.equal(requests[1].password,data.password);
});
