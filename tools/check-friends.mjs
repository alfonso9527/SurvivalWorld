import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { horizonTrial } from '../src/horizon-trial.js';
import { changeLodging } from '../src/lodging.js';

export async function checkFriends({db,create,as,scalar,result}){
  const pose=[75,264,1,1,0];
  async function rpc(p,action,extra={},want='ok'){
    await as(p.uid);
    const data=await scalar('select public.sw_friends($1,$2) as res',[action,JSON.stringify({pageId:p.pageId,...extra})]);
    assert.equal(data.result,want,action+' '+JSON.stringify(data).slice(0,110));return data;
  }
  async function add(name){
    await db.exec('reset role');
    const code=await scalar('select sw_internal.issue(null,false) as res');
    const uid=await scalar("select sw_internal.reserve($1,'friends_test') as res",[code]);
    await create(uid,name,'星辰');await as(uid);
    const pageId=randomUUID();
    await result('claim',{pageId},'ok');
    const s=horizonTrial();
    for(const cmd of ['open-1','move-2-0'])assert.ok(changeLodging(s,cmd,()=>true));
    await result('save',{uid,revision:0,operation:randomUUID(),data:JSON.stringify({version:25,state:s})},'ok');
    const {me}=await rpc({uid,pageId},'list',{pose});
    return {uid,pageId,id:me};
  }
  const a=await add('friends_a'),b=await add('friends_b'),c=await add('friends_c');
  await as(a.uid,'anon');await assert.rejects(scalar("select public.sw_friends('list','{}') as res"),/permission denied/);
  await as(a.uid);await assert.rejects(scalar('select count(*) as res from sw_internal.friend_messages'),/permission denied/);
  await rpc(a,'list',{pageId:randomUUID()},'denied');
  await rpc(a,'request',{id:a.id},'missing');
  await rpc(a,'request',{id:b.id});
  const entry=(await rpc(b,'list',{pose})).people[0];
  assert.equal(entry.status,'incoming');assert.equal(entry.id,a.id);
  const toB={pair:entry.pair,id:b.id},toA={...toB,id:a.id};
  await rpc(a,'accept',toB,'denied');await rpc(a,'visit',toB,'denied');
  await rpc(a,'thread',toB,'denied');await rpc(b,'accept',toA);
  await rpc(c,'thread',toB,'missing');await rpc(c,'visit',toA,'missing');
  async function coop(p,action,extra={},want='ok'){
    await as(p.uid);
    const data=await scalar('select public.sw_coop($1,$2) as res',[action,JSON.stringify({pageId:p.pageId,...extra})]);
    assert.equal(data.result,want,action+': '+JSON.stringify(data).slice(0,90));return data;
  }
  const partyHost=await coop(a,'open'),owner={ticket:partyHost.ticket};
  await coop(c,'join',toA,'closed');
  assert.deepEqual((await coop(b,'list')).worlds,[a.id]);
  const entered=await coop(b,'join',toA),guest={ticket:entered.ticket};
  const roster=(await coop(a,'tick',owner)).roster;
  assert.equal(roster[0].init.hero.rank,horizonTrial().hero.rank);
  assert.equal(roster[0].init.home,undefined);
  const canSend=async(p,type)=>{
    await as(p.uid);return scalar("select sw_internal.coop_wire($1,true) as res",['sw-coop:'+guest.ticket+':'+type]);
  };
  assert.equal(await canSend(b,'keys'),true);assert.equal(await canSend(b,'view'),false);
  assert.equal(await canSend(c,'view'),false);assert.equal(await canSend(a,'view'),true);
  await coop(c,'tick',guest,'closed');await coop(b,'tick',{...guest,pageId:randomUUID()},'denied');
  const report={...guest,avatar:horizonTrial().hero.id,seq:1,goods:{wood:3}};
  await coop(a,'tick',{...owner,reports:[report]});
  await coop(a,'tick',{...owner,reports:[{...report,goods:{wood:9}}]});
  assert.equal((await coop(b,'tick',guest)).receipt.goods.wood,3);
  await coop(a,'tick',{...owner,reports:[{...report,seq:2,goods:{wood:1}}]});
  assert.equal((await coop(b,'tick',guest)).receipt.goods.wood,3);
  await coop(a,'resume',owner);
  await db.exec('reset role');
  const d=await add('friends_d'),e=await add('friends_e'),g=await add('friends_g');
  for(const p of [d,e,g]){
    await rpc(p,'request',{id:a.id});
    const req=(await rpc(a,'list')).people.find(o=>o.id===p.id);
    await rpc(a,'accept',{id:p.id,pair:req.pair});
    await coop(p,'join',{id:a.id,pair:req.pair},p===g?'full':'ok');
  }
  assert.equal((await coop(a,'tick',owner)).roster.length,3);
  await db.exec('reset role');
  await db.query("update sw_internal.coop_seats set seen=now()-interval '30 seconds' where member=$1",[a.id]);
  assert.ok((await coop(b,'tick',guest)).delay>=29);
  await coop(a,'resume',owner);
  await coop(a,'leave',owner,'closed');assert.equal((await coop(b,'tick',guest,'closed')).receipt.goods.wood,3);
  const reopen=await coop(a,'open'),again=await coop(b,'join',toA);
  await db.exec('reset role');
  await db.query("update sw_internal.coop_seats set seen=now()-interval '61 seconds' where member=$1",[a.id]);
  await coop(b,'tick',{ticket:again.ticket},'closed');await coop(a,'resume',{ticket:reopen.ticket},'closed');
  for(const p of [d,e,g]){
    const x=(await rpc(p,'list')).people.find(o=>o.id===a.id);
    await rpc(p,'remove',{pair:x.pair,id:a.id});
  }
  console.log('共闖測試通過，好友入場、分頁、頻道方向、收據防重、主人離開。');
  const message={...toB,text:'你好！<b>私聊</b>',nonce:randomUUID()};
  await rpc(a,'send',message);await rpc(a,'send',message);
  assert.equal((await rpc(b,'list',{pose})).people[0].unread,1);
  const {lines}=await rpc(b,'thread',toA);
  assert.equal(lines.length,1);assert.equal(lines[0][1],false);assert.equal(lines[0][2],message.text);
  assert.equal((await rpc(b,'list',{pose})).people[0].unread,0);
  assert.equal((await rpc(b,'thread',{...toA,after:lines[0][0]})).unchanged,true);
  await rpc(a,'send',{...message,text:' '.repeat(20)},'invalid');
  await rpc(a,'send',{...message,text:'a'.repeat(161)},'invalid');
  const {room,host}=await rpc(a,'visit',{...toB,pose});
  assert.deepEqual(room.closed,['0:1']);assert.deepEqual(room.decks,[1]);assert.equal(host[0],b.id);
  assert.equal(room.items.some(o=>o.type==='radio'),false);
  assert.ok(room.items.some(o=>o.type==='bed'));
  assert.deepEqual(Object.keys(room).sort(),['closed','decks','items','tier']);
  assert.equal((await rpc(b,'list',{pose})).visitors[0][0],a.id);
  await rpc(b,'welcome',{allow:false});await rpc(a,'pulse',{...toB,pose},'closed');
  await rpc(b,'welcome',{allow:true});await rpc(b,'remove',toA);
  await rpc(a,'pulse',{...toB,pose},'missing');
  await rpc(a,'thread',toB,'missing');assert.deepEqual((await rpc(b,'list')).people,[]);
  await db.exec('reset role');
  assert.equal(Number(await scalar('select count(*) as res from sw_internal.friend_messages where pair_id=$1',[entry.pair])),0);
  console.log('好友三帳號測試通過，涵蓋申請、私聊隔離、移除、傳送、私人房間與訪客撤權。');
}
