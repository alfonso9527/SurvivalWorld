// 獨立的 PostgreSQL 權限與兌換測試。只在記憶體建立測試身分，不連線到線上專案。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { storage } from '../src/save.js';
import { courseTrial } from '../src/course-trial.js';

const db=new PGlite();
await db.exec(`
create role authenticated; create role anon; create role service_role;
create schema auth; create table auth.users(id uuid primary key,email text unique);
create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id) on delete cascade,created_at timestamptz default clock_timestamp());
create schema realtime;
create table realtime.messages(extension text,topic text,event text,payload jsonb,private boolean);
alter table realtime.messages enable row level security;
create function realtime.topic() returns text language sql as $$select current_setting('sw.topic',true)$$;
create function realtime.send(jsonb,text,text,boolean) returns void language sql as $$
  insert into realtime.messages values ('broadcast',$3,$2,$1,$4)
$$;
create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id',current_setting('sw.session'))$$;
-- 記憶體測試只模擬 Vault 介面及副本生命週期。加密由雲端 Vault 負責。
create schema vault;
create table vault.secrets(id uuid primary key default gen_random_uuid(),secret text not null);
create view vault.decrypted_secrets as select id,secret as decrypted_secret from vault.secrets;
create function vault.create_secret(code text) returns uuid language sql as $$insert into vault.secrets(secret) values(code) returning id$$;
create function auth.uid() returns uuid language sql as 'select current_setting(''sw.uid'')::uuid';
begin;
${readFileSync('supabase/migrations/20261229015930_survivalworld_beta.sql','utf8')}
${readFileSync('supabase/migrations/20261229024928_beta_invite_copy_and_player_removal.sql','utf8')}
${readFileSync('supabase/migrations/20261229031153_beta_single_login.sql','utf8')}
commit;
`);
async function as(uid,role='authenticated'){
  await db.exec(`reset role;set sw.uid='${uid}';set sw.session='${uid}';set role ${role}`);
}
const scalar=async(q,v=[])=>(await db.query(q,v)).rows[0]?.res;
async function reserve(code){
  await as(randomUUID(),'service_role');
  return scalar("select public.sw_reserve($1,'local') as res",[code]);
}
async function create(id,account){
  await db.exec('reset role');
  await db.query('insert into auth.users values ($1,$2)',[id,account+'@sw-beta.invalid']);
  await db.query('insert into auth.sessions values ($1,$1)',[id]);
}
async function call(action,args={}){
  return (await db.query('select public.sw_beta($1,$2) as res',[action,JSON.stringify(args)])).rows[0].res;
}
const result=async (action,args,expected)=>assert.equal((await call(action,args)).result,expected,action);
const admin=await reserve(await scalar('select sw_internal.issue(null,true) as res'));
await create(admin,'manager');
await assert.rejects(create(randomUUID(),'invalid'),/invitation_required/);
await as(admin,'anon');
await assert.rejects(call('status'),/permission denied/);
await as(admin);
await assert.rejects(scalar("select public.sw_reserve('','')"),/permission denied/);
assert.equal((await call('status')).manager,true);
await result('mint',{count:51},'invalid');
const {codes}=await call('mint',{count:4});
assert.equal(new Set(codes).size,4);
const {tickets}=await call('list');
assert.ok(tickets.every(t=>!t.fingerprint && !t.code));
const copied=async args=>(await call('copy_invites',args)).codes;
assert.deepEqual(new Set(await copied({all:true})),new Set(codes));
await result('copy_invites',{},'invalid');
const ticket=tickets[(await Promise.all(tickets.map(t=>copied({id:t.id})))).findIndex(c=>c[0]===codes[3])];
await result('revoke',{id:ticket.id},'ok');
assert.deepEqual(await copied({id:ticket.id}),[]);
assert.equal(await reserve(codes[3]),null);
assert.equal(await reserve(''),null);
const uid=await reserve(codes[0]),other=await reserve(codes[1]);
await assert.rejects(create(uid,'manager'),/unique/);
assert.equal(await reserve(codes[0]),uid);
await create(uid,'player_a');
assert.equal(await reserve(codes[0]),null);
await assert.rejects(create(uid,'player_c'),/unique/);
await create(other,'player_b');
await as(uid);
assert.equal((await call('status')).account,'player_a');
await assert.rejects(db.query('select * from sw_internal.players'),/permission denied/);
for(const cmd of ['mint','list','enable','disable','revoke','copy_invites','delete_player'])await assert.rejects(call(cmd),/manager_only/);
assert.equal((await call('load',{uid})).revision,0);
let data;
const store={getItem:()=>null,setItem:(k,v)=>{data=v}};
const save=storage(()=>store,assert.fail);
save.read();
assert.ok(save.write(courseTrial(6)));
const a={uid,revision:0,operation:randomUUID(),data};
await result('save',{...a,data:'{}'},'invalid');
await result('save',{...a,uid:other},'denied');
await result('save',a,'ok');
await result('save',a,'ok');
await result('save',{...a,operation:randomUUID()},'conflict');
assert.equal((await call('load',{uid})).data,data);
await as(other);
await result('load',{uid},'denied');
await result('save',a,'denied');
assert.equal((await call('load',{uid:other})).data,null);
for(let i=0;i<21;i++)await reserve(codes[0]);
assert.equal(await reserve(codes[2]),null);
await as(admin);
const account=(await call('list')).tickets.find(t=>t.uid===uid);
assert.equal(account.revision,1);
await result('disable',{id:account.id},'ok');
await as(uid);
await result('load',{uid},'denied');
await result('save',a,'denied');
await result('status',{},'denied');
await as(admin);
await result('enable',{id:account.id},'ok');
await as(uid);
assert.equal((await call('load',{uid})).data,data);
await as(admin);
assert.deepEqual(await copied({all:true}),[codes[2]]);
assert.deepEqual(await copied({id:account.id}),[]);
const removal={id:account.id,uid,account:'player_a'};
for(const bad of [{account:''},{account:'player_b'},{uid:other},{id:ticket.id},{uid:admin}]){
  await result('delete_player',{...removal,...bad},'unchanged');
}
await db.exec('reset role');
const adminId=await scalar('select ticket as res from sw_internal.players where uid=$1',[admin]);
assert.equal(await scalar('select count(*)::int as res from vault.secrets'),1);
await as(admin);
await result('delete_player',{id:adminId,uid:admin,account:'manager'},'unchanged');
await db.exec(`set sw.session='${randomUUID()}'`);
await result('copy_invites',{all:true},'replaced');
await result('delete_player',removal,'replaced');
await as(admin);
await result('delete_player',removal,'ok');
await result('delete_player',removal,'unchanged');
const former=(await call('list')).tickets.find(t=>t.id===account.id);
assert.ok(former.used && !former.account && !former.uid);
assert.deepEqual(await copied({all:true}),[codes[2]]);
await as(uid);
await result('load',{uid},'denied');
await result('save',a,'denied');
await as(other);
await result('status',{},'ok');
await db.exec('reset role');
for(const [table,col] of [['auth.users','id'],['auth.sessions','user_id'],['sw_internal.players','uid']]){
  assert.equal(await scalar('select count(*)::int as res from '+table+' where '+col+'=$1',[uid]),0);
}
assert.equal(await scalar('select count(*)::int as res from sw_internal.tickets where allocation=$1 and redeemed_at is not null',[uid]),1);
const next=await scalar("select sw_internal.reserve($1,'different') as res",[codes[2]]);
await create(next,'player_a');
await as(admin);
await result('delete_player',removal,'unchanged');
assert.deepEqual(await copied({all:true}),[]);
await as(next);
assert.equal((await call('load',{uid:next})).data,null);
// 同一帳號先同步、再移交。過期頁面不能靠重新整理或直接呼叫舊函式搶回來。
const login=async(id)=>{
  const sid=randomUUID();
  await db.exec('reset role');
  await db.query('insert into auth.sessions(id,user_id) values($1,$2)',[sid,id]);
  return sid;
};
const session=async(id,sid)=>{
  await as(id);await db.exec(`set sw.session='${sid}'`);
};
const old=(await call('load',{uid:next})).generation;
const second=await login(next);
await session(next,second);
await result('claim',{},'waiting');
await result('load',{uid:next},'replaced');
await result('takeover',{revision:0},'waiting');
await result('save',{...a,uid:next},'replaced');
await assert.rejects(db.query("select sw_internal.account('status','{}')"),/permission denied/);
await as(next);
await result('probe',{},'handoff');
await result('save',{...a,uid:next},'ok');
await result('release',{revision:0},'conflict');
await result('release',{revision:1},'ok');
await result('probe',{},'replaced');
await result('claim',{},'replaced');
await result('save',{...a,uid:next,revision:1,operation:randomUUID()},'replaced');
await session(next,second);
await result('claim',{},'ok');
const fromA=await call('load',{uid:next});
assert.equal(fromA.data,data);assert.equal(fromA.revision,1);
assert.notEqual(fromA.generation,old);
await result('release',{},'stay');
const third=await login(next);
await session(next,third);
await result('claim',{},'waiting');
const fourth=await login(next);
await session(next,fourth);
await result('claim',{},'waiting');
await session(next,third);
await result('claim',{},'replaced');
await db.exec("reset role;update sw_internal.logins set requested_at=now()-interval '21 seconds' where waiting_id is not null");
await session(next,fourth);
const delayed=await call('claim');
assert.equal(delayed.canTakeover,true);
await result('takeover',{revision:0},'waiting');
await result('takeover',{revision:1},'ok');
await session(next,second);
await result('save',{...a,uid:next},'replaced');
await db.exec('reset role');
await db.query('delete from auth.sessions where id=$1',[fourth]);
await session(next,fourth);
await result('claim',{},'replaced');
await session(next,second);
await result('claim',{},'replaced');
const fifth=await login(next);
await session(next,fifth);
await result('claim',{},'ok');
assert.equal((await call('load',{uid:next})).revision,1);
const adminB=await login(admin);
await session(admin,adminB);
await result('claim',{},'waiting');
await result('mint',{count:1},'replaced');
await as(admin);
await result('release',{},'ok');
await result('list',{},'replaced');
await result('copy_invites',{all:true},'replaced');
await result('delete_player',removal,'replaced');
await db.exec('reset role');
assert.ok(await scalar("select bool_and(private and event='check' and payload='{}' and topic like 'sw-login:%') as res from realtime.messages"));
await db.close();
console.log('通過 PostgreSQL 實測。涵蓋邀請、權限、存檔、停復權、過期工作階段、刪除確認、同名重建、副本清除、單一登入、交接、斷線與舊裝置阻擋。');
