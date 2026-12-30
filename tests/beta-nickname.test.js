import test from 'node:test';
import assert from 'node:assert/strict';
import { connectBeta } from '../src/beta-client.js';
import { validNickname } from '../supabase/functions/shared/nickname.js';
import { registerRequest } from '../supabase/functions/sw-register/register.js';
import { starName,starTracks } from '../src/starport-actors.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';
import { courseTrial } from '../src/course-trial.js';

test('公開暱稱只接受一到八個中英文字、數字或底線',()=>{
  for(const name of ['逆','電梯求生玩家甲乙','A_77','小夏','㐀','龍'])assert.ok(validNickname(name));
  for(const name of [null,0,{},'','空 白','123456789','中文\n','甲\u202e乙','無\u200b形','<b>','星#1','⭐'])assert.ok(!validNickname(name));
});

test('註冊只取公開暱稱，格式錯誤時不使用邀請碼，也不接受自訂管理欄位',async()=>{
  const env=k=>({SUPABASE_URL:'https://mock.invalid',SUPABASE_SERVICE_ROLE_KEY:'private'})[k];
  const req=nickname=>new Request('https://mock.invalid',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({account:'sample',password:'abc123',code:'SW'+'1'.repeat(20),nickname,app_metadata:{admin:true}})});
  const calls=[];
  const send=async(url,opt)=>{calls.push(JSON.parse(opt.body));return Response.json(calls.length===1?'uid':{});};
  for(const bad of ['測試名超過八個字元',1,'<img>','a b']){
    assert.equal((await registerRequest(req(bad),env,send)).status,400);
  }
  assert.equal(calls.length,0);
  assert.equal((await registerRequest(req('阿星'),env,send)).status,201);
  assert.equal(calls[1].app_metadata,undefined);
  assert.deepEqual(calls[1].user_metadata,{sw_nickname:'阿星'});
  assert.equal(calls[1].email,'sample@sw-beta.invalid');
});

test('同名旅人的固定編號可區分，星港與病毒原點改名後更新名牌',()=>{
  assert.equal(starName(1001,'小夏'),'小夏 #1001');
  assert.notEqual(starName(1001,'小夏'),starName(1002,'小夏'));
  assert.equal(starName(1001,'<p>'),'旅人 1001');
  const actor=[1001,6,100,[2,0],[1200,264,1,1,0],false];
  let tracks=starTracks(new Map(),[actor],1002,0);
  assert.equal(tracks.get(1001).label,'旅人 1001');
  tracks=starTracks(tracks,[[...actor,'小夏']],1002,100);
  assert.equal(tracks.get(1001).label,'小夏');
  tracks=starTracks(tracks,[actor],1002,200,true,{1001:'小秋'});
  assert.equal(tracks.get(1001).label,'小秋');
});

test('首層與第十層的教學、回顧都能找到公開暱稱與改名入口',()=>{
  const s=courseTrial(1),birth=floorCourses[0].steps[0],haven=floorCourses[9].steps.find(o=>o.id==='haven');
  for(const line of [birth.text,errandStories[1].ask,noteAction(s,birth).line,haven.text,errandStories[10].end,noteAction(s,haven).line]){
    assert.match(line,/公開暱稱.*雲端帳號.*改名/);
  }
});

test('註冊頁把公開暱稱送往註冊服務，改名請求帶目前分頁編號',async t=>{
  const posts=[],requests=[];
  const client={auth:{onAuthStateChange(){}},rpc(_,payload){
    requests.push(payload);
    return {abortSignal:async()=>({data:{result:'ok'}})};
  }};
  const saved=globalThis.fetch;
  globalThis.document={createElement:()=>({}),head:{append:tag=>tag.onload()}};
  globalThis.window={supabase:{createClient:()=>client}};
  globalThis.fetch=async(url,options)=>{
    posts.push(JSON.parse(options.body));
    return Response.json({result:'ok'},{status:201});
  };
  t.after(()=>{delete globalThis.document;delete globalThis.window;globalThis.fetch=saved;});
  const api=await connectBeta();
  assert.equal(await api.register(' Sample ','abc123','sw-123','星辰'),'');
  assert.deepEqual(posts,[{account:'sample',password:'abc123',code:'SW123',nickname:'星辰'}]);
  await api.rpc('claim');
  await api.rpc('rename',{nickname:'流星'});
  assert.ok(requests[0].args.pageId);
  assert.deepEqual(requests[1].args,{nickname:'流星',pageId:requests[0].args.pageId});
});
