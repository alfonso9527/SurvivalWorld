import test from 'node:test';
import assert from 'node:assert/strict';
import { BASE, STEP, floorState } from '../src/data.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';
import { step } from '../src/game.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { plazaTrial } from '../src/haven-trial.js';
import { exchangeFloor } from '../src/floor-log.js';
import { guildTarget, useGuild } from '../src/guild.js';
import { guildDesk, guildStairs } from '../src/guild-data.js';
import { portGate, portBots, portPosition, portGates, portStart, portPads, atPort } from '../src/plaza-data.js';
import { portReady, portQuote, portMaximum, portMember, portSpares, portStock, settlePort, validPort } from '../src/plaza-trade.js';
import { portConversation } from '../src/plaza-chat.js';
import { raidStats, raidPools, raidSets } from '../src/raid-gear.js';
import { saveGear, capacity, stored } from '../src/workshop.js';

const memory=()=>{const mem=trialStore();return storage(()=>mem,assert.fail);};
function reload(s) {
  const db=memory();
  assert.ok(db.write(s));
  const next=db.read();
  assert.deepEqual(next,s);
  return next;
}
function tick(s,n,input={}) {
  for(let i=0;i<n;i++) step(s,input,STEP,()=>{},()=>.24);
}
const buy=(s,n=1)=>portQuote(s,'walk0','chat','buy',n);
test('三樓副本入口不變，往返四樓和中途存檔都能接續',()=>{
  let s=plazaTrial(true);
  s.hero.x=guildDesk;assert.ok(guildTarget(s).raid);
  s.hero.x=guildStairs[2].foot;
  tick(s,1,{door:true});tick(s,14);assert.equal(portReady(s),false);
  s=reload(s);tick(s,150);assert.ok(portReady(s));assert.equal(s.hero.x,portGate);
  assert.equal(s.elevator.guildChat,true);
  tick(s,1,{door:true});assert.equal(atPort(s.hero),false);
  s=reload(s);tick(s,150);assert.equal(s.hero.guild.level,3);assert.equal(s.floor.n,11);
});
test('四樓星軌走完五區回到迎星廣場，攤主只能就近交易',()=>{
  const s=plazaTrial(),p=s.hero;
  assert.equal(portGates.length,5);assert.equal(portBots.length,10);
  for(const [i,gate] of portGates.entries()) {
    const id='shop'+i;
    assert.equal(portQuote(s,id,'chat','buy'),null);
    assert.equal(portQuote(s,id,'street','buy'),null);
    p.x=portMember(id).x;
    assert.equal(guildTarget(s).person,id);
    let event;
    step(s,{door:true},STEP,(k,v)=>{event=[k,v];});
    assert.deepEqual(event,['portTrade',id]);
    const order=portQuote(s,id,'street','buy');
    assert.ok(order);
    p.x=gate.x;assert.ok(settlePort(s,order,assert.fail).error);
    assert.ok(useGuild(s,()=>{}));assert.equal(p.x,portStart(gate.to)+110);
    assert.ok(portReady(s));reload(s);
  }
  assert.equal(p.x,portGate+110);
});
test('地面人機會巡走，天橋可落腳、當面交易並往下跳',()=>{
  const s=plazaTrial(),p=s.hero;
  for(const o of portBots) {
    const a=portPosition(o,0),b=portPosition(o,2);
    assert.notEqual(a.x,b.x);
    p.x=portPosition(o,s.floor.elapsed).x;p.y=BASE;
    if(o.h) {
      assert.notEqual(guildTarget(s)?.person,o.id);
      p.y=BASE-o.h-2;p.grounded=false;p.vy=10;
      tick(s,9);
      assert.equal(p.y,BASE-o.h);assert.ok(p.grounded);
    }
    assert.equal(guildTarget(s).person,o.id);
    assert.ok(portQuote(s,o.id,'street','buy'));
    if(o.h) {tick(s,1,{down:true});tick(s,58);assert.equal(p.y,BASE);}
  }
  assert.equal(portPads.length,20);
});
test('人機主動聊天，依照買賣、指定對象與追問給出相符的詢價，不直接動用物資',()=>{
  const s=plazaTrial(),copy=structuredClone(s),chat=portConversation(s),names=new Set();
  for(let i=0;i<60;i++) names.add(chat.ambient().who.name);
  assert.equal(names.size,10);
  for(const [text,key,op,qty] of [['收木材 2','wood','buy',2],['還有 3 個嗎','wood','buy',3],
    ['賣晶石 1','gem','sell',1],['有人賣藥草嗎','herb','buy',1],['換零件','gear','swap',1]]) {
    const a=chat.reply(text);
    assert.deepEqual([a.who.goods,a.op,a.qty],[key,op,qty]);
    assert.ok(portQuote(s,a.who.id,'chat',a.op,a.qty));
  }
  assert.equal(chat.reply('@小燼 你好').who.name,'小燼');
  assert.equal(chat.reply('換裝備').op,'suit');
  assert.match(chat.reply('收木材 99').text,/1～12/);
  assert.deepEqual(s,copy);
});
test('聊天買賣及以物易物，按實際數量結算，舊報價無法重送或改價',()=>{
  const s=plazaTrial(),db=memory(),q=buy(s,2);
  assert.ok(settlePort(s,{...q,pay:0},assert.fail).error);
  assert.ok(settlePort(s,q,db.write).message);
  assert.deepEqual([s.home.wood,s.hero.wood,s.home.elevatorCoins],[4,2,116]);
  assert.ok(settlePort(s,q,assert.fail).error);
  for(const [id,op] of [['walk3','sell'],['walk1','swap']]) {
    assert.ok(settlePort(s,portQuote(s,id,'chat',op),db.write).message);
  }
  assert.deepEqual([s.home.elevatorCoins,s.home.gem,s.home.wood,s.home.gear],[119,1,2,6]);
  assert.deepEqual(db.read(),s);
});
test('資源不足、背包滿、超量、離場、換人、換樓及存檔失敗均保留原狀',()=>{
  for(const modify of [s=>s.home.elevatorCoins=1,s=>s.hero.wood=Number.MAX_SAFE_INTEGER-1,
    s=>s.hero.guild.level=3,s=>s.hero.id++,s=>s.floor.n=21,s=>s.dead=true,s=>s.hero.guild.to=3]) {
    const s=plazaTrial(),q=buy(s,2);
    modify(s);
    const copy=structuredClone(s);
    assert.ok(settlePort(s,q,assert.fail).error);
    assert.deepEqual(s,copy);
  }
  const s=plazaTrial(),copy=structuredClone(s);
  for(const n of [0,1.2,13,-1,Infinity,NaN]) assert.equal(buy(s,n),null);
  assert.ok(settlePort(s,buy(s),()=>false).error);
  assert.deepEqual(s,copy);
  s.home.elevatorCoins=0;
  assert.match(buy(s).reason,/不足/);
});
test('同一座安全層的庫存不因讀檔及離站重置，額滿會改找其他賣家',()=>{
  let s=plazaTrial();
  assert.equal(s.floor.market,undefined);
  assert.ok(settlePort(s,buy(s,12),memory().write).message);
  s=reload(s);
  assert.ok(buy(s).reason);assert.notEqual(portConversation(s).reply('收木材').who.id,'walk0');
  delete s.hero.guild;s.hero.x=140;
  s.floor=exchangeFloor(s,floorState(12,()=>.31),[]);
  assert.equal(portStock(s.floor,'walk0','buy'),12);
  s=reload(s);
  s.floor=exchangeFloor(s,null,[],11);
  assert.equal(portStock(s.floor,'walk0','buy'),0);
  reload(s);
});
test('拒絕虛構商家、額度、跨場景市集紀錄，舊版未成交的樓層照常載入',()=>{
  const s=plazaTrial(),f=s.floor;
  assert.ok(validPort(f));reload(s);
  for(const used of [{'x-buy':1},{'walk0-buy':13},{'walk0-buy':1.5},{'walk0-buy':-1},{'walk0-fake':1},[]]) {
    f.market={rev:1,used};assert.equal(validPort(f),false);
  }
  f.market={used:{'walk0-buy':1},rev:2};assert.equal(validPort(f),false);
  f.market.rev=1;assert.ok(validPort(f));
  assert.equal(validPort({...floorState(12,()=>.31),market:f.market}),false);
});
test('未穿戴的副本裝只換同階同部位，每人每層一次，失敗時不覆蓋裝備',()=>{
  const s=plazaTrial(),db=memory();
  assert.ok(saveGear(s,'r9fangweapon',false,db.write));
  const q=(a,b)=>portQuote(s,'walk0','chat','suit',1,a,b);
  assert.equal(portSpares(s.hero).length,3);
  for(const [a,b] of [['r9fangweapon','r9galeweapon'],['r9heartbody','r0fangbody'],['r9heartbody','r9fangfeet']]) assert.equal(q(a,b),null);
  const offer=q('r9heartbody','r9fangbody'),before=structuredClone(s);
  assert.ok(settlePort(s,offer,()=>false).error);assert.deepEqual(s,before);
  assert.ok(settlePort(s,offer,db.write).message);
  assert.deepEqual(s.hero.raidGear,{owned:['r9fangweapon','r9fangbody'],wear:{weapon:'r9fangweapon'}});
  assert.ok(q('r9fangbody','r9heartbody').reason);assert.deepEqual(db.read(),s);
});
test('0 階 1 級請神使可穿脫所有階級和六個部位，原套裝效果與讀檔一致',()=>{
  for(const items of raidPools) {
    const s=plazaTrial(),db=memory(),gear=items.filter(o=>o.set==='fang');
    const god=structuredClone(s.hero.divine);
    s.hero.raidGear={owned:gear.map(o=>o.id),wear:{}};
    for(const {id} of gear) assert.ok(saveGear(s,id,false,db.write));
    const p=db.read().hero;
    assert.equal(p.rank,1);assert.deepEqual(p.divine,god);
    assert.equal(raidStats(p).power,gear.reduce((n,o)=>n+o.power,raidSets.fang.steps[2]));
    assert.equal(raidStats(p).counts.fang,6);
    for(const {id} of gear) assert.ok(saveGear(s,id,false,db.write));
    assert.equal(raidStats(db.read().hero).power,0);
  }
});
test('第十層任務交件、筆記和操作回顧都預告星港交易與請神使跨階穿裝',()=>{
  const s=plazaTrial(true),copy=structuredClone(s),steps=floorCourses[9].steps;
  for(const text of [errandStories[10].end,steps.find(o=>o.id==='guild').text,noteAction(s,steps.find(o=>o.id==='haven')).line]) {
    assert.match(text,/四樓星港市集/);assert.match(text,/聊天大廳/);assert.match(text,/請神使.+0～9 階/);
  }
  assert.deepEqual(s,copy);
});

test('星港滿倉仍能買入隨身物資，重讀保留原倉庫與數量',()=>{
  const s=plazaTrial(),db=memory();
  s.home.wood=(capacity(s.home)-stored(s.home)+1)*99;
  const wood=s.home.wood;
  assert.equal(stored(s.home),capacity(s.home));
  const ticket=buy(s,3);
  assert.equal(ticket.reason,'');
  assert.match(settlePort(s,ticket,db.write).message,/隨身背包/);
  assert.equal(s.hero.wood,3);assert.equal(s.home.wood,wood);
  assert.equal(s.home.elevatorCoins,114);assert.deepEqual(db.read(),s);
});

test('星港最多只填可成交數量，依餘額、庫存及每人剩餘額度決定',()=>{
  const s=plazaTrial(),max=op=>portMaximum(s,'walk0','chat',op);
  s.home.elevatorCoins=9;
  const before=structuredClone(s);
  assert.equal(max('buy'),4);assert.equal(max('sell'),s.home.wood);assert.equal(max('swap'),s.home.herb);
  assert.deepEqual(s,before);
  s.home.elevatorCoins=1000;
  assert.equal(max('buy'),12);
  assert.ok(settlePort(s,buy(s,11),()=>true).message);
  assert.equal(max('buy'),1);
  assert.ok(settlePort(s,buy(s),()=>true).message);assert.equal(max('buy'),0);
});
