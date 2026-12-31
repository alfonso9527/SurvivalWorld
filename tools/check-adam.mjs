// 在隔離的 PostgreSQL 使用兩名不同安全層的測試玩家，模擬交錯請求與遺失回覆。
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { metroTrial } from '../src/metro-trial.js';
import { adamHP,adamWait,adamCast,adamRecovery } from '../src/adam-data.js';

export async function checkAdam({db,call,create,as,scalar,result}){
  async function player(name,n){
    await db.exec('reset role');
    const code=await scalar('select sw_internal.issue(null,false) as res');
    const uid=await scalar("select sw_internal.reserve($1,'adam_trial') as res",[code]);
    await create(uid,name);await as(uid);
    const state=metroTrial(new URLSearchParams('mode=boss&job=reaper&march=small'));
    state.floor.n=n;
    const a={pageId:randomUUID(),visit:randomUUID(),pose:[900,264,1,1,0]};
    await result('claim',a,'ok');
    await result('adam_join',a,'locked');
    await result('save',{uid,revision:0,operation:randomUUID(),data:JSON.stringify({version:25,state})},'ok');
    await result('port_join',{...a,pose:null},'ok');
    const r=await call('adam_join',a);
    assert.equal(r.result,'ok');assert.equal(r.hp,adamHP);
    return {uid,a,state,num:r.me};
  }
  const x=await player('adam_alpha',11),y=await player('adam_beta',21);
  await as(x.uid,'anon');await assert.rejects(call('adam_watch',x.a),/permission denied/);
  await as(x.uid);
  for(const name of ['world','players','prizes','scores'])await assert.rejects(scalar('select count(*) as res from sw_internal.adam_'+name),/permission denied/);
  await result('adam_sync',{...x.a,pageId:y.a.pageId},'denied');
  await result('adam_join',{...x.a,pose:[9999,264,1,1,0]},'invalid');
  await result('rename',{pageId:x.a.pageId,nickname:'龍騎士'},'ok');
  const packet=(who,seq,damage,cycle=1)=>({...who.a,seq,damage,cycle});
  await result('adam_sync',packet(x,1,adamHP+1),'invalid');
  await result('adam_sync',{...packet(x,1,1),visit:y.a.visit},'expired');
  async function tick(who,seq,damage,cycle=1){
    await db.exec('reset role;update sw_internal.adam_players set seen=seen-150;');
    await as(who.uid);
    const r=await call('adam_sync',packet(who,seq,damage,cycle));
    assert.equal(r.result,'ok');assert.equal(r.seq,seq);
    assert.ok(!JSON.stringify(r).includes(who.uid));
    return r;
  }
  let r=await tick(x,1,125);
  assert.deepEqual(r.people.map(o=>o[0]),[x.num,y.num]);
  assert.equal(r.hp,adamHP-125);
  assert.deepEqual(r.names,{[x.num]:'龍騎士'});
  assert.equal((await tick(x,1,125)).hp,r.hp);
  assert.equal((await tick(y,1,100)).hp,adamHP-225);
  r=await tick(y,2,adamHP);
  assert.equal(r.hp,0);assert.equal(r.until-r.last,adamWait);assert.equal(r.killer,y.num);
  assert.deepEqual(r.board,[[y.num,adamHP-125],[x.num,125]]);
  assert.deepEqual(r.prize,[1,y.state.hero.id,1,true,adamHP-125]);
  const late=await tick(x,2,adamHP);
  assert.equal(late.killer,y.num);assert.equal(late.until,r.until);
  assert.deepEqual(late.prize,[1,x.state.hero.id,2,false,125]);
  await result('adam_leave',x.a,'ok');
  await result('adam_sync',packet(x,3,100),'expired');
  const watch=await call('adam_watch',x.a);
  assert.deepEqual(watch.prize,late.prize);assert.deepEqual(watch.names,{[x.num]:'龍騎士'});
  x.state.elevator.adamReceipt=1;
  await result('save',{uid:x.uid,revision:1,operation:randomUUID(),data:JSON.stringify({version:25,state:x.state})},'ok');
  assert.equal((await call('adam_watch',x.a)).prize,null);
  await db.exec('reset role;update sw_internal.adam_world set revive=revive-600001;');
  r=await tick(y,3,adamHP);
  assert.equal(r.cycle,2);assert.equal(r.hp,adamHP);assert.equal(r.killer,null);assert.equal(r.first,y.num);
  assert.equal((await tick(y,4,adamHP)).hp,adamHP);
  assert.equal((await tick(y,5,900000,2)).hp,adamHP-900000);
  await db.exec('reset role;update sw_internal.adam_world set last_ms=last_ms-61000;');
  await as(x.uid);
  assert.ok((await call('adam_watch',x.a)).hp>=adamHP-895000);
  // 上一輪尚未核銷的獎勵不會誤用第二輪傷害。
  await as(y.uid);
  assert.deepEqual((await call('adam_watch',y.a)).prize,[1,y.state.hero.id,1,true,adamHP-125]);
  // 每一階段的招式、前搖和後搖對照遊戲資料，避免資料庫與畫面分歧。
  await db.exec('reset role');
  for(const hp of [adamHP,220000000,150000000,110000000,50000000,20000000]){
    for(let i=0;i<6;i++){
      const c=adamCast(hp,i,1030,900,372,1510);
      await db.query('update sw_internal.adam_world set active=true,hp=$1,stage=$2,turn=$3,combat=2300,due=2300,stamp=500,move=null',[hp,c.stage,i]);
      const a=await scalar('select to_jsonb(sw_internal.adam_advance(w,500,900,100)) as res from sw_internal.adam_world w');
      assert.equal(a.move[5]-a.move[0],Math.round(c.wind*1000));
      assert.equal(a.due-a.move[5],adamRecovery(hp)*1000);
      assert.equal(a.move[6],c.index===1);
    }
  }
  console.log('全服亞當 · 跨樓共鬥、重試、尾刀、收據、重生與五階招式通過');
}
