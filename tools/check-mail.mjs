import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { start } from '../src/game.js';
import { storage } from '../src/save.js';
import { mailCatalog } from '../src/mail-catalog.js';
import { mailCandidate } from '../src/mail-delivery.js';
import { bazaarTrial } from '../src/haven-trial.js';

export async function checkMail({db,call,create,as,scalar,result}){
  const fixture=async(name,manager=false)=>{
    await db.exec('reset role');
    const code=await scalar('select sw_internal.issue(null,$1) as res',[manager]);
    const uid=await scalar("select sw_internal.reserve($1,'mail_checks') as res",[code]);
    await create(uid,name);await as(uid);
    const pageId=randomUUID();
    await result('claim',{pageId},'ok');
    return {uid,pageId};
  };
  const sender=await fixture('mail_staff',true),p=await fixture('mail_hero'),q=await fixture('mail_other'),r=await fixture('mail_spare');
  const rpc=async(who,act,args={})=>{await as(who.uid);return call('mail_'+act,{pageId:who.pageId,...args});};
  const send=(gifts,to=[p.uid],operation=randomUUID())=>rpc(sender,'send',{operation,to,title:'測試獎勵',body:'好好活下去',gifts});
  const first=async who=>(await rpc(who,'list')).letters[0];
  const save=async(who,s,revision=0)=>{
    await as(who.uid);
    await result('save',{uid:who.uid,revision,operation:randomUUID(),data:JSON.stringify({version:25,state:s})},'ok');
  };
  const plan=async(who,id)=>{
    await as(who.uid);
    const {data,revision}=await call('load',{uid:who.uid});
    const v=await rpc(who,'preview',{id,revision});
    assert.equal(v.result,'ok');
    return {id,revision,operation:randomUUID(),data:mailCandidate(data,v.patch)};
  };
  await as(q.uid,'anon');await assert.rejects(call('mail_list',q),/permission denied/);
  await as(q.uid);await assert.rejects(db.query('select * from sw_internal.mail_inbox'),/permission denied/);
  for(const act of ['send','history','people'])await assert.rejects(rpc(q,act,{manager:true}),/manager_only/);
  const {people}=await rpc(sender,'people');
  assert.ok(people.some(t=>t.uid===sender.uid && t.manager));
  assert.ok(people.some(t=>t.uid===p.uid && !t.manager));
  assert.equal((await rpc(sender,'send',{pageId:randomUUID()})).result,'denied');
  for(const gifts of [{coins:-1},{coins:0},{coins:1.1},{coins:'9'},{p00:2},{notAnItem:1},{coins:1000000}]){
    assert.equal((await send(gifts)).result,'invalid');
  }
  assert.equal((await send({wood:1},[p.uid,p.uid])).result,'roster');
  assert.equal((await send({wood:1},[p.uid,randomUUID()])).result,'roster');
  assert.equal((await rpc(p,'list')).letters.length,0);
  const op=randomUUID(),to=[p.uid,q.uid],gifts={coins:500,wood:10,p03:1,w5:1,blade:1,r9fangweapon:1,reviveCards:3,
    mountCards:2,carrot:2,raw:1,'suit-fox':1,'deluxe-reef':1,seal220131:1,dust:2,'sample-flood':3,antidotes:1};
  assert.equal((await send(gifts,to,op)).count,2);
  assert.ok((await send(gifts,to,op)).again);
  assert.equal((await send({wood:7},to,op)).result,'conflict');
  const letter=await first(p);
  assert.equal((await rpc(r,'list',{uid:p.uid})).letters.length,0);
  assert.equal((await rpc(q,'read',{id:letter.id})).result,'missing');
  assert.equal((await rpc(r,'take',{id:letter.id})).result,'missing');
  assert.equal((await rpc(p,'read',{id:letter.id})).unread,0);
  assert.equal((await rpc(q,'status')).unread,1);
  assert.equal((await rpc(p,'preview',{id:letter.id,revision:0})).result,'new');
  const state=start(Math.random,true);await save(p,state);
  const draft=await plan(p,letter.id);
  const altered=JSON.parse(draft.data);altered.state.home.elevatorCoins++;
  assert.equal((await rpc(p,'take',{...draft,data:JSON.stringify(altered)})).result,'invalid');
  assert.equal((await rpc(p,'take',{...draft,revision:0})).result,'conflict');
  assert.equal((await rpc(p,'take',draft)).revision,2);
  assert.equal((await rpc(p,'take',draft)).revision,2);
  assert.equal((await rpc(p,'take',{...draft,operation:randomUUID()})).result,'taken');
  const raw=(await call('load',{uid:p.uid})).data;
  const loaded=storage(()=>({getItem:()=>raw}),assert.fail).read();
  assert.equal(loaded.home.elevatorCoins,(state.home.elevatorCoins??0)+500);
  assert.equal(loaded.hero.wood,state.hero.wood+10);
  assert.equal(loaded.hero.partners.mounts.w5.hp,1);
  assert.ok(loaded.hero.raidGear.owned.includes('r9fangweapon'));
  assert.ok(loaded.elevator.interior.plans.includes('deluxe-reef'));
  assert.equal(loaded.hero.parcels.stove,1);
  assert.equal(loaded.hero.reviveCards,3);
  assert.equal(loaded.hero.sigils.items[0].level,3);
  assert.equal(loaded.hero.cargo.carrot[5],2);
  assert.equal((await rpc(p,'status')).waiting,0);
  const history=(await rpc(sender,'history')).letters[0];
  assert.equal(history.claimed,1);assert.deepEqual(history.accounts,['mail_hero','mail_other']);
  assert.equal((await rpc(q,'status')).waiting,1);
  await send({w5:1,coins:10,incense:99});
  const mixed=await first(p),partial=await plan(p,mixed.id);
  assert.deepEqual((await rpc(p,'take',partial)).pending,{w5:1,incense:99});
  assert.equal((await rpc(p,'preview',{id:mixed.id,revision:3})).result,'full');
  assert.equal((await send({},[q.uid])).result,'ok');
  assert.equal((await rpc(q,'list',{filter:'waiting'})).letters.length,1);
  await save(r,bazaarTrial());
  const rest={food:12,burgerCase:2,propwasher:3,tickets:4,raidCards:2,passes:1,crystals:2,cards:1,research:6,kits:1,'wall-mill':1,'decor-orbit':1};
  await send(rest,[r.uid]);
  const other=await plan(r,(await first(r)).id);
  assert.deepEqual((await rpc(r,'take',other)).pending,{});
  assert.equal(JSON.parse(other.data).state.hero.parcels.washer,3);
  await db.exec('reset role');
  const rows=(await db.query('select id,kind,maximum from sw_internal.mail_stock')).rows;
  assert.equal(rows.length,mailCatalog().size);
  for(const a of rows){
    const m=mailCatalog().get(a.id);assert.ok(m,a.id);assert.equal(a.kind,m.kind);assert.equal(a.maximum,m.max);
  }
  await db.query('update sw_internal.players set enabled=false where uid=$1',[q.uid]);
  assert.equal((await send({coins:1},to)).result,'roster');
  assert.equal((await rpc(q,'list')).result,'denied');
  await db.exec('reset role');
  await db.query('delete from auth.users where id=$1',[q.uid]);
  assert.equal(await scalar('select count(*)::int as res from sw_internal.mail_inbox where uid=$1',[q.uid]),0);
  console.log('禮物信件通過，涵蓋目錄、權限、多人寄送、停權、跨帳號隔離、舊版衝突、領取重試、部分領取及刪帳。');
}
