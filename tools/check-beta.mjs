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
create function auth.uid() returns uuid language sql as 'select current_setting(''sw.uid'')::uuid';
begin;
${readFileSync('supabase/migrations/20261229015930_survivalworld_beta.sql','utf8')}
commit;
`);
async function as(uid,role='authenticated'){
  await db.exec(`reset role;set sw.uid='${uid}';set role ${role}`);
}
const scalar=async(q,v=[])=>(await db.query(q,v)).rows[0]?.res;
async function reserve(code){
  await as(randomUUID(),'service_role');
  return scalar("select public.sw_reserve($1,'local') as res",[code]);
}
async function create(id,account){
  await db.exec('reset role');
  await db.query('insert into auth.users values ($1,$2)',[id,account+'@sw-beta.invalid']);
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
const ticket=tickets.find(t=>t.suffix===codes[3].slice(-4));
await result('revoke',{id:ticket.id},'ok');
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
for(const cmd of ['mint','list','enable','disable','revoke'])await assert.rejects(call(cmd),/manager_only/);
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
await db.close();
console.log('通過 PostgreSQL 實測：身分、權限、限次、單次兌換、撤銷、停復權、跨帳號隔離、存檔重送與版本衝突。');
