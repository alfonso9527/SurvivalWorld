import { checkFriends } from './check-friends.mjs';
import { checkExchange } from './check-exchange.mjs';
import { checkMail } from './check-mail.mjs';
// 獨立的 PostgreSQL 權限與兌換測試。只在記憶體建立測試身分，不連線到線上專案。
import { checkAdam } from './check-adam.mjs';
import { checkStarport } from './check-starport.mjs';
import { checkBackups } from './check-backups.mjs';
import { checkPasswords } from './check-password.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { storage } from '../src/save.js';
import { courseTrial } from '../src/course-trial.js';

const db=new PGlite();
await db.exec(`
create role authenticated; create role anon; create role service_role;
create schema auth; create table auth.users(id uuid primary key,email text unique,encrypted_password text,raw_app_meta_data jsonb default '{}',raw_user_meta_data jsonb default '{}');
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
${readFileSync('supabase/migrations/20261229033021_beta_server_monitor.sql','utf8')}
${readFileSync('supabase/migrations/20261229041245_beta_offline_handoff.sql','utf8')}
${readFileSync('supabase/migrations/20261229060626_beta_password_recovery.sql','utf8')}
${readFileSync('supabase/migrations/20261229073538_beta_credential_limits.sql','utf8')}
${readFileSync('supabase/migrations/20261229085213_beta_save_backups.sql','utf8')}
${readFileSync('supabase/migrations/20261229100818_beta_starport.sql','utf8')}
${readFileSync('supabase/migrations/20261230114333_beta_adam_tables.sql','utf8')}
${readFileSync('supabase/migrations/20261230114354_beta_adam_moves.sql','utf8')}
${readFileSync('supabase/migrations/20261230124539_beta_adam_rounds.sql','utf8')}
${readFileSync('supabase/migrations/20261230124624_beta_adam_battle.sql','utf8')}
${readFileSync('supabase/migrations/20261230124648_beta_adam_prize.sql','utf8')}
${readFileSync('supabase/migrations/20261230124720_beta_adam_request.sql','utf8')}
${readFileSync('supabase/migrations/20261230124844_beta_adam_live.sql','utf8')}
${readFileSync('supabase/migrations/20261230161256_beta_nicknames.sql','utf8')}
${readFileSync('supabase/migrations/20261231040108_beta_adam_damage_and_chat_resume.sql','utf8')}
${readFileSync('supabase/migrations/20261231043516_beta_chat_across_worlds.sql','utf8')}
${readFileSync('supabase/migrations/20261231045135_beta_adam_threat.sql','utf8')}
${readFileSync('supabase/migrations/20261231084927_beta_mail.sql','utf8')}
${readFileSync('supabase/migrations/20261231112854_beta_exchange.sql','utf8')}
${readFileSync('supabase/migrations/20270101050436_beta_friends.sql','utf8')}
${readFileSync('supabase/migrations/20270101055505_beta_coop.sql','utf8')}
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
async function create(id,account,nickname){
  await db.exec('reset role');
  await db.query('insert into auth.users(id,email,raw_user_meta_data) values ($1,$2,$3)',
    [id,account+'@sw-beta.invalid',JSON.stringify({sw_nickname:nickname})]);
  await db.query('insert into auth.sessions values ($1,$1)',[id]);
}
async function call(action,args={}){
  return (await db.query('select public.sw_beta($1,$2) as res',[action,JSON.stringify(args)])).rows[0].res;
}
const result=async (action,args,expected)=>assert.equal((await call(action,args)).result,expected,action);
const snapshot=async()=>{const r=await call('monitor');assert.equal(r.result,'ok');return r.monitor;};
const admin=await reserve(await scalar('select sw_internal.issue(null,true) as res'));
await create(admin,'manager');
await assert.rejects(create(randomUUID(),'invalid'),/invitation_required/);
await as(admin,'anon');
await assert.rejects(call('status'),/permission denied/);
await assert.rejects(call('monitor'),/permission denied/);
await as(admin);
await assert.rejects(scalar("select public.sw_reserve('','')"),/permission denied/);
assert.equal((await call('status')).manager,true);
const emptyMonitor=await snapshot();
assert.equal(emptyMonitor.players,0);
assert.equal(emptyMonitor.managers,1);
assert.equal(emptyMonitor.online,1);
assert.equal(emptyMonitor.averageBytes,null);
assert.equal(emptyMonitor.saved,0);
assert.equal(emptyMonitor.week.length,7);
assert.equal(emptyMonitor.week.at(-1).writes,0);
assert.equal(emptyMonitor.week.at(0).writes,null);
assert.ok(emptyMonitor.databaseBytes>0);
assert.ok(!JSON.stringify(emptyMonitor).includes(admin));
await result('probe',{},'ok');
assert.equal((await snapshot()).monthBytes,emptyMonitor.monthBytes);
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
await assert.rejects(db.query('select * from sw_internal.activity_days'),/permission denied/);
await assert.rejects(db.query('select * from sw_internal.presence'),/permission denied/);
await assert.rejects(db.query('select sw_internal.monitor_snapshot()'),/permission denied/);
await assert.rejects(db.query("select sw_internal.login_gate('status','{}')"),/permission denied/);
for(const cmd of ['monitor','mint','list','enable','disable','revoke','copy_invites','delete_player'])await assert.rejects(call(cmd),/manager_only/);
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
const listed=await call('list');
const account=listed.tickets.find(t=>t.uid===uid);
const actual=await snapshot();
assert.equal(listed.monitor.players,2);
assert.equal(actual.online,3);
assert.equal(actual.onlineManagers,1);
assert.equal(actual.saved,1);
assert.equal(actual.averageBytes,Buffer.byteLength(data));
assert.equal(actual.week.at(-1).writes,1);
assert.ok(actual.monthBytes>Buffer.byteLength(data));
assert.ok(!JSON.stringify(actual).includes('player_a'));
await db.exec("reset role;update sw_internal.presence set seen_at=now()-interval '151 seconds' where uid='"+other+"'");
await as(admin);
assert.equal((await snapshot()).online,2);
assert.equal(account.revision,1);
await result('disable',{id:account.id},'ok');
assert.equal((await snapshot()).online,1);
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
await result('monitor',{},'replaced');
await result('copy_invites',{all:true},'replaced');
await result('delete_player',removal,'replaced');
await as(admin);
await result('delete_player',removal,'ok');
await result('delete_player',removal,'unchanged');
const afterDeletion=await snapshot();
assert.equal(afterDeletion.players,1);
assert.equal(afterDeletion.saved,0);
assert.equal(afterDeletion.week.at(-1).writes,1);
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
assert.equal(delayed.reason,'timeout');
assert.equal(delayed.waitSeconds,0);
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
// 重整頁面後才到的離開通知、另一台裝置的通知，都不能讓目前的分頁被判為離線。
const tabA=randomUUID(),tabB=randomUUID();
await result('claim',{pageId:tabA},'ok');
await result('claim',{pageId:tabB},'ok');
await result('leave_page',{pageId:tabA},'noted');
const sixth=await login(next);
await session(next,sixth);
await result('leave_page',{pageId:tabB},'noted');
const online=await call('claim');
assert.equal(online.canTakeover,false);
assert.ok(online.waitSeconds>0 && online.waitSeconds<=20);
assert.equal((await call('takeover',{revision:1,canTakeover:true})).canTakeover,false);

// 突然斷線沒有離開通知時，等一次備援回應。若恢復連線，須重新檢查接管資格。
await db.exec('reset role');
await db.query("update sw_internal.logins set requested_at=now()-interval '11 seconds' where uid=$1",[next]);
await db.query("update sw_internal.presence set seen_at=now()-interval '32 seconds' where uid=$1",[next]);
await session(next,sixth);
const silent=await call('claim');
assert.equal(silent.reason,'unreachable');
assert.equal(silent.waitSeconds,0);
assert.equal(silent.canTakeover,true);
await session(next,fifth);
await result('probe',{},'handoff');
await session(next,sixth);
const recovered=await call('takeover',{revision:1});
assert.equal(recovered.canTakeover,false);
assert.ok(recovered.waitSeconds>0 && recovered.waitSeconds<=9);

// 等待中收到正確分頁的離開通知就提前結束。確認時雲端版本必須相同。
await session(next,fifth);
await result('leave_page',{pageId:tabB},'noted');
await result('probe',{},'handoff');
await session(next,sixth);
const departed=await call('claim');
assert.equal(departed.reason,'offline');
assert.equal(departed.waitSeconds,0);
assert.equal(departed.canTakeover,true);
await result('takeover',{revision:0},'waiting');
await result('takeover',{revision:1,pageId:randomUUID()},'ok');
await session(next,fifth);
await result('probe',{},'replaced');
await result('save',{...a,uid:next,revision:1,operation:randomUUID()},'replaced');

// 長時間離線可在第一次登入回覆就顯示接管，但不能跳過確認或讀取資料。
const seventh=await login(next);
await db.query("update sw_internal.presence set seen_at=now()-interval '151 seconds' where uid=$1",[next]);
await session(next,seventh);
const expired=await call('takeover',{revision:1});
assert.equal(expired.result,'waiting');
assert.equal(expired.reason,'offline');
assert.equal(expired.canTakeover,true);
assert.equal(expired.waitSeconds,0);
await result('load',{uid:next},'replaced');
await result('takeover',{revision:1},'ok');
assert.equal((await call('load',{uid:next})).data,data);
const adminB=await login(admin);
await session(admin,adminB);
await result('claim',{},'waiting');
await result('mint',{count:1},'replaced');
await as(admin);
await result('release',{},'ok');
await result('list',{},'replaced');
await result('monitor',{},'replaced');
await session(admin,adminB);
const beforeMonth=await snapshot();
await db.exec(`reset role;
  insert into sw_internal.activity_days(day,response_bytes) values(date_trunc('month',now() at time zone 'Asia/Taipei')::date-1,5000000000);
  update sw_internal.activity_days set response_bytes=response_bytes+23 where day=(now() at time zone 'Asia/Taipei')::date;`);
await session(admin,adminB);
const afterMonth=await snapshot();
assert.equal(afterMonth.monthBytes,beforeMonth.monthBytes+23);
assert.equal(afterMonth.week.at(-1).writes,2);
await as(admin);
await result('copy_invites',{all:true},'replaced');
await result('delete_player',removal,'replaced');
await db.exec('reset role');
assert.ok(await scalar("select bool_and(private and event='check' and payload='{}' and topic like 'sw-login:%') as res from realtime.messages"));
await checkPasswords({db,admin,adminB,next,seventh,call,session,reserve,create,login,as,scalar,result});
// 帳號下限在註冊觸發器同樣生效。格式拒絕不可消耗邀請碼。
await db.exec('reset role');
const trialCode=await scalar('select sw_internal.issue(null,false) as res');
const shortId=await scalar("select sw_internal.reserve($1,'short_account') as res",[trialCode]);
for(const invalid of ['ab','1ab','a-b','a'.repeat(21)]){
  await assert.rejects(create(shortId,invalid),/invitation_required/);
  assert.equal(await scalar("select sw_internal.reserve($1,'short_account') as res",[trialCode]),shortId);
}
await create(shortId,'a_1');
await as(shortId);
assert.equal((await call('claim')).account,'a_1');
assert.equal((await call('password_context')).account,'a_1');
await db.exec('reset role');
assert.equal(await scalar("select sw_internal.reserve($1,'short_account') as res",[trialCode]),null);
await checkBackups({db,call,session,create,login,as,scalar,result});
await checkStarport({db,call,session,create,login,as,scalar,result});
await checkAdam({db,call,create,as,scalar,result});
await checkMail({db,call,create,as,scalar,result});
await checkExchange({db,call,create,as,scalar,result});
await checkFriends({db,create,as,scalar,result});
await db.close();
console.log('通過 PostgreSQL 實測。涵蓋邀請、權限、存檔、停復權、過期工作階段、刪除確認、同名重建、副本清除、單一登入、交接、分頁離開、斷線重連、離線接管、舊裝置阻擋、監控權限、上線判斷、存檔去重與跨月統計。');
