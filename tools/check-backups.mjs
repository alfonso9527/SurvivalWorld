// 使用與內測相同的存檔及資料庫流程，所有帳號和還原操作都在記憶體中。
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { courseTrial } from '../src/course-trial.js';

export async function checkBackups({db,call,session,create,login,as,scalar,result}){
  async function fixture(account,manager){
    await db.exec('reset role');
    const code=await scalar('select sw_internal.issue(null,$1) as res',[manager]);
    const uid=await scalar("select sw_internal.reserve($1,'backup_fixture') as res",[code]);
    await create(uid,account);
    const id=await scalar('select ticket as res from sw_internal.players where uid=$1',[uid]);
    await as(uid);
    await result('claim',{},'ok');
    return {account,uid,id};
  }
  const admin=await fixture('backup_admin',true),other=await fixture('backup_other',true);
  const target=await fixture('backup_player',false),{uid,account}=target;
  const list=()=>call('backup_list',target);
  const state=courseTrial(3);
  const save=async(revision,who=uid)=>{
    const args={uid:who,revision,operation:randomUUID(),data:JSON.stringify({version:25,state})};
    await result('save',args,'ok');
    return args;
  };
  for(const action of ['backup_list','backup_restore']){
    await as(uid,'anon');
    await assert.rejects(call(action,target),/permission denied/);
    await as(uid);
    await assert.rejects(call(action,target),/manager_only/);
    await assert.rejects(db.query('select * from sw_internal.save_backups'),/permission denied/);
    await as(admin.uid);
    await result(action,other,'unchanged');
  }
  assert.deepEqual((await list()).backups,[]);
  await save(0,admin.uid);
  const own=await call('backup_list',{uid:admin.uid,account:admin.account});
  assert.equal(own.backups.length,1);
  await as(uid);
  const generation=(await call('load',{uid})).generation;
  state.floor.n=1;
  const one=await save(0);
  await result('save',one,'ok');
  state.home.wood++;
  await save(1);
  await as(admin.uid);
  const first=await list();
  assert.equal(first.backups.length,1);
  assert.equal(first.backups[0].kind,'first');
  assert.equal(first.backups[0].revision,1);
  assert.equal(first.current.revision,2);
  await as(uid);
  let pick;
  for(let n=2;n<=7;n++){
    state.floor.n=n;
    const request=await save(n);
    if(n===5) pick=request.data;
  }
  await as(admin.uid);
  const page=await list();
  assert.deepEqual(page.backups.map(x=>x.floor),[7,6,5,4,3]);
  const selected=page.backups[2];
  assert.equal(selected.rank,state.hero.rank);
  assert.equal(selected.job,state.hero.career.job);
  assert.ok(page.online && selected.valid && selected.savedAt && page.backups[0].same);
  assert.doesNotMatch(JSON.stringify(page),/payload|home|wood|"data"/);
  const restore={...target,backupId:selected.id,revision:page.current.revision,confirm:account};
  for(const bad of [{id:randomUUID()},{account:'backup_other'},{backupId:own.backups[0].id},{backupId:page.backups[0].id}]){
    await result('backup_restore',{...restore,...bad},'unchanged');
  }
  for(const confirm of [null,'',account.toUpperCase()])await result('backup_restore',{...restore,confirm},'conflict');
  await as(uid);
  state.home.wood++;
  const alive=await save(8);
  state.dead='測試死亡';
  const latest=await save(9);
  assert.equal((await call('load',{uid})).data,latest.data);
  await as(admin.uid);
  await result('backup_restore',restore,'conflict');
  const next=await list();
  assert.ok(next.current.dead && !next.backups[0].dead);
  assert.equal(next.backups[0].kind,'death');
  assert.equal(next.backups[0].revision,alive.revision+1);
  restore.revision=next.current.revision;
  // 舊裝置和正在要求接管的裝置都不得回寫。回滾整筆交易也須保留原始進度。
  const waiting=await login(uid);
  await session(uid,waiting);
  await result('claim',{},'waiting');
  await as(admin.uid);
  await db.exec('begin');
  await result('backup_restore',restore,'ok');
  await db.exec('rollback');
  assert.deepEqual((await list()).backups,next.backups);
  await result('backup_restore',restore,'ok');
  await result('backup_restore',restore,'conflict');
  const after=await list();
  assert.equal(after.backups.length,6);
  assert.equal(after.backups[0].kind,'before_restore');
  assert.equal(after.backups[0].restoredFrom,selected.revision);
  assert.equal(after.online,false);
  assert.equal(after.current.revision,11);
  for(const sid of [uid,waiting]){
    await session(uid,sid);
    for(const action of ['probe','claim','takeover','save','load']){
      const r=await call(action,{...latest,revision:11,operation:randomUUID()});
      assert.equal(r.result,'replaced',action);
      assert.equal(r.reason,'restore',action);
    }
  }
  const resume=async()=>{
    await session(uid,await login(uid));
    await result('claim',{},'ok');
    return call('load',{uid});
  };
  const remote=await resume();
  assert.notEqual(remote.generation,generation);
  assert.equal(remote.data,pick);
  assert.equal(remote.revision,11);
  await as(admin.uid);
  await result('backup_restore',{...restore,revision:11,backupId:after.backups[0].id},'ok');
  assert.equal((await list()).backups.length,6);
  assert.equal((await resume()).data,latest.data);
  state.dead=false;state.hero.id++;
  await save(12);
  await as(admin.uid);
  assert.equal((await list()).backups[1].kind,'hero');
  await result('delete_player',target,'ok');
  await db.exec('reset role');
  assert.equal(await scalar('select count(*)::int as res from sw_internal.save_backups where uid=$1',[uid]),0);
  console.log('通過雲端備份、五份輪替、權限隔離、過期確認、死亡前進度、原子還原、雙裝置撤銷、撤回還原與連動清除。');
}
