import test from 'node:test';
import assert from 'node:assert/strict';
import { metroTrial } from '../src/metro-trial.js';
import { metroZone, metroBoss, metroClock, validMetro, metroLeave } from '../src/metro.js';
import { metroFinish, metroCredit, metroTick } from '../src/metro-combat.js';
import { callChance, commandSouls } from '../src/legion.js';
import { connectAdam } from '../src/world-adam.js';
import { adamHP, adamId, adamWait } from '../src/adam-data.js';
import { step } from '../src/game.js';

const quiet=()=>{};
const trial=mode=>metroTrial(new URLSearchParams({mode,job:'reaper',march:'small'}));
const respond=(extra={})=>({result:'ok',seq:0,now:1234000,cycle:4,hp:adamHP,last:0,until:0,
  board:[],me:1234,people:[],x:1030,combat:0,rate:100,active:false,...extra});
async function sync(link){
  link.refresh();link.tick();
  await new Promise(resolve=>setImmediate(resolve));
}

test('共同討伐只傳扣血量，逾時重送同一包，收到尾刀裁決才結算一次',async()=>{
  const s=trial('last'),p=s.hero,b=s.elevator.metropolis,z=metroZone(s.floor),sent=[];
  const dead=respond({seq:1,hp:0,last:1234000,until:1234000+adamWait,killer:1234,first:1234,
    board:[[1234,adamHP]],prize:[4,p.id,1,true]});
  const link=connectAdam(s,{save:async()=>true,async request(name,args){
    if(name==='adam_join')return respond();
    sent.push(structuredClone(args));
    if(sent.length===1)throw Error('測試回覆遺失');
    return {...dead,seq:args.seq};
  }},quiet);
  await sync(link);assert.equal(b.hp,adamHP);assert.deepEqual(b.bots,[0,0,0]);
  const m=metroBoss(z);m.hp=0;metroFinish(s,m,quiet);
  assert.equal(m.hp,adamHP);assert.equal(p.kills,0);assert.equal(b.until,0);
  await sync(link);assert.equal(link.ready(z),false);
  await sync(link);assert.deepEqual(sent[0],sent[1]);assert.equal(sent[0].damage,adamHP);
  assert.equal(metroBoss(z),undefined);assert.equal(p.kills,1);assert.equal(p.legion.souls[0].d.id,adamId);
  assert.equal(callChance(p,p.legion.souls[0]),1);
  const amount=s.home.elevatorCoins;
  await sync(link);assert.equal(s.home.elevatorCoins,amount);assert.equal(s.elevator.adamReceipt,4);
  assert.equal(p.kills,1);assert.ok(validMetro(s));
  metroClock(b,Number.MAX_SAFE_INTEGER);assert.equal(b.hp,0);
});

test('其他旅人尾刀不留亞當殘魂，新輪次只依伺服器重生',async()=>{
  const s=trial('boss'),p=s.hero,z=metroZone(s.floor),b=s.elevator.metropolis;
  const frames=[respond({hp:1000}),respond({seq:1,killer:2222,hp:0,until:1234000+adamWait,
    last:1234000,prize:[4,p.id,2,false],board:[[2222,adamHP-500],[1234,500]]}),respond({cycle:5,seq:2})];
  const link=connectAdam(s,{save:async()=>true,request:async()=>frames.shift()},quiet);
  await sync(link);metroBoss(z).hp-=500;metroCredit(s,quiet);await sync(link);
  assert.equal(p.legion.souls.length,0);assert.equal(p.kills,0);assert.equal(s.home.elevatorCoins,200);
  metroTick(s,.1,quiet,quiet,Number.MAX_SAFE_INTEGER);assert.equal(metroBoss(z),undefined);
  await sync(link);assert.equal(metroBoss(z).hp,adamHP);assert.equal(b.cycle,5);assert.ok(validMetro(s));
});

test('離場丟棄舊回覆，取得正式戰況前仍可用信標撤回',async()=>{
  const s=trial('boss');let done;
  const link=connectAdam(s,{save:async()=>true,request:name=>name==='adam_join'?new Promise(resolve=>done=resolve):Promise.resolve(respond())},quiet);
  await sync(link);
  step(s,{next:true},.05);for(let i=0;i<162;i++)step(s,{},.05);
  assert.equal(metroZone(s.floor),null);link.tick();
  done(respond({hp:100}));await new Promise(resolve=>setImmediate(resolve));
  assert.equal(s.elevator.metropolis.hp,adamHP);assert.ok(validMetro(s));
});

test('舊版合法殘魂可在原期限內呼喊，舊個人血量與冷卻不改寫全服',async()=>{
  const s=trial('call'),b=s.elevator.metropolis;
  const link=connectAdam(s,{save:async()=>true,request:async()=>respond({now:b.last+20})},quiet);
  await sync(link);assert.equal(b.hp,adamHP);assert.equal(b.until,0);
  assert.equal(s.hero.legion.souls[0].d.id,adamId);metroLeave(s);
  assert.equal(s.hero.legion.souls.length,0);
});

test('亞當全服跨輪補領按當時傷害逐點給經驗，存檔重試不重複結算',async()=>{
  const s=trial('boss'),p=s.hero,xp=p.xp,logs=[];
  const data=respond({cycle:7,board:[[1234,12]],prize:[6,p.id,2,false,5000000]});
  let saves=0;
  const link=connectAdam(s,{save:async()=>++saves!==2,request:async()=>data},(_,msg)=>logs.push(msg));
  await sync(link);await sync(link);
  assert.equal(saves,3);
  assert.equal(p.xp-xp,5000000);assert.equal(s.elevator.adamReceipt,6);
  assert.equal(s.home.elevatorCoins,200);assert.equal(p.kills,0);
  assert.ok(logs.some(msg=>msg.includes('5,000,000 EXP')));
});
test('錯誤角色、零傷害與缺少上一輪傷害的回覆不核銷、不冒領',async()=>{
  const s=trial('boss'),p=s.hero,xp=p.xp;
  for(const prize of [[4,p.id+1,1,true,5],[4,p.id,1,true,0],[3,p.id,1,true]]){
    const link=connectAdam(s,{save:async()=>true,request:async()=>respond({prize,board:[[1234,999]]})},quiet);
    await sync(link);
  }
  assert.equal(p.xp,xp);assert.equal(s.elevator.adamReceipt,undefined);
  assert.equal(s.home.elevatorCoins??0,0);
});

test('共鬥按伺服器收據的個人傷害結算，重送及換榜不覆蓋殘魂',async()=>{
  const s=trial('boss'),p=s.hero;
  const result=respond({hp:0,until:1234000+adamWait,last:1234000,killer:1234,
    board:[[4321,adamHP*.75]],prize:[4,p.id,2,true,adamHP*.25]});
  const link=connectAdam(s,{save:async()=>true,request:async()=>result},quiet);
  await sync(link);
  const v=p.legion.souls[0];
  assert.equal(callChance(p,v),.25);
  assert.match(commandSouls(s,v.id,false,()=>.25),/未回應/);
  result.board=[[1234,adamHP]];await sync(link);
  assert.equal(callChance(p,v),.25);assert.equal(v.tries,1);
  assert.match(commandSouls(s,v.id,false,()=>.24999),/臣服 1/);
});
test('舊版共鬥殘魂按同輪旅人編號取回貢獻，不採本機角色序號',async()=>{
  const s=trial('call'),p=s.hero,b=s.elevator.metropolis,v=p.legion.souls[0];
  delete v.adamContribution;
  Object.assign(b,{online:true,cycle:4,score:{p1:adamHP}});
  const data=respond({hp:0,until:1234000+adamWait,last:1234000,killer:1234,
    board:[[p.id,adamHP*.7],[1234,adamHP*.3]]});
  const link=connectAdam(s,{save:async()=>true,request:async()=>data},quiet);
  await sync(link);
  assert.equal(p.legion.souls[0],v);assert.equal(callChance(p,v),.3);
});
