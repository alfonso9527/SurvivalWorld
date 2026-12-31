import test from 'node:test';
import assert from 'node:assert/strict';
import { GATE, STEP, BASE } from '../src/data.js';
import { step, successor } from '../src/game.js';
import { fieldTrial } from '../src/disaster-trial.js';
import { storage } from '../src/save.js';
import { trialStore } from '../src/contract-trial.js';
import { guildTarget } from '../src/guild.js';
import { floorCourses } from '../src/course-data.js';
import { errandStories } from '../src/errand-data.js';
import { noteAction } from '../src/quest-notes.js';
import { graveHall } from '../src/reaper-ui.js';
import { adamRateText } from '../src/adam-data.js';
import { adamCountdown } from '../src/metro-ui.js';
import { metroTrial, metroJobs } from '../src/metro-trial.js';
import { metroZone, metroBoss, metroClock, metroDiscovery, metroRoute, metroNames, metroRecall, metroBeacon, metroRanking, validMetro } from '../src/metro.js';
import { promotionTrial } from '../src/promotion-trial.js';
import { needed, xpGain } from '../src/workshop.js';
import { metroTick, metroCredit, metroFinish, metroReward } from '../src/metro-combat.js';
import { adamHP, adamMoves, adamId, adamSpec, adamCast, adamHits, adamDamage, adamWait, autoPact } from '../src/adam-data.js';
import { adamSpirit } from '../src/adam-spirit.js';
import { keepSoul, commandSouls, callChance, legionOrder, validLegion, soulLoad } from '../src/legion.js';
import { readReaper } from '../src/legion-battle.js';
import { soulWeight } from '../src/soul-index.js';

const quiet=()=>{};
const demo=(mode,params)=>metroTrial(new URLSearchParams({mode,...params}));
function reload(s) {
  const mem=trialStore(),db=storage(()=>mem,assert.fail);
  assert.ok(db.write(s));
  const saved=db.read();
  assert.deepEqual(saved,JSON.parse(JSON.stringify(s)));
  return saved;
}
function cross(s,back=false) {
  s.hero.x=back?420:metroZone(s.floor).right-42;
  step(s,{door:true},STEP);
}
test('未踏出艙門不能靠電梯到站紀錄開門，座標和角色路線分開',()=>{
  const s=demo('gate'),a=fieldTrial('outbreak',17,0);
  assert.ok(guildTarget(s).metro);
  delete s.elevator.metropolis;
  assert.equal(metroRoute(s,0),false);
  a.floor.started=true;a.hero.x=GATE;
  metroDiscovery(a,quiet);assert.ok(!a.elevator.metropolis);
  a.hero.x+=20;metroDiscovery(a,quiet);
  s.elevator.metropolis=a.elevator.metropolis;
  assert.equal(metroRoute(s,1),false);assert.ok(metroRoute(s,0));
  assert.equal(metroRoute(s,10),false);reload(s);
});
test('營地、九環與病毒原點實際通行，每一區都能讀回，往回走不抹去進度',()=>{
  let s=demo('city'),hp=0;
  for(let i=0;i<=10;i++) {
    if(i) cross(s);
    const z=metroZone(s.floor);
    assert.equal(z.name,metroNames[i]);assert.equal(s.hero.metroChart,i);
    assert.equal(metroBeacon(z),3+i*.5);
    if(i) {assert.ok(z.enemies[0].hp>hp);hp=z.enemies[0].hp;}
    else assert.equal(z.enemies.length,0);
    s=reload(s);
  }
  cross(s,true);assert.equal(metroZone(s.floor).sector,9);
  assert.equal(s.hero.metroChart,10);
  step(s,{next:true},STEP);assert.ok(metroZone(s.floor).signal);
  step(s,{next:true},STEP);assert.equal(metroZone(s.floor).signal,0);
});
test('信標引導受傷中斷，完成後回到同層電梯，無法從艙內直接跳區',()=>{
  const s=demo('city',{job:'blade'}),f=s.floor;
  cross(s);const z=metroZone(f),m=z.enemies[0];
  m.x=s.hero.x;m.wind=.001;m.attack=130;
  metroRecall(s);step(s,{},STEP);
  assert.equal(z.signal,0);assert.ok(s.hero.hp<s.hero.max);
  metroRecall(s);z.signal=.01;step(s,{},STEP);
  assert.equal(s.floor,f);assert.equal(f.room,-1);assert.ok(s.hero.x<GATE);
  assert.equal(s.elevator.guildChat,true);assert.equal(metroRoute(s,1),false);reload(s);
});
test('正式死亡清除外界房間、新角色失去路線，座標與亞當進度留在電梯',()=>{
  const s=demo('city',{job:'blade'}),b=s.elevator.metropolis;
  cross(s);const m=metroZone(s.floor).enemies[0];
  m.x=s.hero.x;m.wind=.001;m.attack=200;s.hero.hp=1;
  step(s,{},STEP);assert.ok(s.dead);assert.equal(metroZone(s.floor),null);reload(s);
  successor(s,()=>.5);
  assert.equal(s.hero.metroChart,undefined);assert.equal(s.elevator.metropolis,b);reload(s);
});
test('尾刀超殺只計剩餘生命，不重複領獎，收服保留減益前的生命與招式',()=>{
  const s=demo('last'),m=metroBoss(metroZone(s.floor)),p=s.hero,b=s.elevator.metropolis;
  m.max=90;m.hp=-1200;
  metroFinish(s,m,quiet,1234);
  const coins=s.home.elevatorCoins;
  metroFinish(s,m,quiet,2345);assert.equal(s.home.elevatorCoins,coins);
  assert.equal(metroRanking(b)[0].damage,1);assert.equal(b.until,1234+adamWait);
  assert.equal(p.legion.souls.length,1);assert.ok(autoPact(s.elevator));
  assert.match(commandSouls(s,0,false,()=>.99),/臣服 1/);
  const r=p.legion.rows.at(-1);
  assert.deepEqual(r.d,adamSpec());assert.equal(r.hp,300000000);
  assert.equal(soulWeight(r.d),20000);assert.equal(r.d.moves.length,13);
  assert.equal(keepSoul(p,adamSpec()),false);
  legionOrder(p,'send',r.id);assert.ok(r.out);reload(s);
  legionOrder(p,'free',r.id);assert.ok(!p.legion.rows.includes(r));reload(s);
});
test('每次機率依實際扣血比例，三次失敗消散，試玩保證不隨存檔轉移',()=>{
  const s=reload(demo('call',{march:'small',phase:39})),p=s.hero,v=p.legion.souls[0],mp=p.legion.mp;
  assert.ok(!autoPact(s.elevator));
  for(let i=0;i<3;i++) {
    assert.equal(callChance(p,v,true),.39);
    const msg=commandSouls(s,v.id,true,()=>.39);
    assert.match(msg,i===2?/消散 1/:/未回應 1/);
  }
  assert.equal(p.legion.mp,mp);assert.equal(p.legion.souls.length,0);
  const normal=demo('call',{chance:'normal',phase:39});
  assert.ok(!autoPact(normal.elevator));
  assert.match(commandSouls(normal,0,false,()=>.389999),/臣服 1/);
});
test('槽位不足不扣呼喊次數，未收服前回程會清除當地殘魂',()=>{
  const s=demo('call',{march:'small'}),a=s.hero.legion;
  a.rows.find(r=>r.d.grade===0).n=18000;
  assert.ok(soulLoad(a)>18000);assert.match(commandSouls(s,0),/容量不足/);
  assert.equal(a.souls[0].tries,0);metroRecall(s);metroZone(s.floor).signal=.01;
  step(s,{},STEP);assert.equal(a.souls.length,0);reload(s);
});
test('人機有獨立貢獻，玩家曾經打過也不能搶領人機尾刀，10 分鐘只重生一次',()=>{
  const s=demo('boss'),z=metroZone(s.floor),m=metroBoss(z),b=s.elevator.metropolis;
  m.hp=50;metroCredit(s,quiet,1000);z.volley=0;
  metroTick(s,.02,quiet,quiet,2000);assert.equal(b.lastHit,'灰雀');
  assert.equal(b.score.b0,50);assert.equal(b.score.p1,adamHP-50);
  assert.equal(s.hero.legion.souls.length,0);reload(s);
  metroClock(b,2000+adamWait-1);assert.equal(b.hp,0);
  metroTick(s,.02,quiet,quiet,2000+adamWait);
  metroTick(s,.02,quiet,quiet,2000+adamWait+1);
  assert.equal(z.enemies.filter(o=>o.adam).length,1);
  assert.equal(b.cycle,2);assert.equal(metroBoss(z).hp,adamHP);
  assert.equal(b.first,'灰雀');assert.deepEqual(b.score,{});reload(s);
});
test('亞當從玩家尾刀起算現實 10 分鐘，倒數不提早歸零，重生只移除未締約的殘魂',()=>{
  assert.equal(adamWait,600000);
  const s=demo('call',{march:'small'}),z=metroZone(s.floor),b=s.elevator.metropolis;
  const t=b.last,coins=s.home.elevatorCoins;
  assert.equal(b.until,t+600000);
  assert.equal(adamCountdown(b.until,t),'10:00');
  assert.equal(adamCountdown(b.until,t+1000),'9:59');
  assert.equal(adamCountdown(b.until,t+599999),'0:01');
  assert.equal(adamCountdown(b.until,t+600100),'0:00');
  metroTick(s,STEP,quiet,quiet,t+599999);
  assert.ok(!metroBoss(z));assert.equal(s.hero.legion.souls.length,1);
  metroTick(s,STEP,quiet,quiet,t+600000);
  assert.equal(metroBoss(z).hp,adamHP);assert.equal(b.cycle,2);
  assert.equal(s.hero.legion.souls.length,0);assert.equal(s.home.elevatorCoins,coins);
  assert.deepEqual(b.score,{});assert.ok(!b.until);reload(s);
});
test('舊版等待中的亞當讀檔沿用原擊殺時間，離場和重進不會重開倒數',()=>{
  const old=demo('call',{march:'small'}),t=old.elevator.metropolis.last;
  old.elevator.metropolis.until=t+72*3600000;
  const mem=trialStore(),store=storage(()=>mem,assert.fail);
  assert.ok(store.write(old));
  const s=store.read(),b=s.elevator.metropolis;
  assert.equal(b.until,t+600000);
  assert.equal(b.last,t);
  s.hero.x=420;assert.ok(metroRoute(s,9,t+150000));
  s.hero.x=metroZone(s.floor).right-40;
  assert.ok(metroRoute(s,10,t+599999));assert.ok(!metroBoss(metroZone(s.floor)));
  const again=reload(s);
  metroTick(again,STEP,quiet,quiet,t+600000);
  assert.equal(metroBoss(metroZone(again.floor)).hp,adamHP);
  assert.equal(again.elevator.metropolis.cycle,2);
  assert.equal(again.elevator.metropolis.first,b.first);
  reload(again);
});
test('超過 10 分鐘的舊倒數回到電梯即可重生，跨日只增加一輪且保留已締約的亞當',()=>{
  const s=demo('call',{march:'small'}),b=s.elevator.metropolis;
  assert.match(commandSouls(s,0,false,()=>.99),/臣服 1/);
  metroRecall(s);assert.ok(metroZone(s.floor).signal>0);metroZone(s.floor).signal=.01;
  step(s,{},STEP);assert.equal(s.floor.room,-1);
  b.last=Date.now()-86400000;b.until=b.last+72*3600000;
  const coins=s.home.elevatorCoins;
  for(let i=0;i<3;i++) step(s,{},STEP);
  assert.equal(b.hp,adamHP);assert.equal(b.cycle,2);
  assert.equal(s.home.elevatorCoins,coins);
  assert.equal(s.hero.legion.rows.filter(r=>r.d.id===adamId).length,1);
  reload(s);
});
test('中途退場仍保留血量，脫戰一分鐘後每分鐘只回復千分之一',()=>{
  const s=demo('boss'),b=s.elevator.metropolis;
  metroBoss(metroZone(s.floor)).hp-=900000;metroCredit(s,quiet,1000);
  metroClock(b,61000);assert.equal(b.hp,adamHP-900000);
  metroClock(b,121000);metroClock(b,121000);assert.equal(b.hp,adamHP-600000);
  metroClock(b,901000);assert.equal(b.hp,adamHP);
});
test('敵我共用五階段十三招與狂暴，震地可跳過，原點歸零可躲入安全區',()=>{
  const target={x:800,y:BASE,hp:adamHP},seen=new Set();
  const front={left:372,right:1510,foes:[target]};
  for(const pct of [100,79,59,39,19,9]) {
    const r={hp:adamHP*pct/100,d:adamSpec()},u={x:760,y:BASE,next:0},m={t:1};
    let total=0;
    const ctx={m,deal:(o,n)=>{total+=n;return n;}};
    for(let turn=0;turn<6;turn++) {
      const c=adamCast(r.hp,turn,u.x,target.x,372,1510);
      adamSpirit(ctx,front,r,u,target,'',1,quiet);
      assert.ok(Math.abs(u.charge.left-c.wind)<1e-9);
      assert.deepEqual({...u.charge,left:c.left},c);
      seen.add(c.index);
      if(c.index===9) assert.ok(!adamHits(c,{x:800,y:170},372,1510));
      if(c.index===12) assert.ok(!adamHits(c,{x:c.safe,y:BASE},372,1510));
      assert.equal(adamDamage(c),adamMoves[c.index].hit*(pct===9?1.6:1));
      m.t+=c.wind+.02;adamSpirit(ctx,front,r,u,target,'',1,quiet);m.t+=2;
    }
    assert.ok(total>0);
  }
  assert.equal(seen.size,13);
});
test('亡靈亞當會自動追擊並施招，不改動軍團基礎面板',()=>{
  const s=demo('army',{phase:'9'}),p=s.hero,r=p.legion.rows.at(-1);
  for(let i=0;i<42;i++) step(s,{},STEP);
  const u=readReaper(p).units.get(r.id);
  assert.ok(u.foe?.adam);assert.equal(u.charge.index,12);assert.ok(u.charge.fury);
  assert.equal(r.d.max,adamHP);reload(s);
});
test('試玩七職業皆可保存交戰狀態，偽造契約、生命、場景與招式會被拒絕',()=>{
  for(const job of Object.keys(metroJobs)) {
    const s=demo('boss',{job});
    for(let i=0;i<240;i++) step(s,{axis:i<80?1:0,attack:true},STEP);
    reload(s);
  }
  const s=demo('army'),m=metroBoss(metroZone(s.floor));
  s.hero.legion.rows.find(r=>r.d.id===adamId).d.moves[0].hit++;
  assert.equal(validLegion(s.hero),false);
  m.hp--;assert.equal(validMetro(s),false);m.hp++;
  m.cast={index:99};assert.equal(validMetro(s),false);delete m.cast;
  metroZone(s.floor).sector=0;assert.equal(validMetro(s),false);
});
test('第十層預告外界之門、回程信標與尾刀契約，查看筆記不開啟座標',()=>{
  const s=demo('gate');delete s.elevator.metropolis;
  for(const text of [errandStories[10].end,floorCourses[9].steps.find(o=>o.id==='guild').text,
    noteAction(s,floorCourses[9].steps.find(o=>o.id==='haven')).line]) {
    assert.match(text,/擊殺後現實時間 10 分鐘重生，離線也計時/);
    assert.match(text,/每次成功率.*個人有效傷害.*亞當最大生命/);
    assert.match(text,/十王滿編/);assert.match(text,/末日都市/);assert.match(text,/回程信標/);assert.match(text,/尾刀/);
  }
  assert.ok(!s.elevator.metropolis);
});

test('亞當從滿血到超殺只計三億有效傷害，七職皆能原額存讀，請神使不升級',()=>{
  for(const job of ['reaper','blade','summoner','blood','archer','assassin','medium']){
    const s=demo('boss',{job}),p=s.hero,xp=p.xp,m=metroBoss(metroZone(s.floor));
    m.hp-=12345;metroCredit(s,quiet);
    assert.equal(p.xp,xp);
    m.hp=-900000000;metroFinish(s,m,quiet);
    assert.equal(p.xp-xp,adamHP);
    assert.equal(reload(s).hero.xp,xp+adamHP);
    if(job==='medium')assert.equal(p.rank,1);
  }
});
test('人機尾刀仍照自己的累積傷害領經驗，超額命中不多領',()=>{
  const s=demo('boss'),p=s.hero,xp=p.xp,z=metroZone(s.floor),m=metroBoss(z);
  m.hp=1;metroCredit(s,quiet);z.volley=0;metroTick(s,.05,quiet,quiet);
  assert.equal(p.xp-xp,adamHP-1);assert.equal(s.home.elevatorCoins,200);
  assert.equal(p.godSlayer,undefined);reload(s);
});
test('亞當逐點結算不疊悟性，達到當階上限後保留剩餘經驗與轉階限制',()=>{
  const s=promotionTrial(0),p=s.hero;
  p.rank--;p.attributes.spent.str-=5;
  const traits=p.traits,grades=p.talent.grades,xp=p.xp,cost=needed(p);
  p.traits=[9];p.talent.grades={9:2};
  assert.ok(xpGain(p,5000000)>5000000);
  metroReward(s,2,false,5000000);
  p.traits=traits;p.talent.grades=grades;
  assert.equal(p.rank,99);assert.equal(p.xp,xp+5000000-cost);
  assert.equal(reload(s).hero.xp,p.xp);
});

test('亞當只計個人有效扣血，逐次累加，超殺、回血與極小尾刀顯示正確',()=>{
  for(const [prior,remaining,expected,label] of [
    [0,1,1/adamHP,'＜0.01%'],[0,adamHP-1,(adamHP-1)/adamHP,'＞99.99%'],
    [adamHP*.25,adamHP*.15,.4,'40%'],[0,adamHP,1,'100%'],[15,adamHP,1,'100%']
  ]){
    const s=demo('boss',{march:'small'}),b=s.elevator.metropolis,p=s.hero,m=metroBoss(metroZone(s.floor));
    if(prior)b.score['p'+p.id]=prior;
    b.hp=m.hp=remaining;
    if(remaining<adamHP-1 && prior+remaining<adamHP)b.score.b0=adamHP-remaining-prior;
    m.hp=-500000000;metroFinish(s,m,quiet);
    const soul=p.legion.souls[0];
    assert.equal(soul.adamContribution,prior+remaining);
    assert.equal(callChance(p,soul),expected);
    assert.equal(adamRateText(expected),label);
    assert.ok(graveHall(s,'call').includes('成功率 '+label));
    if(expected===1)assert.match(commandSouls(s,soul.id,false,()=>.9999999999),/臣服 1/);
  }
});
test('舊單機殘魂依同輪戰報還原，保留剩餘次數，缺少舊戰報才沿用舊率',()=>{
  const s=demo('call',{march:'small',phase:59}),soul=s.hero.legion.souls[0];
  soul.tries=1;delete soul.adamContribution;
  const mem=trialStore(),db=storage(()=>mem,assert.fail);
  assert.ok(db.write(s));const copy=db.read(),v=copy.hero.legion.souls[0];
  assert.equal(callChance(copy.hero,v),.59);assert.equal(v.tries,1);
  assert.equal(callChance(s.hero,soul),.001);
  for(const damage of [-1,0,NaN,Infinity,'90']){
    v.adamContribution=damage;assert.ok(!validLegion(copy.hero));
  }
});
