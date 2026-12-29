import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';

// 只用記憶體中的模擬身分。Auth 的兩次更新與工作階段撤銷在同一交易完成。
export async function checkPasswords({db,admin,adminB,next,seventh,call,session,reserve,create,login,as,scalar,result}){
  const manager=()=>session(admin,adminB);
  const service=async(mode,params)=>{
    await as(randomUUID(),'service_role');
    return scalar('select public.sw_password_authorize($1,$2) as res',[mode,params]);
  };
  const commit=async({uid,job})=>{
    await db.exec('reset role;begin');
    try{
      await db.query('update auth.users set encrypted_password=$1 where id=$2',[randomUUID(),uid]);
      await db.query('delete from auth.sessions where user_id=$1',[uid]);
      await db.query("update auth.users set raw_app_meta_data=jsonb_build_object('sw_password_event',$1::text) where id=$2",[job,uid]);
      await db.exec('commit');
    }catch(e){await db.exec('rollback');throw e;}
  };
  const discord='123456789012345678',note='朋友甲';
  await manager();
  const {codes}=await call('mint',{count:1});
  const {tickets}=await call('list');
  const t=tickets.find(v=>!v.revoked&&!v.used&&v.suffix===codes[0].slice(-4) && !v.discord);
  const binding={id:t.id,discord,note};
  await result('bind_discord',{...binding,discord:'名字'},'invalid');
  await result('bind_discord',binding,'ok');
  await result('bind_discord',{...binding,note:'過期頁面'},'unchanged');
  await as(randomUUID(),'service_role');
  const uid=await scalar("select public.sw_reserve($1,'reset_fixture') as res",[codes[0]]),account='beta_reset';
  await create(uid,account);
  const target={id:t.id,uid,account},args={...target,discord};
  await as(uid);
  await result('claim',{},'ok');
  assert.ok(!JSON.stringify(await call('status')).includes(discord));
  for(const action of ['bind_discord','issue_reset','reset_history','revoke_reset']){
    await assert.rejects(call(action,args),/manager_only/);
  }
  for(const role of ['authenticated','anon']){
    await as(uid,role);
    await assert.rejects(db.query("select public.sw_password_authorize('reset','{}')"),/permission denied/);
    await assert.rejects(db.query('select * from sw_internal.reset_history'),/permission denied/);
  }
  await session(admin,admin);
  await result('issue_reset',args,'replaced');
  await manager();
  const player=(await call('list')).tickets.find(v=>v.uid===uid);
  assert.equal(player.discord,discord);assert.equal(player.note,note);
  await result('bind_discord',{...binding,before:discord,beforeNote:note},'unchanged');
  for(const patch of [{uid:admin},{discord:''},{discord:discord+'1'},{account:'wrong'},{uid:randomUUID()}]){
    assert.notEqual((await call('issue_reset',{...args,...patch})).result,'ok');
  }
  const issue=async()=>{await manager();const r=await call('issue_reset',args);assert.match(r.code,/^RP[A-F0-9]{32}$/);return r.code;};
  const history=async()=>{await manager();return (await call('reset_history',target)).events;};
  const reset=code=>service('reset',{account,code,source:'test'});
  const first=await issue(),second=await issue();
  const log=await history();
  assert.equal(log[0].outcome,'active');assert.equal(log[1].outcome,'superseded');
  assert.equal(Date.parse(log[0].expiresAt)-Date.parse(log[0].issuedAt)>599000,true);
  assert.ok(!JSON.stringify([log,await call('list')]).includes(second));
  await result('revoke_reset',{...target,resetId:log[1].id},'unchanged');
  await result('revoke_reset',{...target,resetId:log[0].id},'ok');
  assert.equal((await reset(first)).result,'invalid');
  assert.equal((await reset(second)).result,'invalid');
  const expired=await issue();
  await db.exec("reset role;update sw_internal.reset_history set expires_at=now()-interval '1 second' where outcome is null");
  assert.equal((await reset(expired)).result,'invalid');
  const disabled=await issue();
  await result('disable',{id:t.id},'ok');
  await result('issue_reset',args,'invalid');
  await result('enable',{id:t.id},'ok');
  assert.equal((await reset(disabled)).result,'invalid');
  const live=await issue();
  assert.equal((await service('reset',{account:'manager',code:live,source:'test'})).result,'invalid');
  const job=await reset(live);
  assert.equal(job.uid,uid);assert.equal((await reset(live)).result,'invalid');
  await assert.rejects(commit({...job,job:randomUUID()}),/password_not_authorized/);
  await manager();
  await result('revoke_reset',{...target,resetId:(await history())[0].id},'ok');
  await assert.rejects(commit(job),/reset_expired/);
  await service('cancel',job);
  const fresh=await issue();
  const approved=await reset(fresh);
  await commit(approved);
  assert.equal((await reset(fresh)).result,'invalid');
  assert.equal((await history())[0].outcome,'used');
  await as(uid);await result('probe',{},'replaced');
  const sid=await login(uid);
  await session(uid,sid);await result('claim',{},'ok');
  const previous=await issue();
  for(const [id,s] of [[uid,sid],[next,seventh],[admin,adminB]]){
    await session(id,s);
    const p=await call('password_context');
    assert.equal(p.uid,id);assert.equal(p.sid,s);
    const original=await call('load',{uid:id});
    assert.equal((await service('change',{...p,generation:randomUUID()})).result,'invalid');
    const approved=await service('change',p);
    assert.equal(approved.uid,id);
    await commit(approved);
    await session(id,s);
    await result('claim',{},'replaced');
    await result('password_context',{},'replaced');
    await session(id,await login(id));
    const after=await call('claim');
    assert.equal(after.manager,id===admin);
    assert.equal(after.revision,original.revision);
    assert.equal((await call('load',{uid:id})).data,original.data);
  }
  assert.equal((await call('reset_history',target)).events[0].outcome,'changed');
  assert.equal((await reset(previous)).result,'invalid');
  await db.exec('reset role');
  assert.equal(await scalar('select count(*)::int as res from sw_internal.password_jobs'),0);
  console.log('密碼與救援測試通過，涵蓋權限、DC 綁定、重發、撤銷、逾時、停權、交易回滾、單次使用、舊登入及存檔相容。');
}
